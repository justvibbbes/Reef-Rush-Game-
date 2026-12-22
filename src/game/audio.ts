// Sound: one Web Audio mixer. Effects and music each go through their own bus, then a master gain and a limiter.
// Silent until the first tap or key (browsers block audio before that).
import pearlChime from "@/assets/audio/pearl-chime.ogg.asset.json";
import swimRise from "@/assets/audio/swim-rise.ogg.asset.json";
import crateImpact from "@/assets/audio/crate-impact.ogg.asset.json";
import caught from "@/assets/audio/caught.ogg.asset.json";

const MUSIC_URL = "/audio/reef-rush-theme.mp3";
/** The file is one seamless loop with a little of itself repeated at both ends; these mark the loop inside it. */
const LOOP_START = 0.25;
const LOOP_LENGTH = 91.44367;
const MUSIC_VOLUME = 0.42;
const SFX_VOLUME = 0.9;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let sfxBus: GainNode | null = null;
let musicBus: GainNode | null = null;
let analyser: AnalyserNode | null = null;
let muted = false;
let musicLevel = 0.75;
let musicState: "idle" | "loading" | "playing" | "failed" = "idle";
const recordings = { pearl: pearlChime.url, jump: swimRise.url, stumble: crateImpact.url, crash: caught.url };
type RecordedSound = keyof typeof recordings;
const buffers: Partial<Record<RecordedSound, AudioBuffer>> = {};
let effectsState: "idle" | "loading" | "ready" | "failed" = "idle";
let effectsPlayed = 0;
let voices = 0;

function loadEffects(c: AudioContext): void {
  if (effectsState !== "idle") return;
  effectsState = "loading";
  void Promise.all((Object.keys(recordings) as RecordedSound[]).map(async (name) => {
    const response = await fetch(recordings[name]);
    if (!response.ok) throw new Error("Sound unavailable");
    buffers[name] = await c.decodeAudioData(await response.arrayBuffer());
  })).then(() => { effectsState = "ready"; }).catch(() => { effectsState = "failed"; });
}

function recording(name: RecordedSound, volume: number, rate = 1): boolean {
  const buffer = buffers[name];
  if (!ctx || !sfxBus || !buffer) return false;
  if (muted || document.hidden || voices >= 48) return true;
  const src = ctx.createBufferSource(), gain = ctx.createGain();
  src.buffer = buffer;
  src.playbackRate.value = rate;
  gain.gain.value = volume;
  src.connect(gain).connect(sfxBus);
  voices++;
  effectsPlayed++;
  src.onended = () => { voices--; src.disconnect(); gain.disconnect(); };
  src.start();
  return true;
}

function duckMusic(): void {
  if (!ctx || !musicBus) return;
  const t = ctx.currentTime;
  musicBus.gain.cancelScheduledValues(t);
  musicBus.gain.setTargetAtTime(MUSIC_VOLUME * musicLevel * 0.45, t, 0.025);
  musicBus.gain.setTargetAtTime(MUSIC_VOLUME * musicLevel, t + 0.35, 0.15);
}

function startMusic(c: AudioContext, bus: GainNode): void {
  if (musicState !== "idle") return;
  musicState = "loading";
  fetch(MUSIC_URL)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
    .then((data) => c.decodeAudioData(data))
    .then((buffer) => {
      const src = c.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.loopStart = LOOP_START;
      src.loopEnd = Math.min(buffer.duration, LOOP_START + LOOP_LENGTH);
      src.connect(bus);
      src.start(0, LOOP_START);
      musicState = "playing";
    })
    .catch(() => {
      musicState = "failed";
    });
}

export function unlockAudio(): void {
  try {
    if (!ctx) {
      ctx = new AudioContext();
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -6;
      limiter.ratio.value = 12;
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 1;
      sfxBus = ctx.createGain();
      sfxBus.gain.value = SFX_VOLUME;
      musicBus = ctx.createGain();
      musicBus.gain.value = MUSIC_VOLUME * musicLevel;
      analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      sfxBus.connect(master);
      musicBus.connect(master);
      master.connect(limiter).connect(analyser).connect(ctx.destination);
      document.addEventListener("visibilitychange", () => {
        if (!ctx) return;
        if (document.hidden) void ctx.suspend();
        else void ctx.resume();
      });
    }
    if (ctx.state === "suspended" && !document.hidden) void ctx.resume();
    if (musicBus) startMusic(ctx, musicBus);
    loadEffects(ctx);
  } catch {
    ctx = null;
  }
}

export function setMuted(m: boolean): void {
  muted = m;
  if (ctx && master) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.03);
}

