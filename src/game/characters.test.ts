import { describe, expect, it } from "vitest";
import { CATEGORIES, CHARACTERS, PREMIUM_PRICE, isOwned, priceOf } from "./characters";

describe("character roster", () => {
  it("has exactly 3 free base characters", () => {
    expect(CHARACTERS.filter((c) => c.free)).toHaveLength(3);
  });

  it("charges $1.99 for every other character", () => {
    expect(PREMIUM_PRICE).toBe(1.99);
    const paid = CHARACTERS.filter((c) => !c.free);
    expect(paid.length).toBeGreaterThan(0);
    for (const c of paid) expect(priceOf(c)).toBe(1.99);
    for (const c of CHARACTERS.filter((x) => x.free)) expect(priceOf(c)).toBe(0);
  });

  it("puts every character in a category, and every category has characters", () => {
    for (const cat of CATEGORIES) {
      expect(CHARACTERS.some((c) => c.category === cat.id)).toBe(true);
    }
    for (const c of CHARACTERS) expect(CATEGORIES.some((cat) => cat.id === c.category)).toBe(true);
  });

  it("locks paid characters until they are bought", () => {
    const paid = CHARACTERS.find((c) => !c.free)!;
    expect(isOwned(paid, [])).toBe(false);
    expect(isOwned(paid, [paid.id])).toBe(true);
  });
});
