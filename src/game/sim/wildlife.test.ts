import { describe, expect, it } from "vitest";
import { FIRST_VISIT_AT, VISIT_EVERY, VISIT_LENGTH, VISITORS, groupSize, visitAt, visitorFor } from "./wildlife";

describe("passing sea life", () => {
  it("shows only fish schools at the start of a run", () => {
    expect(visitAt(0)).toBeNull();
    expect(visitAt(FIRST_VISIT_AT - 1)).toBeNull();
  });

  it("introduces turtles, jellyfish, sharks and whales in turn as the run goes on", () => {
    const seen = [0, 1, 2, 3].map((n) => visitAt(FIRST_VISIT_AT + n * VISIT_EVERY + 10)?.kind);
    expect(seen).toEqual(["turtle", "jelly", "shark", "whale"]);
  });

  it("keeps bringing every animal back after the introductions", () => {
    for (let start = 4; start < 40; start += 4) {
      const kinds = new Set([0, 1, 2, 3].map((k) => visitorFor(start + k)));
      expect(kinds.size).toBe(VISITORS.length);
    }
  });

  it("leaves open water between visits and moves each visitor across the view", () => {
    expect(visitAt(FIRST_VISIT_AT + VISIT_LENGTH + 5)).toBeNull();
    expect(visitAt(FIRST_VISIT_AT)?.progress).toBe(0);
    expect(visitAt(FIRST_VISIT_AT + VISIT_LENGTH)?.progress).toBe(1);
  });

  it("sends bigger groups later in the run, up to three", () => {
    expect(groupSize(0)).toBe(1);
    expect(groupSize(4)).toBe(2);
    expect(groupSize(8)).toBe(3);
    expect(groupSize(40)).toBe(3);
  });
});
