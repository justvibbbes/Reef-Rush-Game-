import { describe, expect, it } from "vitest";
import { BASE_Y, PEARL_VALUE, POWER_TIME, STUMBLE_TIME } from "./constants";
import { createGame, input, scoreOf, startRun, step, type GameEvent, type GameState, type ObstacleKind } from "./game";

function fresh(): GameState {
  const s = createGame();
  startRun(s, 1);
  // An empty track: each test places what it needs.
  s.nextRowAt = Infinity;
  return s;
}
function wall(s: GameState, kind: ObstacleKind, ahead = 2): void {
  s.obstacles.push({ id: 9000 + s.obstacles.length, kind, lane: 1, d: s.distance + ahead });
}
function swim(s: GameState, seconds: number): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < seconds * 60; i++) all.push(...step(s, 1 / 60));
  return all;
}

describe("run rules", () => {
  it("never blocks all three lanes with obstacles that need a lane change", () => {
    const s = createGame();
    startRun(s, 42);
    const rows = new Map<number, number>();
    for (let i = 0; i < 60 * 30 && s.phase === "running"; i++) {
      step(s, 1 / 60);
      for (const o of s.obstacles) if (o.kind === "full") rows.set(o.id, o.d);
      // keep the fish alive: dodge is not the point of this test
      s.x = 99;
    }
    const perRow = new Map<number, number>();
    for (const d of rows.values()) perRow.set(d, (perRow.get(d) ?? 0) + 1);
    expect(perRow.size).toBeGreaterThan(3);
    for (const n of perRow.values()) expect(n).toBeLessThanOrEqual(2);
  });

  it("ends the run when the fish swims straight into things", () => {
    const s = createGame();
    startRun(s, 7);
    for (let i = 0; i < 60 * 60 && s.phase === "running"; i++) step(s, 1 / 60);
    expect(s.phase).toBe("over");
  });

  it("changes lanes only inside the three lanes", () => {
    const s = createGame();
    startRun(s, 1);
    input(s, "left");
    input(s, "left");
    input(s, "left");
    expect(s.lane).toBe(0);
    input(s, "right");
    input(s, "right");
    input(s, "right");
    expect(s.lane).toBe(2);
  });

  it("lets the fish clip one low obstacle, then ends the run on a second clip while the shark is close", () => {
    const s = fresh();
    wall(s, "low");
    expect(swim(s, 0.5)).toContain("stumble");
    expect(s.phase).toBe("running");
    expect(s.stumble).toBeGreaterThan(0);
    swim(s, 1.2);
    wall(s, "high");
    expect(swim(s, 0.5)).toContain("crash");
    expect(s.phase).toBe("over");
  });

  it("forgives a second clip once the shark has dropped back", () => {
    const s = fresh();
    wall(s, "low");
    swim(s, 0.5);
    expect(swim(s, STUMBLE_TIME)).toContain("safe");
    wall(s, "low");
    swim(s, 0.5);
    expect(s.phase).toBe("running");
  });

  it("ends the run at once on a rock spire", () => {
    const s = fresh();
    wall(s, "full");
    swim(s, 0.5);
    expect(s.phase).toBe("over");
  });

  it("lets a bubble shield absorb one hit, even a rock spire", () => {
    const s = fresh();
    s.powers.shield = POWER_TIME.shield;
    wall(s, "full");
    expect(swim(s, 0.5)).toContain("shieldPop");
    expect(s.phase).toBe("running");
    expect(s.powers.shield).toBe(0);
    expect(s.stumble).toBe(0);
  });

  it("switches a power-up on when the fish swims through it and off when its time is up", () => {
    const s = fresh();
    s.powerUps.push({ id: 9100, kind: "magnet", lane: 1, d: s.distance + 2 });
    expect(swim(s, 0.5)).toContain("magnet");
    expect(s.powers.magnet).toBeGreaterThan(0);
    expect(swim(s, POWER_TIME.magnet)).toContain("powerEnd");
    expect(s.powers.magnet).toBe(0);
  });

  it("collects pearls from other lanes only while the magnet is on", () => {
    const without = fresh();
    without.pearlList.push({ id: 9200, lane: 0, d: without.distance + 6, y: BASE_Y, pull: 0 });
    swim(without, 1);
    expect(without.pearls).toBe(0);

    const withMagnet = fresh();
    withMagnet.powers.magnet = POWER_TIME.magnet;
    withMagnet.pearlList.push({ id: 9200, lane: 0, d: withMagnet.distance + 6, y: BASE_Y, pull: 0 });
    swim(withMagnet, 1);
    expect(withMagnet.pearls).toBe(1);
  });

  it("doubles the score from pearls and distance while the double power-up is on", () => {
    const plain = fresh();
    const doubled = fresh();
    doubled.powers.double = POWER_TIME.double;
    for (const s of [plain, doubled]) {
      s.pearlList.push({ id: 9300, lane: 1, d: s.distance + 3, y: BASE_Y, pull: 0 });
      swim(s, 1);
    }
    expect(plain.pearls).toBe(1);
    expect(doubled.pearls).toBe(1);
    const run = plain.distance;
    expect(scoreOf(plain)).toBe(Math.floor(run + PEARL_VALUE));
    expect(scoreOf(doubled)).toBe(Math.floor(2 * (run + PEARL_VALUE)));
  });
});
