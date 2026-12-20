// Saved pearls and daily goals. Pure rules: storage and UI live elsewhere.
export const DAILY_GOALS = [
  { id: "pearls", title: "Collect 30 pearls", target: 30, reward: 15 },
  { id: "score", title: "Score 1,500 points", target: 1500, reward: 25 },
  { id: "powerUps", title: "Grab 3 power-ups", target: 3, reward: 20 },
] as const;

export type GoalId = (typeof DAILY_GOALS)[number]["id"];
export interface GoalState {
  progress: number;
  claimed: boolean;
}
export interface Progression {
  /** Local calendar day, YYYY-MM-DD. */
  day: string;
  /** Pearls kept between runs, including claimed goal rewards. */
  bank: number;
  goals: Record<GoalId, GoalState>;
}
export interface RunSummary {
  pearls: number;
  score: number;
  powerUps: number;
}

const clean = (n: number): number => Math.max(0, Math.floor(Number.isFinite(n) ? n : 0));
const freshGoals = (): Record<GoalId, GoalState> => ({
  pearls: { progress: 0, claimed: false },
  score: { progress: 0, claimed: false },
  powerUps: { progress: 0, claimed: false },
});

export function createProgress(day: string, bank = 0): Progression {
  return { day, bank: clean(bank), goals: freshGoals() };
}

/** A local-day key; using local fields means the goals change at the player's midnight. */
export function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Validate saved data and reset only the goals when a new day starts; the pearl bank carries over. */
export function normalizeProgress(saved: unknown, day: string): Progression {
  const root = saved && typeof saved === "object" ? saved as Record<string, unknown> : {};
  const bank = clean(typeof root["bank"] === "number" ? root["bank"] : 0);
  if (root["day"] !== day) return createProgress(day, bank);

  const out = createProgress(day, bank);
  const goals = root["goals"] && typeof root["goals"] === "object" ? root["goals"] as Record<string, unknown> : {};
  for (const def of DAILY_GOALS) {
    const raw = goals[def.id] && typeof goals[def.id] === "object" ? goals[def.id] as Record<string, unknown> : {};
    const progress = Math.min(def.target, clean(typeof raw["progress"] === "number" ? raw["progress"] : 0));
    out.goals[def.id] = { progress, claimed: raw["claimed"] === true && progress >= def.target };
  }
  return out;
}

/** Bank the run's pearls and add its totals to today's goals. */
export function recordRun(current: Progression, run: RunSummary): Progression {
  const next: Progression = {
    ...current,
    bank: current.bank + clean(run.pearls),
    goals: {
      pearls: { ...current.goals.pearls },
      score: { ...current.goals.score },
      powerUps: { ...current.goals.powerUps },
    },
  };
  for (const def of DAILY_GOALS) {
    const goal = next.goals[def.id];
    goal.progress = Math.min(def.target, goal.progress + clean(run[def.id]));
  }
  return next;
}

/** Claim a completed goal once. The second claim awards nothing. */
export function claimReward(current: Progression, id: GoalId): { progress: Progression; awarded: number } {
  const def = DAILY_GOALS.find((g) => g.id === id) as (typeof DAILY_GOALS)[number];
  const goal = current.goals[id];
  if (goal.progress < def.target || goal.claimed) return { progress: current, awarded: 0 };
  return {
    progress: {
      ...current,
      bank: current.bank + def.reward,
      goals: { ...current.goals, [id]: { ...goal, claimed: true } },
    },
    awarded: def.reward,
  };
}

export function rewardsReady(p: Progression): number {
  return DAILY_GOALS.filter((def) => {
    const g = p.goals[def.id];
    return g.progress >= def.target && !g.claimed;
  }).length;
}
