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
  if (muted || document.hidden || voices >= 12) return true;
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
  if (!ctx || !sfxBus || muted || document.hidden || voices >= 12) return;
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
  if (!ctx || !sfxBus || muted || document.hidden || voices >= 12) return;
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

export const sfx = {
  pearl: () => { if (!recording("pearl", 0.34, 1.25)) tone(880, 1400, 0.1, "sine", 0.14); },
  lane: () => tone(300, 430, 0.08, "triangle", 0.07),
  jump: () => { if (!recording("jump", 0.3, 0.85)) tone(260, 540, 0.18, "sine", 0.1); },
  dive: () => tone(440, 190, 0.18, "sine", 0.1),
  power: () => {
    duckMusic();
    tone(520, 1040, 0.16, "triangle", 0.12);
    tone(780, 1560, 0.22, "sine", 0.08);
  },
  stumble: () => { duckMusic(); if (!recording("stumble", 0.42, 0.85)) tone(230, 70, 0.3, "triangle", 0.13); },
  pop: () => { duckMusic(); tone(1000, 180, 0.16, "sine", 0.18); },
  boxBreak: () => {
    duckMusic();
    noiseBurst(0.22, 1350, "bandpass", 0.36);
    tone(220, 58, 0.16, "square", 0.22);
    setTimeout(() => { noiseBurst(0.18, 920, "bandpass", 0.28); tone(155, 44, 0.14, "triangle", 0.18); }, 60);
  },
  boardsSnap: () => {
    duckMusic();
    noiseBurst(0.09, 3600, "highpass", 0.34);
    tone(980, 190, 0.11, "sawtooth", 0.24);
    setTimeout(() => {
      noiseBurst(0.11, 2900, "highpass", 0.3);
      tone(740, 150, 0.12, "square", 0.22);
      tone(310, 85, 0.15, "triangle", 0.18);
    }, 55);
  },
  anchorClang: () => {
    duckMusic();
    noiseBurst(0.05, 3400, "highpass", 0.28);
    tone(310, 298, 0.62, "triangle", 0.26);
    tone(540, 526, 0.58, "triangle", 0.26);
    tone(812, 802, 0.48, "sine", 0.22);
    tone(1265, 1255, 0.36, "sine", 0.16);
  },
  pufferDeflate: () => {
    duckMusic();
    noiseBurst(0.36, 2400, "bandpass", 0.28);
    tone(920, 180, 0.32, "sine", 0.22);
    setTimeout(() => {
      tone(340, 125, 0.38, "sawtooth", 0.18);
      tone(345, 122, 0.38, "triangle", 0.16);
    }, 110);
  },
  jellySting: () => {
    duckMusic();
    noiseBurst(0.2, 4200, "highpass", 0.28);
    tone(2100, 320, 0.24, "sawtooth", 0.24);
    tone(1180, 210, 0.24, "square", 0.18);
    setTimeout(() => {
      noiseBurst(0.12, 3800, "highpass", 0.22);
      tone(1650, 280, 0.16, "sawtooth", 0.18);
    }, 75);
  },
  sharkChomp: () => {
    duckMusic();
    // Deep jaw-slam sub-thud
    tone(145, 42, 0.24, "sine", 0.34);
    tone(110, 36, 0.26, "triangle", 0.28);
    // Sharp teeth snap & water crunch
    noiseBurst(0.08, 2800, "highpass", 0.36);
    noiseBurst(0.16, 850, "bandpass", 0.3);
    setTimeout(() => {
      tone(92, 34, 0.22, "sawtooth", 0.2);
      noiseBurst(0.06, 3200, "highpass", 0.24);
    }, 65);
  },
  crash: () => {
    duckMusic();
    if (!recording("crash", 0.4, 0.8)) tone(170, 38, 0.55, "triangle", 0.18);
    tone(90, 30, 0.45, "sine", 0.08);
  },
};
