// Character roster. Pure data: no React, no three.js.

export const PREMIUM_PRICE = 0.99;

export type CategoryId = "fish" | "turtles" | "jellyfish";
export type CreatureKind = "fish" | "turtle" | "jelly";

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
  { id: "turtles", label: "Turtles" },
  { id: "jellyfish", label: "Jellyfish" },
];

export const CHARACTERS: CharacterDef[] = [
  // Fish — the three free base characters
  { id: "coral", name: "Coral", blurb: "A plucky clownfish who never looks back.", category: "fish", kind: "fish", free: true,
    colors: { body: "#ff7a1a", accent: "#ffffff", fin: "#ff9a3c" }, shape: { stripes: 3 } },
  { id: "indigo", name: "Indigo", blurb: "A cool blue tang with a sunny tail.", category: "fish", kind: "fish", free: true,
    colors: { body: "#2a6cf0", accent: "#111a3a", fin: "#ffd43b" }, shape: { stripes: 1, tall: 1.1 } },

  // Fish - additional vibrant colorways
  { id: 'mandarin', name: 'Mandarin', blurb: 'A psychedelic turquoise-and-orange reef dragonet.', category: 'fish', kind: 'fish', free: false,
    colors: { body: '#00b4d8', accent: '#ff6b00', fin: '#3a86ff' }, shape: { stripes: 3, longFins: true } },
  { id: 'gramma', name: 'Gramma', blurb: 'Half electric violet, half bright sunset gold.', category: 'fish', kind: 'fish', free: false,
    colors: { body: '#7c2ae8', accent: '#ffb703', fin: '#ff8500' }, shape: { stripes: 1 } },
  { id: 'lionfish', name: 'Lionfish', blurb: 'Bold crimson-and-cream striped reef royalty.', category: 'fish', kind: 'fish', free: false,
    colors: { body: '#d62828', accent: '#fff3e0', fin: '#f77f00' }, shape: { stripes: 3, spikes: true, longFins: true } },
  { id: 'emerald', name: 'Parrot', blurb: 'A tropical emerald-and-rose coral nibbler.', category: 'fish', kind: 'fish', free: false,
    colors: { body: '#00d2b8', accent: '#ff6b9d', fin: '#38b000' }, shape: { tall: 1.15 } },
  { id: 'koi', name: 'Goldie', blurb: 'A shimmering 24-karat gold-and-pearl swimmer.', category: 'fish', kind: 'fish', free: false,
    colors: { body: '#fbbf24', accent: '#ffffff', fin: '#f97316' }, shape: { stripes: 2, longFins: true } },

  // Turtles - additional vibrant colorways
  { id: 'emerald_t', name: 'Jade', blurb: 'A bright jade-green coastal reef sprinter.', category: 'turtles', kind: 'turtle', free: false,
    colors: { body: '#34d399', accent: '#059669', fin: '#065f46' } },
  { id: 'coral_t', name: 'Sunset', blurb: 'A warm coral-orange shell with golden flippers.', category: 'turtles', kind: 'turtle', free: false,
    colors: { body: '#fb923c', accent: '#c2410c', fin: '#facc15' } },
  { id: 'amethyst_t', name: 'Amethyst', blurb: 'A royal-violet deep-water shell guardian.', category: 'turtles', kind: 'turtle', free: false,
    colors: { body: '#c084fc', accent: '#6b21a8', fin: '#38bdf8' } },
  { id: 'crimson_t', name: 'Ruby', blurb: 'A bold ruby-red shell with sunlit gold trim.', category: 'turtles', kind: 'turtle', free: false,
    colors: { body: '#f87171', accent: '#991b1b', fin: '#fbbf24' } },
  { id: 'lagoon_t', name: 'Lagoon', blurb: 'A tropical turquoise-and-lime island swimmer.', category: 'turtles', kind: 'turtle', free: false,
    colors: { body: '#2dd4bf', accent: '#0f766e', fin: '#84cc16' } },

  // Jellyfish - additional vibrant colorways
  { id: 'solar_j', name: 'Sunburst', blurb: 'A radiant golden-amber bell with fiery ribbons.', category: 'jellyfish', kind: 'jelly', free: false,
    colors: { body: '#facc15', accent: '#fef3c7', fin: '#f97316' } },
  { id: 'prism_j', name: 'Prism', blurb: 'An iridescent violet-and-cyan bioluminescent drifter.', category: 'jellyfish', kind: 'jelly', free: false,
    colors: { body: '#c084fc', accent: '#f3e8ff', fin: '#22d3ee' } },
  { id: 'ruby_j', name: 'Crimson', blurb: 'A glowing ruby-coral bell with trailing silk.', category: 'jellyfish', kind: 'jelly', free: false,
    colors: { body: '#fb7185', accent: '#ffe4e6', fin: '#e11d48' } },
  { id: 'mint_j', name: 'Mint', blurb: 'A cool seafoam-emerald lagoon floater.', category: 'jellyfish', kind: 'jelly', free: false,
    colors: { body: '#34d399', accent: '#d1fae5', fin: '#10b981' } },
  { id: 'cobalt_j', name: 'Cobalt', blurb: 'An electric sapphire-blue midnight sparkler.', category: 'jellyfish', kind: 'jelly', free: false,
    colors: { body: '#60a5fa', accent: '#dbeafe', fin: '#2563eb' } },

  { id: "sunny", name: "Sunny", blurb: "A bright yellow tang built for speed.", category: "fish", kind: "fish", free: true,
    colors: { body: "#ffd21f", accent: "#fff3a6", fin: "#ffb400" }, shape: { tall: 1.25 } },
  // Fish — premium
  { id: "duchess", name: "Duchess", blurb: "An elegant angelfish with flowing fins.", category: "fish", kind: "fish", free: false,
    colors: { body: "#e9eef5", accent: "#22252e", fin: "#f6c945" }, shape: { stripes: 3, tall: 1.6, longFins: true } },
  { id: "puff", name: "Puff", blurb: "A round pufferfish — handle with care.", category: "fish", kind: "fish", free: false,
    colors: { body: "#d9b56b", accent: "#fff6dc", fin: "#b98a3c" }, shape: { round: true, spikes: true } },
  { id: "blaze", name: "Blaze", blurb: "A fiery betta with a dramatic tail.", category: "fish", kind: "fish", free: false,
    colors: { body: "#d81e5b", accent: "#5b2a9d", fin: "#8a2be2" }, shape: { longFins: true, tall: 1.05 } },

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


export interface ColorVariant {
  id: string;
  name: string;
  colors?: { body: string; accent: string; fin: string };
}

export const COLOR_VARIANTS: readonly ColorVariant[] = [
  { id: "default", name: "Original" },
  { id: "cyan", name: "Electric Cyan", colors: { body: "#00D4FF", accent: "#FFFFFF", fin: "#0066CC" } },
  { id: "coral", name: "Sunset Coral", colors: { body: "#FF5E5B", accent: "#FFE66D", fin: "#FF2A6D" } },
  { id: "gold", name: "Golden Reef", colors: { body: "#FFB703", accent: "#FFF3B0", fin: "#FB8500" } },
  { id: "amethyst", name: "Royal Amethyst", colors: { body: "#9B5DE5", accent: "#F15BB5", fin: "#5A189A" } },
  { id: "lime", name: "Neon Lime", colors: { body: "#38B000", accent: "#CCFF33", fin: "#007200" } },
  { id: "crimson", name: "Crimson Tide", colors: { body: "#D90429", accent: "#FFD166", fin: "#8D0801" } },
  { id: "obsidian", name: "Midnight Abyss", colors: { body: "#1D2D44", accent: "#00F5D4", fin: "#3E5C76" } },
];

const COLOR_MAP_KEY = "reef-rush:color-variants";

export function getSavedColorMap(): Record<string, string> {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(COLOR_MAP_KEY) : null;
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function getCharacterColorId(charId: string): string {
  return getSavedColorMap()[charId] ?? "default";
}

export function setCharacterColorId(charId: string, variantId: string): void {
  try {
    const map = getSavedColorMap();
    if (variantId === "default") delete map[charId];
    else map[charId] = variantId;
    localStorage.setItem(COLOR_MAP_KEY, JSON.stringify(map));
  } catch {}
}

export function applyColorVariant(base: CharacterDef, variantId?: string): CharacterDef {
  const vid = variantId ?? getCharacterColorId(base.id);
  const found = COLOR_VARIANTS.find((v) => v.id === vid);
  if (!found || !found.colors) return base;
  return { ...base, colors: found.colors };
}

export function getCharacter(id: string): CharacterDef {
  const base = CHARACTERS.find((c) => c.id === id) ?? (CHARACTERS[0] as CharacterDef);
  return applyColorVariant(base);
}

/** Price in US dollars; 0 for free base characters. */
export function priceOf(c: CharacterDef): number {
  return c.free ? 0 : PREMIUM_PRICE;
}

export function isOwned(c: CharacterDef, purchasedIds: readonly string[]): boolean {
  return c.free || purchasedIds.includes(c.id);
}
