// Small UI store: only what the menus and HUD switch on. Per-frame state stays in the sim.
import { useSyncExternalStore } from "react";
import { DEFAULT_CHARACTER_ID } from "../characters";
import { createProgress, type Progression } from "../progression";
import type { Phase, PowerKind } from "../sim/game";

export interface UiState {
  phase: Phase;
  score: number;
  pearls: number;
  streak: number;
  best: number;
  newBest: boolean;
  selected: string;
  preview: string;
  shopOpen: boolean;
  goalsOpen: boolean;
  /** Saved pearl bank and today's goal progress. */
  progression: Progression;
  paused: boolean;
  muted: boolean;
  /** Per power-up: 0 when off, otherwise a number that changes each time it is picked up. */
  powers: Record<PowerKind, number>;
  /** The shark is right behind after a stumble. */
  danger: boolean;
  /** Ids of paid characters this player has bought. */
  purchased: string[];
}

let state: UiState = {
  phase: "menu",
  score: 0,
  pearls: 0,
  streak: 0,
  best: 0,
  newBest: false,
  selected: DEFAULT_CHARACTER_ID,
  preview: DEFAULT_CHARACTER_ID,
  shopOpen: false,
  goalsOpen: false,
  progression: createProgress(""),
  paused: false,
  muted: false,
  powers: { magnet: 0, shield: 0, double: 0 },
  danger: false,
  purchased: [],
};
const listeners = new Set<() => void>();

export const ui = {
  get: (): UiState => state,
  set: (patch: Partial<UiState>): void => {
    state = { ...state, ...patch };
    for (const l of listeners) l();
  },
  subscribe: (l: () => void): (() => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

export function useUi<T>(selector: (s: UiState) => T): T {
  return useSyncExternalStore(
    ui.subscribe,
    () => selector(state),
    () => selector(state),
  );
}
