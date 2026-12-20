// The rules of the run. Pure TypeScript: no React, no three.js.
import * as C from "./constants";

export type ObstacleKind = "low" | "high" | "full";
export type Phase = "menu" | "running" | "over";
export type Action = "left" | "right" | "up" | "down";
export type PowerKind = "magnet" | "shield" | "double";
export const POWER_KINDS: readonly PowerKind[] = ["magnet", "shield", "double"];
export type GameEvent =
  | "pearl" | "crash" | "jump" | "dive" | "lane"
  /** clipped an obstacle and got away with it; the shark closes in */
  | "stumble"
  /** the shark has dropped back again */
  | "safe"
  /** picked one up */
  | PowerKind
  | "shieldPop"
  | "powerEnd";

export interface PowerUp {
  id: number;
  kind: PowerKind;
  lane: number;
  d: number;
}

export interface Obstacle {
  id: number;
  kind: ObstacleKind;
  lane: number;
  /** Distance along the track. */
  d: number;
}

export interface Pearl {
  id: number;
  lane: number;
  d: number;
  y: number;
  /** 0..1: how far the magnet has drawn it toward the fish. */
  pull: number;
}

export interface GameState {
  phase: Phase;
  seed: number;
  time: number;
  distance: number;
  speed: number;
  lane: number;
  x: number;
  y: number;
  vy: number;
  jumpOffset: number;
  diveTimer: number;
  diveAmount: number;
  pearls: number;
  streak: number;
  score: number;
  /** Seconds left on each power-up; 0 is off. */
  powers: Record<PowerKind, number>;
  /** Seconds the shark stays right behind after a stumble; 0 is off. */
  stumble: number;
  /** Seconds left in which nothing can hit the fish. */
  safe: number;
  powerUps: PowerUp[];
  rowsToPower: number;
  obstacles: Obstacle[];
  lastHit?: Obstacle;
  pearlList: Pearl[];
  nextRowAt: number;
  nextId: number;
  sharkGap: number;
}

export function createGame(): GameState {
  return {
    phase: "menu",
    seed: 1,
    time: 0,
    distance: 0,
    speed: C.START_SPEED,
    lane: 1,
    x: 0,
    y: C.BASE_Y,
    vy: 0,
    jumpOffset: 0,
    diveTimer: 0,
    diveAmount: 0,
    pearls: 0,
    streak: 0,
    score: 0,
    powers: { magnet: 0, shield: 0, double: 0 },
    stumble: 0,
    safe: 0,
    powerUps: [],
    rowsToPower: 3,
    obstacles: [],
    pearlList: [],
    nextRowAt: C.FIRST_ROW_AT,
    nextId: 1,
    sharkGap: C.SHARK_MENU_GAP,
  };
}

export function startRun(s: GameState, seed: number): void {
  const fresh = createGame();
  Object.assign(s, fresh, { phase: "running", seed: seed | 0, sharkGap: C.SHARK_START_GAP });
}

export function toMenu(s: GameState): void {
  Object.assign(s, createGame());
}

export function scoreOf(s: GameState): number {
  return Math.floor(s.score);
}

