// Character roster. Pure data: no React, no three.js.

export const PREMIUM_PRICE = 0.99;

export type CategoryId = "base" | "fish" | "turtles" | "jellyfish";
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
  { id: "base", label: "Base" },
  { id: "fish", label: "Fish" },
  { id: "turtles", label: "Turtles" },
  { id: "jellyfish", label: "Jellyfish" },
];

export const CHARACTERS: CharacterDef[] = [
  // Fish — the three free base characters
  { id: "coral", name: "Coral", blurb: "A plucky clownfish who never looks back.", category: "base", kind: "fish", free: true,
    colors: { body: "#ff7a1a", accent: "#ffffff", fin: "#ff9a3c" }, shape: { stripes: 3 } },
  { id: "indigo", name: "Indigo", blurb: "A cool blue tang with a sunny tail.", category: "base", kind: "fish", free: true,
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

  { id: "sunny", name: "Sunny", blurb: "A bright yellow tang built for speed.", category: "base", kind: "fish", free: true,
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
  // Extra vibrant color-variant character models
  { id: "aurora_fish", name: "Aurora", blurb: "An electric cyan-and-gold reef racer that shimmers in deep currents.", category: "fish", kind: "fish", free: false,
    colors: { body: "#00d4ff", accent: "#ffe66d", fin: "#0077b6" }, shape: { stripes: 2, tall: 1.15 } },
  { id: "sunset_angel", name: "Sunset", blurb: "A fiery coral-pink angelfish with sweeping neon-orange fins.", category: "fish", kind: "fish", free: false,
    colors: { body: "#ff5e5b", accent: "#fff3b0", fin: "#ff9f1c" }, shape: { stripes: 3, tall: 1.4, longFins: true } },
  { id: "royal_betta", name: "Amethyst", blurb: "A royal violet betta with glowing magenta silk fins.", category: "fish", kind: "fish", free: false,
    colors: { body: "#9b5de5", accent: "#f15bb5", fin: "#5a189a" }, shape: { longFins: true, tall: 1.1 } },
  { id: "neon_puffer", name: "Zesty", blurb: "A bright lime-and-tangerine pufferfish bursting with reef energy.", category: "fish", kind: "fish", free: false,
    colors: { body: "#70e000", accent: "#ffbe0b", fin: "#38b000" }, shape: { round: true, spikes: true } },
  { id: "obsidian_fin", name: "Phantom", blurb: "A midnight-navy deep-sea swimmer with bioluminescent teal fins.", category: "fish", kind: "fish", free: false,
    colors: { body: "#1d2d44", accent: "#00f5d4", fin: "#3e5c76" }, shape: { tall: 1.25, longFins: true } },
  { id: "rose_gold_fish", name: "Rosie", blurb: "A shimmering rose-gold damselfish with pearl-white accents.", category: "fish", kind: "fish", free: false,
    colors: { body: "#ff8fab", accent: "#ffffff", fin: "#fb6f92" }, shape: { stripes: 1, tall: 1.1 } },
  { id: "golden_koi", name: "Nugget", blurb: "A gleaming 24-karat reef koi built for high-speed dashes.", category: "fish", kind: "fish", free: false,
    colors: { body: "#ffb703", accent: "#ffffff", fin: "#fb8500" }, shape: { stripes: 2, longFins: true } },
  { id: "glacier_tang", name: "Glacier", blurb: "An ice-blue arctic swimmer with crisp silver fins.", category: "fish", kind: "fish", free: false,
    colors: { body: "#90e0ef", accent: "#caf0f8", fin: "#0096c7" }, shape: { tall: 1.2 } },

  // Extra Turtle color models
  { id: "coral_turtle", name: "Coralia", blurb: "A warm sunset-coral sea turtle with a golden-rimmed shell.", category: "turtles", kind: "turtle", free: false,
    colors: { body: "#ff758f", accent: "#ffd166", fin: "#c9184a" } },
  { id: "emerald_turtle", name: "Jade", blurb: "A deep emerald reef turtle with bright aqua flippers.", category: "turtles", kind: "turtle", free: false,
    colors: { body: "#2ec4b6", accent: "#cbf3f0", fin: "#0f766e" } },
  { id: "violet_turtle", name: "Nebula", blurb: "A cosmic indigo-and-lavender sea turtle from twilight waters.", category: "turtles", kind: "turtle", free: false,
    colors: { body: "#7209b7", accent: "#f72585", fin: "#3a0ca3" } },
  { id: "gold_turtle", name: "Sol", blurb: "A sun-drenched amber-gold turtle that glides effortlessly.", category: "turtles", kind: "turtle", free: false,
    colors: { body: "#f4a261", accent: "#fefae0", fin: "#e76f51" } },

  // Extra Jellyfish color models
  { id: "prism_jelly", name: "Prism", blurb: "A radiant turquoise-and-violet jellyfish pulsing with reef light.", category: "jellyfish", kind: "jelly", free: false,
    colors: { body: "#00f5d4", accent: "#fee440", fin: "#9b5de5" } },
  { id: "sunset_jelly", name: "Flare", blurb: "A glowing tangerine-coral jelly that lights up dark trenches.", category: "jellyfish", kind: "jelly", free: false,
    colors: { body: "#ff6d00", accent: "#ffea00", fin: "#ff0054" } },
  { id: "orchid_jelly", name: "Orchid", blurb: "A luminous magenta-orchid jellyfish with trailing neon silk.", category: "jellyfish", kind: "jelly", free: false,
    colors: { body: "#e0aaff", accent: "#ffffff", fin: "#9d4edd" } },
  { id: "abyss_jelly", name: "Abyss", blurb: "A deep-ocean sapphire jelly with electric cyan tentacles.", category: "jellyfish", kind: "jelly", free: false,
    colors: { body: "#3a86ff", accent: "#80ffdb", fin: "#1d3557" } },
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
