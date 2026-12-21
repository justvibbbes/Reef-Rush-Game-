// The one running game and the actions the UI and the input handlers call.
import { DEFAULT_CHARACTER_ID, getCharacter, isOwned, priceOf } from "./characters";
import { setMuted, setMusicLevel, sfx, unlockAudio } from "./audio";

const MUSIC = { menu: 0.75, run: 1, paused: 0.35, over: 0.4 };
import { createGame, input, POWER_KINDS, startRun, toMenu, type Action, type PowerKind } from "./sim/game";
import {
  claimReward, createProgress, dayKey, normalizeProgress, recordRun, type GoalId, type Progression,
} from "./progression";
import { ui } from "./ui/store";

export const game = createGame();

const BEST_KEY = "reef-rush:best";
const CHARACTER_KEY = "reef-rush:character";
const PROGRESS_KEY = "reef-rush:progress:v1";

function saveProgress(progress: Progression): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Storage unavailable: keep progress for this visit.
  }
}

export function loadSaved(): void {
  let progression = createProgress(dayKey(new Date()));
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (raw) progression = normalizeProgress(JSON.parse(raw) as unknown, progression.day);
  } catch {
    // Missing or malformed progress starts with a fresh set of goals.
  }
  saveProgress(progression);
  try {
    const best = Number(localStorage.getItem(BEST_KEY) ?? 0) || 0;
    const purchased = JSON.parse(localStorage.getItem("reef-rush:purchased") ?? "[]") as string[];
    const saved = getCharacter(localStorage.getItem(CHARACTER_KEY) ?? DEFAULT_CHARACTER_ID);
    const selected = isOwned(saved, [...purchased]) ? saved.id : DEFAULT_CHARACTER_ID;
    ui.set({ best, selected, preview: selected, progression, purchased });
  } catch {
    ui.set({ progression });
  }
}

const NO_POWERS: Record<PowerKind, number> = { magnet: 0, shield: 0, double: 0 };
let pickups = 0;
let runPickups = 0;

/** A power-up was just picked up: show its timer (again, from full, if it was already on). */
export function powerStarted(kind: PowerKind): void {
  runPickups++;
  ui.set({ powers: { ...ui.get().powers, [kind]: ++pickups } });
}

/** A power-up ran out or was used up: drop the ones that are off. */
export function powersChanged(): void {
  const shown = { ...ui.get().powers };
  for (const k of POWER_KINDS) if (game.powers[k] <= 0) shown[k] = 0;
  ui.set({ powers: shown });
}

export function setDanger(danger: boolean): void {
  ui.set({ danger });
}

export function play(): void {
  unlockAudio();
  setMusicLevel(MUSIC.run);
  runPickups = 0;
  startRun(game, Date.now());
  ui.set({ phase: "running", score: 0, pearls: 0, shopOpen: false, goalsOpen: false, paused: false, newBest: false, powers: NO_POWERS, danger: false });
}

export function backToMenu(): void {
  setMusicLevel(MUSIC.menu);
  toMenu(game);
  ui.set({ phase: "menu", shopOpen: false, goalsOpen: false, paused: false, powers: NO_POWERS, danger: false });
}

export function finishRun(score: number, pearls: number): void {
  setMusicLevel(MUSIC.over);
  const current = normalizeProgress(ui.get().progression, dayKey(new Date()));
  const progression = recordRun(current, { pearls, score, powerUps: runPickups });
  saveProgress(progression);
  const best = ui.get().best;
  const newBest = score > best;
  if (newBest) {
    try {
      localStorage.setItem(BEST_KEY, String(score));
    } catch {
      // ignore
    }
  }
  ui.set({ phase: "over", score, pearls, best: Math.max(best, score), newBest, progression });
}

export function act(action: Action): void {
  if (ui.get().paused) return;
  const ev = input(game, action);
  if (ev === "lane") sfx.lane();
  else if (ev === "jump") sfx.jump();
  else if (ev === "dive") sfx.dive();
}

export function togglePause(): void {
  const s = ui.get();
  if (s.phase !== "running") return;
  setMusicLevel(s.paused ? MUSIC.run : MUSIC.paused);
  ui.set({ paused: !s.paused });
}

export function toggleMute(): void {
  const muted = !ui.get().muted;
  setMuted(muted);
  ui.set({ muted });
}

export function openGoals(): void {
  const progression = normalizeProgress(ui.get().progression, dayKey(new Date()));
  saveProgress(progression);
  ui.set({ goalsOpen: true, progression });
}

export function closeGoals(): void {
  ui.set({ goalsOpen: false });
}

/** Returns the pearls awarded; 0 means incomplete or already claimed. */
export function claimGoal(id: GoalId): number {
  const current = normalizeProgress(ui.get().progression, dayKey(new Date()));
  const result = claimReward(current, id);
  if (result.awarded > 0) {
    saveProgress(result.progress);
    sfx.power();
  }
  ui.set({ progression: result.progress });
  return result.awarded;
}

export function openShop(): void {
  if (ui.get().phase === "over") backToMenu();
  ui.set({ shopOpen: true, goalsOpen: false, preview: ui.get().selected });
}

export function closeShop(): void {
  ui.set({ shopOpen: false, preview: ui.get().selected });
}

export function previewCharacter(id: string): void {
  ui.set({ preview: id });
}

export function selectCharacter(id: string): void {
  const c = getCharacter(id);
  if (!isOwned(c, ui.get().purchased)) return;
  try {
    localStorage.setItem(CHARACTER_KEY, c.id);
  } catch {
    // ignore
  }
  ui.set({ selected: c.id, preview: c.id });
}

export function purchaseCharacter(id: string): boolean {
  const c = getCharacter(id);
  const s = ui.get();
  if (isOwned(c, s.purchased) || s.progression.bank < priceOf(c)) return false;

  const purchased = [...s.purchased, c.id];
  const progression = { ...s.progression, bank: s.progression.bank - priceOf(c) };
  saveProgress(progression);
  try {
    localStorage.setItem("reef-rush:purchased", JSON.stringify(purchased));
  } catch {}
  ui.set({ purchased, progression });
  return true;
}
