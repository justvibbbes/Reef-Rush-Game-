// Character roster. Pure data: no React, no three.js.

export const PREMIUM_PRICE = 1.99;

export type CategoryId = "fish" | "seahorses" | "turtles" | "jellyfish";
export type CreatureKind = "fish" | "seahorse" | "turtle" | "jelly";

export interface CharacterDef {
  id: string;
  name: string;
  blurb: string;
  category: CategoryId;
  kind: CreatureKind;
  /** Free base character. Everything else costs PREMIUM_PRICE. */
  free: boolean;
  colors: { body: string; accent: string; fin: string };
  shape?: { tall?: number; round?: boolean; stripes?: number; spikes?: boolean; longFins?: boolean };
}

export const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: "fish", label: "Fish" },
  { id: "seahorses", label: "Seahorses" },
  { id: "turtles", label: "Turtles" },
  { id: "jellyfish", label: "Jellyfish" },
];

export const CHARACTERS: CharacterDef[] = [
  // Fish — the three free base characters
  { id: "coral", name: "Coral", blurb: "A plucky clownfish who never looks back.", category: "fish", kind: "fish", free: true,
    colors: { body: "#ff7a1a", accent: "#ffffff", fin: "#ff9a3c" }, shape: { stripes: 3 } },
  { id: "indigo", name: "Indigo", blurb: "A cool blue tang with a sunny tail.", category: "fish", kind: "fish", free: true,
    colors: { body: "#2a6cf0", accent: "#111a3a", fin: "#ffd43b" }, shape: { stripes: 1, tall: 1.1 } },
  { id: "sunny", name: "Sunny", blurb: "A bright yellow tang built for speed.", category: "fish", kind: "fish", free: true,
    colors: { body: "#ffd21f", accent: "#fff3a6", fin: "#ffb400" }, shape: { tall: 1.25 } },
  // Fish — premium
  { id: "duchess", name: "Duchess", blurb: "An elegant angelfish with flowing fins.", category: "fish", kind: "fish", free: false,
    colors: { body: "#e9eef5", accent: "#22252e", fin: "#f6c945" }, shape: { stripes: 3, tall: 1.6, longFins: true } },
  { id: "puff", name: "Puff", blurb: "A round pufferfish — handle with care.", category: "fish", kind: "fish", free: false,
    colors: { body: "#d9b56b", accent: "#fff6dc", fin: "#b98a3c" }, shape: { round: true, spikes: true } },
  { id: "blaze", name: "Blaze", blurb: "A fiery betta with a dramatic tail.", category: "fish", kind: "fish", free: false,
    colors: { body: "#d81e5b", accent: "#5b2a9d", fin: "#8a2be2" }, shape: { longFins: true, tall: 1.05 } },
  // Seahorses
  { id: "goldie", name: "Goldie", blurb: "A golden seahorse with a royal crown.", category: "seahorses", kind: "seahorse", free: false,
    colors: { body: "#f4b41a", accent: "#fff0b3", fin: "#ff8a3c" } },
  { id: "rosa", name: "Rosa", blurb: "A rosy seahorse who gallops the currents.", category: "seahorses", kind: "seahorse", free: false,
    colors: { body: "#ff6f91", accent: "#ffd1dc", fin: "#ffa3b8" } },
  { id: "midnight", name: "Midnight", blurb: "A violet seahorse from the deep reef.", category: "seahorses", kind: "seahorse", free: false,
    colors: { body: "#6a4bd8", accent: "#c7b8ff", fin: "#3fd0e0" } },
  // Turtles
  { id: "mossy", name: "Mossy", blurb: "A laid-back green sea turtle.", category: "turtles", kind: "turtle", free: false,
    colors: { body: "#7fcf6a", accent: "#2f7d46", fin: "#215c34" } },
  { id: "amber", name: "Amber", blurb: "A hawksbill with a honey-gold shell.", category: "turtles", kind: "turtle", free: false,
    colors: { body: "#e8c98a", accent: "#c7791f", fin: "#7a4310" } },
  { id: "tide", name: "Tide", blurb: "A deep-diving leatherback.", category: "turtles", kind: "turtle", free: false,
    colors: { body: "#5f86b8", accent: "#2b3f6b", fin: "#1b2747" } },
  // Jellyfish
  { id: "luna", name: "Luna", blurb: "A glowing moon jelly.", category: "jellyfish", kind: "jelly", free: false,
    colors: { body: "#8fd8ff", accent: "#e6f8ff", fin: "#b9a6ff" } },
  { id: "petal", name: "Petal", blurb: "A pink jelly that drifts like a blossom.", category: "jellyfish", kind: "jelly", free: false,
    colors: { body: "#ff9ccf", accent: "#ffe3f1", fin: "#ff6fb1" } },
  { id: "volt", name: "Volt", blurb: "An electric-green jelly with a spark.", category: "jellyfish", kind: "jelly", free: false,
    colors: { body: "#7dff9a", accent: "#eaffc9", fin: "#28d7c0" } },
];

export const DEFAULT_CHARACTER_ID = "coral";

export function getCharacter(id: string): CharacterDef {
  return CHARACTERS.find((c) => c.id === id) ?? (CHARACTERS[0] as CharacterDef);
}

/** Price in US dollars; 0 for free base characters. */
export function priceOf(c: CharacterDef): number {
  return c.free ? 0 : PREMIUM_PRICE;
}

export function isOwned(c: CharacterDef, purchasedIds: readonly string[]): boolean {
  return c.free || purchasedIds.includes(c.id);
}