/** How loud the music is for the current screen: 1 during a run, lower in menus, when paused and after a crash. */
export function setMusicLevel(level: number): void {
  musicLevel = level;
  if (ctx && musicBus) musicBus.gain.setTargetAtTime(MUSIC_VOLUME * level, ctx.currentTime, 0.25);
}

/** Peak and RMS on the master bus right now, plus whether the music is loaded. For checks, not gameplay. */
export function audioLevels(): { peak: number; rms: number; music: string; state: string; effects: string; effectsPlayed: number } {
  if (!ctx || !analyser) return { peak: 0, rms: 0, music: musicState, state: "none", effects: effectsState, effectsPlayed };
  const buf = new Float32Array(analyser.fftSize);
  analyser.getFloatTimeDomainData(buf);
  let peak = 0;
  let sum = 0;
  for (const v of buf) {
    peak = Math.max(peak, Math.abs(v));
    sum += v * v;
  }
  return { peak, rms: Math.sqrt(sum / buf.length), music: musicState, state: ctx.state, effects: effectsState, effectsPlayed };
}

function tone(from: number, to: number, dur: number, type: OscillatorType, gain: number): void {
  if (!ctx || !sfxBus || muted || document.hidden || voices >= 48) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(sfxBus);
  voices++;
  effectsPlayed++;
  osc.onended = () => { voices--; osc.disconnect(); g.disconnect(); };
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noiseBurst(dur: number, filterFreq: number, filterType: BiquadFilterType, gain: number): void {
  if (!ctx || !sfxBus || muted || document.hidden || voices >= 48) return;
  const t = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(filterFreq, t);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(g).connect(sfxBus);
  voices++;
  effectsPlayed++;
  src.onended = () => { voices--; src.disconnect(); filter.disconnect(); g.disconnect(); };
  src.start(t);
  src.stop(t + dur + 0.02);
}

let pearlCombo = 0;
let lastPearlTime = 0;
const jitter = (amt = 0.08) => 1 + (Math.random() * 2 - 1) * amt;

export const sfx = {
  pearl: () => {
    const now = performance.now();
    pearlCombo = now - lastPearlTime < 1200 ? Math.min(pearlCombo + 1, 8) : 0;
    lastPearlTime = now;
    const mult = Math.pow(1.06, pearlCombo);
    tone(880 * mult, 1380 * mult, 0.11, "sine", 0.15);
    setTimeout(() => {
      tone(1760 * mult, 2640 * mult, 0.15, "triangle", 0.075);
      noiseBurst(0.045, 3200 * mult, "bandpass", 0.06);
    }, 28);
  },
  lane: () => {
    const j = jitter(0.08);
    noiseBurst(0.085, 1150 * j, "bandpass", 0.11);
    tone(290 * j, 460 * j, 0.09, "triangle", 0.09);
  },
  jump: () => {
    const j = jitter(0.05);
    noiseBurst(0.12, 1950 * j, "bandpass", 0.11);
    tone(240 * j, 580 * j, 0.18, "sine", 0.13);
    setTimeout(() => tone(540 * j, 860 * j, 0.12, "triangle", 0.07), 38);
  },
  dive: () => {
    const j = jitter(0.05);
    noiseBurst(0.14, 900 * j, "lowpass", 0.14);
    tone(460 * j, 145 * j, 0.2, "sine", 0.13);
    tone(220 * j, 72 * j, 0.22, "triangle", 0.1);
  },
  power: () => {
    duckMusic();
    noiseBurst(0.16, 2600, "bandpass", 0.1);
    tone(523, 784, 0.14, "triangle", 0.14);
    setTimeout(() => tone(659, 1046, 0.16, "triangle", 0.13), 55);
    setTimeout(() => tone(1046, 1568, 0.25, "sine", 0.11), 110);
  },
  stumble: () => {
    duckMusic();
    noiseBurst(0.14, 650, "lowpass", 0.18);
    tone(130, 44, 0.26, "sine", 0.2);
    tone(240, 75, 0.28, "triangle", 0.15);
  },
  pop: () => {
    duckMusic();
    noiseBurst(0.06, 2900, "highpass", 0.14);
    tone(1150, 150, 0.15, "sine", 0.2);
    tone(320, 85, 0.16, "triangle", 0.14);
  },
  // 1. WOODEN CRATE: Heavy hollow timber thump + splintering crack + tumbling planks
  boxBreak: () => {
    duckMusic();
    tone(155, 44, 0.26, "sine", 0.36);
    tone(265, 88, 0.19, "triangle", 0.28);
    noiseBurst(0.09, 1450, "bandpass", 0.36);
    setTimeout(() => {
      noiseBurst(0.13, 2500, "highpass", 0.3);
      tone(440, 130, 0.12, "sawtooth", 0.2);
    }, 42);
    setTimeout(() => {
      tone(220, 72, 0.14, "triangle", 0.18);
      noiseBurst(0.09, 1100, "bandpass", 0.2);
    }, 105);
  },
  // 2. OVERHEAD BOARDS: Sharp two-plank wooden snap-crack
  boardsSnap: () => {
    duckMusic();
    noiseBurst(0.055, 3800, "highpass", 0.38);
    tone(1240, 270, 0.085, "square", 0.26);
    tone(540, 175, 0.12, "triangle", 0.24);
    setTimeout(() => {
      noiseBurst(0.08, 3200, "highpass", 0.34);
      tone(960, 210, 0.11, "square", 0.24);
      tone(390, 115, 0.14, "sawtooth", 0.2);
    }, 60);
  },
  // 3. ANCHOR: Heavy shipyard cast-iron gong + metallic overtones
  anchorClang: () => {
    duckMusic();
    noiseBurst(0.05, 3400, "highpass", 0.28);
    tone(310, 298, 0.65, "triangle", 0.3);
    tone(540, 526, 0.6, "triangle", 0.3);
    tone(812, 802, 0.5, "sine", 0.26);
    tone(1265, 1255, 0.38, "sine", 0.2);
  },
  // 4. PUFFERFISH: Unmistakable balloon letting go of air (flapping rubber squeal + air hiss)
  pufferDeflate: () => {
    duckMusic();
    noiseBurst(0.55, 3400, "bandpass", 0.42);
    fmFlutter(1450, 160, 0.52, 28, 340, "sawtooth", 0.36);
    fmFlutter(980, 120, 0.54, 22, 260, "square", 0.24);
    setTimeout(() => {
      noiseBurst(0.22, 2400, "bandpass", 0.28);
      fmFlutter(420, 85, 0.28, 16, 120, "sawtooth", 0.3);
      tone(580, 210, 0.14, "sine", 0.22);
    }, 310);
  },
  // 5. JELLYFISH: Harsh high-voltage electric shock (60Hz AC buzz + 6 jagged arc zaps)
  jellySting: () => {
    duckMusic();
    tone(60, 58, 0.52, "sawtooth", 0.38);
    tone(120, 116, 0.5, "square", 0.3);
    [0, 50, 105, 165, 230, 300].forEach((delay, idx) => {
      setTimeout(() => {
        noiseBurst(0.07, 5600 - idx * 300, "highpass", 0.44);
        tone(4100 - idx * 320, 380, 0.08, "square", 0.34);
        tone(2800 - idx * 200, 240, 0.085, "sawtooth", 0.28);
      }, delay);
    });
  },
  // 6. FISHING NET: Fast taut rope snatch-whip + cord cinch snap + woven mesh rustle
  netSnatch: () => {
    duckMusic();
    tone(220, 2350, 0.12, "triangle", 0.36);
    noiseBurst(0.15, 2400, "bandpass", 0.42);
    setTimeout(() => {
      tone(1950, 290, 0.1, "square", 0.34);
      noiseBurst(0.22, 1450, "bandpass", 0.38);
      tone(180, 82, 0.18, "triangle", 0.28);
    }, 65);
  },
  // 7. TREASURE CHEST: Wooden lid burst + 14 cascading metallic gold coins flying by
  chestGold: () => {
    duckMusic();
    tone(165, 58, 0.18, "sine", 0.36);
    noiseBurst(0.08, 2100, "bandpass", 0.34);
    const coins = [2960, 3520, 3951, 3136, 4435, 3729, 4698, 3322, 5274, 4186, 5587, 3951, 6271, 4978];
    coins.forEach((freq, i) => {
      setTimeout(() => {
        const j = 1 + (Math.random() - 0.5) * 0.06;
        tone(freq * j, freq * j * 1.012, 0.19, "sine", 0.22);
        tone(freq * j * 1.49, freq * j * 1.51, 0.14, "triangle", 0.14);
      }, 25 + i * 34);
    });
  },
  // 8. SHARK CHOMP: Deep ocean sub-boom + double jaw-clamp crunch
  sharkChomp: () => {
    duckMusic();
    tone(145, 36, 0.28, "sine", 0.38);
    tone(110, 32, 0.3, "triangle", 0.32);
    noiseBurst(0.08, 2800, "highpass", 0.38);
    noiseBurst(0.16, 850, "bandpass", 0.32);
    setTimeout(() => {
      tone(98, 30, 0.24, "sawtooth", 0.26);
      noiseBurst(0.07, 3200, "highpass", 0.28);
    }, 70);
  },
  crash: () => {
    duckMusic();
    noiseBurst(0.16, 800, "lowpass", 0.22);
    tone(165, 36, 0.5, "triangle", 0.22);
    tone(95, 28, 0.45, "sine", 0.14);
  },
};
