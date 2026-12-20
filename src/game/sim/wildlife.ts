// Which sea life passes by as a run goes on. Purely a schedule by distance swum; the scene draws it.
export const VISITORS = ["turtle", "jelly", "shark", "whale"] as const;
export type Visitor = (typeof VISITORS)[number];

/** Metres swum before the first visitor shows up. */
export const FIRST_VISIT_AT = 150;
/** Metres from the start of one visit to the start of the next. */
export const VISIT_EVERY = 200;
/** Metres a visitor takes to cross the view. */
export const VISIT_LENGTH = 170;

export interface Visit {
  /** Visit number, from 0. */
  n: number;
  kind: Visitor;
  /** How many animals travel together. */
  group: number;
  /** 0 as it enters the view, 1 as it leaves. */
  progress: number;
}

/** The first four visits introduce each animal in turn; after that they keep coming in a mixed order. */
export function visitorFor(n: number): Visitor {
  const i = n < VISITORS.length ? n : (n * 7 + 3) % VISITORS.length;
  return VISITORS[i] ?? "turtle";
}

/** Groups grow the further the run goes: one at first, up to three. */
export function groupSize(n: number): number {
  return Math.min(3, 1 + Math.floor(n / VISITORS.length));
}

export function visitAt(distance: number): Visit | null {
  if (distance < FIRST_VISIT_AT) return null;
  const n = Math.floor((distance - FIRST_VISIT_AT) / VISIT_EVERY);
  const into = distance - FIRST_VISIT_AT - n * VISIT_EVERY;
  if (into > VISIT_LENGTH) return null;
  return { n, kind: visitorFor(n), group: groupSize(n), progress: into / VISIT_LENGTH };
}
