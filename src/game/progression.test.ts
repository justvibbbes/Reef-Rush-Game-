import { describe, expect, it } from "vitest";
import { claimReward, createProgress, DAILY_GOALS, dayKey, normalizeProgress, recordRun, rewardsReady } from "./progression";

const DAY = "2026-12-20";

describe("saved pearls and daily goals", () => {
  it("uses the player's local calendar day", () => {
    expect(dayKey(new Date(2026, 11, 20, 23, 59))).toBe(DAY);
    expect(dayKey(new Date(2027, 0, 2))).toBe("2027-01-02");
  });

  it("banks collected pearls and adds each run total to its own goal", () => {
    const next = recordRun(createProgress(DAY), { pearls: 12, score: 700, powerUps: 2 });
    expect(next.bank).toBe(12);
    expect(next.goals.pearls.progress).toBe(12);
    expect(next.goals.score.progress).toBe(700);
    expect(next.goals.powerUps.progress).toBe(2);
    expect(rewardsReady(next)).toBe(0);
  });

  it("accumulates goals across runs and caps progress at the target", () => {
    let p = createProgress(DAY);
    p = recordRun(p, { pearls: 20, score: 1000, powerUps: 2 });
    p = recordRun(p, { pearls: 20, score: 1000, powerUps: 2 });
    expect(p.bank).toBe(40);
    expect(p.goals.pearls.progress).toBe(30);
    expect(p.goals.score.progress).toBe(1500);
    expect(p.goals.powerUps.progress).toBe(3);
    expect(rewardsReady(p)).toBe(3);
  });

  it("does not reward an incomplete goal", () => {
    const p = recordRun(createProgress(DAY), { pearls: 29, score: 1500, powerUps: 3 });
    const result = claimReward(p, "pearls");
    expect(result.awarded).toBe(0);
    expect(result.progress).toBe(p);
  });

  it("pays a completed goal once and never twice", () => {
    const def = DAILY_GOALS[0];
    const p = recordRun(createProgress(DAY), { pearls: 30, score: 0, powerUps: 0 });
    const first = claimReward(p, def.id);
    expect(first.awarded).toBe(15);
    expect(first.progress.bank).toBe(45);
    expect(first.progress.goals.pearls.claimed).toBe(true);
    const second = claimReward(first.progress, def.id);
    expect(second.awarded).toBe(0);
    expect(second.progress.bank).toBe(45);
  });

  it("starts fresh goals tomorrow but keeps saved pearls", () => {
    const p = recordRun(createProgress(DAY, 8), { pearls: 30, score: 1500, powerUps: 3 });
    const claimed = claimReward(p, "pearls").progress;
    const tomorrow = normalizeProgress(claimed, "2026-12-21");
    expect(tomorrow.bank).toBe(53);
    expect(tomorrow.goals.pearls).toEqual({ progress: 0, claimed: false });
    expect(tomorrow.goals.score.progress).toBe(0);
    expect(tomorrow.goals.powerUps.progress).toBe(0);
  });

  it("keeps valid saved progress and ignores malformed values", () => {
    const p = normalizeProgress({
      day: DAY,
      bank: 21,
      goals: { pearls: { progress: 30, claimed: true }, score: { progress: -50 }, powerUps: { progress: "lots" } },
    }, DAY);
    expect(p.bank).toBe(21);
    expect(p.goals.pearls).toEqual({ progress: 30, claimed: true });
    expect(p.goals.score.progress).toBe(0);
    expect(p.goals.powerUps.progress).toBe(0);
  });
});