function rand(s: GameState): number {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function spawnRow(s: GameState): void {
  const d = s.nextRowAt;
  const r = rand(s);
  const count = r < 0.35 ? 1 : r < 0.88 ? 2 : 3;
  const lanes = [0, 1, 2];
  for (let i = lanes.length - 1; i > 0; i--) {
    const j = Math.floor(rand(s) * (i + 1));
    const a = lanes[i] as number;
    lanes[i] = lanes[j] as number;
    lanes[j] = a;
  }
  let fulls = 0;
  let lowLane = -1;
  for (let i = 0; i < count; i++) {
    const k = rand(s);
    let kind: ObstacleKind = k < 0.4 ? "low" : k < 0.7 ? "high" : "full";
    // Never wall off every lane: at most two can need a lane change.
    if (kind === "full" && fulls >= 2) kind = "low";
    if (kind === "full") fulls++;
    const lane = lanes[i] as number;
    if (kind === "low") lowLane = lane;
    s.obstacles.push({ id: s.nextId++, kind, lane, d: d + i * 2.5 });
  }
  // A power-up now and then, in a lane this row leaves open.
  s.rowsToPower--;
  if (s.rowsToPower <= 0 && count < 3) {
    const kind = POWER_KINDS[Math.floor(rand(s) * POWER_KINDS.length)] ?? "magnet";
    s.powerUps.push({ id: s.nextId++, kind, lane: lanes[count] as number, d });
    s.rowsToPower = C.POWER_ROWS_MIN + Math.floor(rand(s) * C.POWER_ROWS_SPREAD);
  }
  // Pearls: an arc over a low obstacle, or a straight line in the gap after the row.
  if (lowLane >= 0 && rand(s) < 0.5) {
    for (let i = 0; i < 5; i++) {
      const t = (i - 2) / 2;
      s.pearlList.push({ id: s.nextId++, lane: lowLane, d: d + t * 3.2, y: C.BASE_Y + 1.7 * (1 - t * t * 0.55), pull: 0 });
    }
  } else {
    const lane = Math.floor(rand(s) * 3);
    for (let i = 0; i < 5; i++) {
      s.pearlList.push({ id: s.nextId++, lane, d: d + 4 + i * 1.8, y: C.BASE_Y, pull: 0 });
    }
  }
  const gap = Math.min(30, Math.max(15, s.speed * 1.05)) + rand(s) * 6;
  s.nextRowAt = d + gap;
}

export function input(s: GameState, action: Action): GameEvent | null {
  if (s.phase !== "running") return null;
  switch (action) {
    case "left":
      if (s.lane > 0) {
        s.lane--;
        return "lane";
      }
      return null;
    case "right":
      if (s.lane < 2) {
        s.lane++;
        return "lane";
      }
      return null;
    case "up":
      if (s.jumpOffset <= 0.001) {
        s.vy = C.JUMP_VELOCITY;
        s.jumpOffset = 0.002;
        s.diveTimer = 0;
        return "jump";
      }
      return null;
    case "down":
      if (s.jumpOffset > 0.001) s.vy = C.FAST_FALL;
      s.diveTimer = C.DIVE_TIME;
      return "dive";
  }
}

function damp(rate: number, dt: number): number {
  return 1 - Math.exp(-rate * dt);
}

export function step(s: GameState, dt: number): GameEvent[] {
  const events: GameEvent[] = [];
  s.time += dt;

  const close = s.phase === "running" && s.stumble > 0;
  const gapTarget =
    s.phase === "running" ? (close ? C.SHARK_CLOSE_GAP : C.SHARK_FAR_GAP) : s.phase === "over" ? C.SHARK_CATCH_GAP : C.SHARK_MENU_GAP;
  s.sharkGap += (gapTarget - s.sharkGap) * damp(s.phase === "over" ? 7 : close ? 5 : 0.7, dt);

  if (s.phase !== "running") return events;

  if (s.stumble > 0) {
    s.stumble = Math.max(0, s.stumble - dt);
    if (s.stumble === 0) events.push("safe");
    // If the shark gets too close during a stumble, it catches the player.
    if (s.sharkGap < C.SHARK_CATCH_GAP + 0.5) {
      s.phase = "over";
      events.push("crash");
    }
  }
  s.safe = Math.max(0, s.safe - dt);
  for (const k of POWER_KINDS) {
    if (s.powers[k] <= 0) continue;
    s.powers[k] = Math.max(0, s.powers[k] - dt);
    if (s.powers[k] === 0) events.push("powerEnd");
  }
  const mult = s.powers.double > 0 ? 2 : 1;

  const prev = s.distance;
  s.speed = Math.min(C.MAX_SPEED, s.speed + C.SPEED_GAIN * dt);
  s.distance += s.speed * dt;
  s.score += s.speed * dt * mult;

  s.x += ((C.LANE_X[s.lane] ?? 0) - s.x) * damp(C.LANE_SNAP, dt);

  if (s.jumpOffset > 0) {
    s.vy -= C.GRAVITY * dt;
    s.jumpOffset += s.vy * dt;
    if (s.jumpOffset <= 0) {
      s.jumpOffset = 0;
      s.vy = 0;
    }
  }
  s.diveTimer = Math.max(0, s.diveTimer - dt);
  const diveTarget = s.diveTimer > 0 && s.jumpOffset <= 0 ? 1 : 0;
  s.diveAmount += (diveTarget - s.diveAmount) * damp(C.DIVE_RATE, dt);
  s.y = C.BASE_Y + s.jumpOffset - s.diveAmount * (C.BASE_Y - C.DIVE_Y);

  while (s.nextRowAt < s.distance + C.SPAWN_AHEAD) spawnRow(s);
  const cut = s.distance - C.DESPAWN_BEHIND;
  if (s.obstacles.length > 0 && (s.obstacles[0] as Obstacle).d < cut) {
    s.obstacles = s.obstacles.filter((o) => o.d >= cut);
  }

  // Pearls (swept so a fast frame cannot skip one).
  let took = 0;
  const magnet = s.powers.magnet > 0;
  s.pearlList = s.pearlList.filter((p) => {
    if (p.d < cut) return false;
    const ahead = p.d - s.distance;
    if (magnet && ahead < C.MAGNET_REACH && ahead > -1.5) {
      // The magnet draws in pearls from every lane.
      p.pull = Math.min(1, p.pull + C.MAGNET_PULL * dt);
      if (p.pull < 1 && ahead > 0.5) return true;
    } else {
      if (p.d < prev - 0.9 || p.d > s.distance + 0.9) return true;
      if (Math.abs((C.LANE_X[p.lane] ?? 0) - s.x) > 1.0 || Math.abs(p.y - s.y) > 1.0) return true;
    }
    took++;
    return false;
  });
  if (took > 0) {
    s.streak += took;
    s.pearls += took;
    s.score += took * C.PEARL_VALUE * mult;
    events.push("pearl");
  } else if (s.distance - prev > 1) { // Reset streak if no pearls for a distance
    s.streak = 0;
  }

  if (s.powerUps.length > 0) {
    s.powerUps = s.powerUps.filter((p) => {
      if (p.d < cut) return false;
      if (p.d < prev - 0.9 || p.d > s.distance + 0.9) return true;
      if (Math.abs((C.LANE_X[p.lane] ?? 0) - s.x) > 1.0 || Math.abs(C.BASE_Y - s.y) > 1.4) return true;
      s.powers[p.kind] = C.POWER_TIME[p.kind];
      events.push(p.kind);
      return false;
    });
  }

  if (s.safe > 0) return events;
  for (const o of s.obstacles) {
    if (o.d < prev - C.HIT_DEPTH || o.d > s.distance + C.HIT_DEPTH) continue;
    if (Math.abs((C.LANE_X[o.lane] ?? 0) - s.x) > C.HIT_LANE) continue;
    const hit = o.kind === "full" || (o.kind === "low" ? s.y < C.LOW_CLEAR_Y : s.y > C.HIGH_CLEAR_Y);
    if (!hit) continue;
    s.lastHit = o;
    if (s.powers.shield > 0) {
      // The bubble takes the hit, whatever it was.
      s.powers.shield = 0;
      s.safe = C.STUMBLE_SAFE;
      s.obstacles = s.obstacles.filter((x) => x !== o);
      s.streak = 0;
      events.push("shieldPop");
    } else if (o.kind === "full" || s.stumble > 0) {
      s.phase = "over";
      s.streak = 0;
      events.push("crash");
    } else {
      // First clip of a low or high obstacle: a stumble, and the shark closes in.
      s.stumble = C.STUMBLE_TIME;
      s.safe = C.STUMBLE_SAFE;
      s.speed = Math.max(C.START_SPEED, s.speed * C.STUMBLE_SLOW);
      s.obstacles = s.obstacles.filter((x) => x !== o);
      s.streak = 0;
      events.push("stumble");
    }
    break;
  }
  return events;
}
