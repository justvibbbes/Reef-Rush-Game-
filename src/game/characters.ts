// Character roster. Pure data: no React, no three.js.

export const PREMIUM_PRICE = 1.99;

export type CategoryId = 'fish' | 'stingrays' | 'turtles' | 'jellyfish' | 'octopi' | 'squids';
export type CreatureKind = 'fish' | 'stingray' | 'turtle' | 'jelly' | 'octopus' | 'squid';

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

export const CATEGORIES: { id: CategoryId; label: string }[] = [{ id: 'fish', label: 'Fish' }, { id: 'stingrays', label: 'Stingrays' }, { id: 'turtles', label: 'Turtles' }, { id: 'jellyfish', label: 'Jellyfish' }, { id: 'octopi', label: 'Octopi' }, { id: 'squids', label: 'Squids' }];

export const CHARACTERS: CharacterDef[] = [
  // Fish — the three free base characters
  { id: "coral", name: "Coral", blurb: "A plucky clownfish who never looks back.", category: "fish", kind: "fish", free: true,
    colors: { body: "#ff7a1a", accent: "#ffffff", fin: "#ff9a3c" }, shape: { stripes: 3 } },
  
  // Stingrays
  { id: 'manta', name: 'Manta', blurb: 'A graceful cobalt stingray with sweeping wings.', category: 'stingrays', kind: 'stingray', free: false,
    colors: { body: '#1d4ed8', accent: '#bae6fd', fin: '#38bdf8' } },
  { id: 'raymond', name: 'Spots', blurb: 'A golden leopard ray covered in ocean-blue rings.', category: 'stingrays', kind: 'stingray', free: false,
    colors: { body: '#eab308', accent: '#fef08a', fin: '#0284c7' } },
  { id: 'coralray', name: 'Rosie', blurb: 'A rosy coral-pink reef ray that glides effortlessly.', category: 'stingrays', kind: 'stingray', free: false,
    colors: { body: '#f43f5e', accent: '#ffe4e6', fin: '#fb7185' } },
  { id: 'volt', name: 'Volt', blurb: 'An electric-teal stingray with neon-cyan wingtips.', category: 'stingrays', kind: 'stingray', free: false,
    colors: { body: '#0d9488', accent: '#ccfbf1', fin: '#22d3ee' } },
  { id: 'nebula', name: 'Nebula', blurb: 'A royal-violet deep-water ray with starry markings.', category: 'stingrays', kind: 'stingray', free: false,
    colors: { body: '#6d28d9', accent: '#ede9fe', fin: '#c084fc' } },
  { id: 'sunset', name: 'Sunset', blurb: 'A warm tangerine ray with golden wing edges.', category: 'stingrays', kind: 'stingray', free: false,
    colors: { body: '#ea580c', accent: '#ffedd5', fin: '#facc15' } },

  // Octopi
  { id: 'inky', name: 'Inky', blurb: 'A clever crimson octopus with eight lively arms.', category: 'octopi', kind: 'octopus', free: false,
    colors: { body: '#dc2626', accent: '#fecaca', fin: '#f87171' } },
  { id: 'otto', name: 'Otto', blurb: 'A royal-purple reef octopus with bright gold suckers.', category: 'octopi', kind: 'octopus', free: false,
    colors: { body: '#7c3aed', accent: '#fde047', fin: '#a78bfa' } },
  { id: 'tako', name: 'Tako', blurb: 'A sunny orange mimic octopus built for tight dodges.', category: 'octopi', kind: 'octopus', free: false,
    colors: { body: '#f97316', accent: '#fed7aa', fin: '#fb923c' } },
  { id: 'aqua', name: 'Aqua', blurb: 'A turquoise blue-ringed octopus with glowing spots.', category: 'octopi', kind: 'octopus', free: false,
    colors: { body: '#0891b2', accent: '#cffafe', fin: '#22d3ee' } },
  { id: 'plum', name: 'Plum', blurb: 'A playful magenta octopus that loves high-speed runs.', category: 'octopi', kind: 'octopus', free: false,
    colors: { body: '#db2777', accent: '#fce7f3', fin: '#f472b6' } },
  { id: 'moss', name: 'Kelp', blurb: 'An emerald sea-moss octopus camouflaged for the reef.', category: 'octopi', kind: 'octopus', free: false,
    colors: { body: '#059669', accent: '#d1fae5', fin: '#34d399' } },

  // Squids
  { id: 'jet', name: 'Jet', blurb: 'A streamlined cobalt squid built for turbo sprints.', category: 'squids', kind: 'squid', free: false,
    colors: { body: '#2563eb', accent: '#dbeafe', fin: '#60a5fa' } },
  { id: 'flash', name: 'Flash', blurb: 'A bioluminescent neon-pink squid that lights the deep.', category: 'squids', kind: 'squid', free: false,
    colors: { body: '#e11d48', accent: '#ffe4e6', fin: '#fb7185' } },
  { id: 'comet', name: 'Comet', blurb: 'A golden-amber arrow squid with fiery tail fins.', category: 'squids', kind: 'squid', free: false,
    colors: { body: '#d97706', accent: '#fef3c7', fin: '#fbbf24' } },
  { id: 'prism', name: 'Prism', blurb: 'An iridescent violet-cyan reef squid.', category: 'squids', kind: 'squid', free: false,
    colors: { body: '#4f46e5', accent: '#e0e7ff', fin: '#2dd4bf' } },
  { id: 'coral_sq', name: 'Calamari', blurb: 'A lively coral-orange squid with sleek fins.', category: 'squids', kind: 'squid', free: false,
    colors: { body: '#ea580c', accent: '#ffedd5', fin: '#fdba74' } },
  { id: 'mint', name: 'Mint', blurb: 'A glowing seafoam squid with nimble tentacles.', category: 'squids', kind: 'squid', free: false,
    colors: { body: '#0d9488', accent: '#ccfbf1', fin: '#5eead4' } },
  {id:"manta",name:"Manta",blurb:"A graceful cobalt stingray with sweeping wings.",category:"stingrays",kind:"stingray",free:false,colors:{body:"#1d4ed8",accent:"#bae6fd",fin:"#38bdf8"}},{id:"raymond",name:"Spots",blurb:"A golden leopard ray covered in ocean-blue rings.",category:"stingrays",kind:"stingray",free:false,colors:{body:"#eab308",accent:"#fef08a",fin:"#0284c7"}},{id:"coralray",name:"Rosie",blurb:"A rosy coral-pink reef ray that glides effortlessly.",category:"stingrays",kind:"stingray",free:false,colors:{body:"#f43f5e",accent:"#ffe4e6",fin:"#fb7185"}},{id:"inky",name:"Inky",blurb:"A clever crimson octopus with eight lively arms.",category:"octopi",kind:"octopus",free:false,colors:{body:"#dc2626",accent:"#fecaca",fin:"#f87171"}},{id:"otto",name:"Otto",blurb:"A royal-purple reef octopus with bright gold suckers.",category:"octopi",kind:"octopus",free:false,colors:{body:"#7c3aed",accent:"#fde047",fin:"#a78bfa"}},{id:"tako",name:"Tako",blurb:"A sunny orange mimic octopus built for tight dodges.",category:"octopi",kind:"octopus",free:false,colors:{body:"#f97316",accent:"#fed7aa",fin:"#fb923c"}},{id:"jet",name:"Jet",blurb:"A streamlined cobalt squid built for turbo sprints.",category:"squids",kind:"squid",free:false,colors:{body:"#2563eb",accent:"#dbeafe",fin:"#60a5fa"}},{id:"flash",name:"Flash",blurb:"A bioluminescent neon-pink squid that lights the deep.",category:"squids",kind:"squid",free:false,colors:{body:"#e11d48",accent:"#ffe4e6",fin:"#fb7185"}},{id:"comet",name:"Comet",blurb:"A golden-amber arrow squid with fiery tail fins.",category:"squids",kind:"squid",free:false,colors:{body:"#d97706",accent:"#fef3c7",fin:"#fbbf24"}},{ id: "indigo", name: "Indigo", blurb: "A cool blue tang with a sunny tail.", category: "fish", kind: "fish", free: true,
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
  // Stingrays
  { id: 'manta', name: 'Manta', blurb: 'A graceful cobalt stingray with sweeping wings.', category: 'stingrays', kind: 'stingray', free: false,
    colors: { body: '#1d4ed8', accent: '#bae6fd', fin: '#38bdf8' } },
  { id: 'raymond', name: 'Spots', blurb: 'A golden leopard ray covered in ocean-blue rings.', category: 'stingrays', kind: 'stingray', free: false,
    colors: { body: '#eab308', accent: '#fef08a', fin: '#0284c7' } },
  { id: 'coralray', name: 'Rosie', blurb: 'A rosy coral-pink reef ray that glides effortlessly.', category: 'stingrays', kind: 'stingray', free: false,
    colors: { body: '#f43f5e', accent: '#ffe4e6', fin: '#fb7185' } },
  { id: 'volt', name: 'Volt', blurb: 'An electric-teal stingray with neon-cyan wingtips.', category: 'stingrays', kind: 'stingray', free: false,
    colors: { body: '#0d9488', accent: '#ccfbf1', fin: '#22d3ee' } },
  { id: 'nebula', name: 'Nebula', blurb: 'A royal-violet deep-water ray with starry markings.', category: 'stingrays', kind: 'stingray', free: false,
    colors: { body: '#6d28d9', accent: '#ede9fe', fin: '#c084fc' } },
  { id: 'sunset', name: 'Sunset', blurb: 'A warm tangerine ray with golden wing edges.', category: 'stingrays', kind: 'stingray', free: false,
    colors: { body: '#ea580c', accent: '#ffedd5', fin: '#facc15' } },

  // Octopi
  { id: 'inky', name: 'Inky', blurb: 'A clever crimson octopus with eight lively arms.', category: 'octopi', kind: 'octopus', free: false,
    colors: { body: '#dc2626', accent: '#fecaca', fin: '#f87171' } },
  { id: 'otto', name: 'Otto', blurb: 'A royal-purple reef octopus with bright gold suckers.', category: 'octopi', kind: 'octopus', free: false,
    colors: { body: '#7c3aed', accent: '#fde047', fin: '#a78bfa' } },
  { id: 'tako', name: 'Tako', blurb: 'A sunny orange mimic octopus built for tight dodges.', category: 'octopi', kind: 'octopus', free: false,
    colors: { body: '#f97316', accent: '#fed7aa', fin: '#fb923c' } },
  { id: 'aqua', name: 'Aqua', blurb: 'A turquoise blue-ringed octopus with glowing spots.', category: 'octopi', kind: 'octopus', free: false,
    colors: { body: '#0891b2', accent: '#cffafe', fin: '#22d3ee' } },
  { id: 'plum', name: 'Plum', blurb: 'A playful magenta octopus that loves high-speed runs.', category: 'octopi', kind: 'octopus', free: false,
    colors: { body: '#db2777', accent: '#fce7f3', fin: '#f472b6' } },
  { id: 'moss', name: 'Kelp', blurb: 'An emerald sea-moss octopus camouflaged for the reef.', category: 'octopi', kind: 'octopus', free: false,
    colors: { body: '#059669', accent: '#d1fae5', fin: '#34d399' } },

  // Squids
  { id: 'jet', name: 'Jet', blurb: 'A streamlined cobalt squid built for turbo sprints.', category: 'squids', kind: 'squid', free: false,
    colors: { body: '#2563eb', accent: '#dbeafe', fin: '#60a5fa' } },
  { id: 'flash', name: 'Flash', blurb: 'A bioluminescent neon-pink squid that lights the deep.', category: 'squids', kind: 'squid', free: false,
    colors: { body: '#e11d48', accent: '#ffe4e6', fin: '#fb7185' } },
  { id: 'comet', name: 'Comet', blurb: 'A golden-amber arrow squid with fiery tail fins.', category: 'squids', kind: 'squid', free: false,
    colors: { body: '#d97706', accent: '#fef3c7', fin: '#fbbf24' } },
  { id: 'prism', name: 'Prism', blurb: 'An iridescent violet-cyan reef squid.', category: 'squids', kind: 'squid', free: false,
    colors: { body: '#4f46e5', accent: '#e0e7ff', fin: '#2dd4bf' } },
  { id: 'coral_sq', name: 'Calamari', blurb: 'A lively coral-orange squid with sleek fins.', category: 'squids', kind: 'squid', free: false,
    colors: { body: '#ea580c', accent: '#ffedd5', fin: '#fdba74' } },
  { id: 'mint', name: 'Mint', blurb: 'A glowing seafoam squid with nimble tentacles.', category: 'squids', kind: 'squid', free: false,
    colors: { body: '#0d9488', accent: '#ccfbf1', fin: '#5eead4' } },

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
  { id: "blue-tang", name: "Blue Tang", blurb: "Rare fish swimmer ($0.99).", category: "fish", kind: "fish", free: false, colors: { body: "#ff6f61", accent: "#fff3e6", fin: "#d9483b" }, shape: { tall: 0.85, round: true, stripes: 0, spikes: false, longFins: true } },
  { id: "moorish-idol", name: "Moorish Idol", blurb: "Rare fish swimmer ($0.99).", category: "fish", kind: "fish", free: false, colors: { body: "#3b82f6", accent: "#dbeafe", fin: "#1d4ed8" }, shape: { tall: 0.95, round: false, stripes: 1, spikes: true, longFins: false } },
  { id: "mandarinfish", name: "Mandarinfish", blurb: "Rare fish swimmer ($0.99).", category: "fish", kind: "fish", free: false, colors: { body: "#facc15", accent: "#fef9c3", fin: "#ca8a04" }, shape: { tall: 1.05, round: false, stripes: 2, spikes: false, longFins: true } },
  { id: "royal-gramma", name: "Royal Gramma", blurb: "Rare fish swimmer ($0.99).", category: "fish", kind: "fish", free: false, colors: { body: "#10b981", accent: "#d1fae5", fin: "#047857" }, shape: { tall: 1.15, round: true, stripes: 3, spikes: false, longFins: false } },
  { id: "flame-angelfish", name: "Flame Angelfish", blurb: "Rare fish swimmer ($0.99).", category: "fish", kind: "fish", free: false, colors: { body: "#a855f7", accent: "#f3e8ff", fin: "#7e22ce" }, shape: { tall: 1.25, round: false, stripes: 0, spikes: false, longFins: true } },
  { id: "copperband-butterfly", name: "Copperband Butterfly", blurb: "Rare fish swimmer ($0.99).", category: "fish", kind: "fish", free: false, colors: { body: "#ec4899", accent: "#fce7f3", fin: "#be185d" }, shape: { tall: 0.85, round: false, stripes: 1, spikes: false, longFins: false } },
  { id: "lionfish", name: "Lionfish", blurb: "Rare fish swimmer ($0.99).", category: "fish", kind: "fish", free: false, colors: { body: "#06b6d4", accent: "#cffafe", fin: "#0e7490" }, shape: { tall: 0.95, round: true, stripes: 2, spikes: true, longFins: true } },
  { id: "damselfish", name: "Damselfish", blurb: "Rare fish swimmer ($0.99).", category: "fish", kind: "fish", free: false, colors: { body: "#f97316", accent: "#ffedd5", fin: "#c2410c" }, shape: { tall: 1.05, round: false, stripes: 3, spikes: false, longFins: false } },
  { id: "bannerfish", name: "Bannerfish", blurb: "Rare fish swimmer ($0.99).", category: "fish", kind: "fish", free: false, colors: { body: "#ff6f61", accent: "#fff3e6", fin: "#d9483b" }, shape: { tall: 1.15, round: false, stripes: 0, spikes: false, longFins: true } },
  { id: "baby-great-white", name: "Baby Great White", blurb: "Rare fish swimmer ($0.99).", category: "fish", kind: "fish", free: false, colors: { body: "#3b82f6", accent: "#dbeafe", fin: "#1d4ed8" }, shape: { tall: 1.25, round: true, stripes: 1, spikes: false, longFins: false } },
  { id: "hammerhead", name: "Hammerhead", blurb: "Rare fish swimmer ($0.99).", category: "fish", kind: "fish", free: false, colors: { body: "#facc15", accent: "#fef9c3", fin: "#ca8a04" }, shape: { tall: 0.85, round: false, stripes: 2, spikes: false, longFins: true } },
  { id: "manta-ray", name: "Manta Ray", blurb: "Rare fish swimmer ($0.99).", category: "fish", kind: "fish", free: false, colors: { body: "#10b981", accent: "#d1fae5", fin: "#047857" }, shape: { tall: 0.95, round: false, stripes: 3, spikes: true, longFins: false } },
  { id: "whale-shark", name: "Whale Shark", blurb: "Rare fish swimmer ($0.99).", category: "fish", kind: "fish", free: false, colors: { body: "#a855f7", accent: "#f3e8ff", fin: "#7e22ce" }, shape: { tall: 1.05, round: true, stripes: 0, spikes: false, longFins: true } },
  { id: "tiger-shark", name: "Tiger Shark", blurb: "Rare fish swimmer ($0.99).", category: "fish", kind: "fish", free: false, colors: { body: "#ec4899", accent: "#fce7f3", fin: "#be185d" }, shape: { tall: 1.15, round: false, stripes: 1, spikes: false, longFins: false } },
  { id: "thresher-shark", name: "Thresher Shark", blurb: "Rare fish swimmer ($0.99).", category: "fish", kind: "fish", free: false, colors: { body: "#06b6d4", accent: "#cffafe", fin: "#0e7490" }, shape: { tall: 1.25, round: false, stripes: 2, spikes: false, longFins: true } },
  { id: "mantis-fin", name: "Mantis Fin", blurb: "Rare fish swimmer ($0.99).", category: "fish", kind: "fish", free: false, colors: { body: "#f97316", accent: "#ffedd5", fin: "#c2410c" }, shape: { tall: 0.85, round: true, stripes: 3, spikes: false, longFins: false } },
  { id: "lanternfish", name: "Lanternfish", blurb: "Rare fish swimmer ($0.99).", category: "fish", kind: "fish", free: false, colors: { body: "#ff6f61", accent: "#fff3e6", fin: "#d9483b" }, shape: { tall: 0.95, round: false, stripes: 0, spikes: true, longFins: true } },
  { id: "barreleye-fish", name: "Barreleye Fish", blurb: "Rare fish swimmer ($0.99).", category: "fish", kind: "fish", free: false, colors: { body: "#3b82f6", accent: "#dbeafe", fin: "#1d4ed8" }, shape: { tall: 1.05, round: false, stripes: 1, spikes: false, longFins: false } },
  { id: "goblin-shark", name: "Goblin Shark", blurb: "Rare fish swimmer ($0.99).", category: "fish", kind: "fish", free: false, colors: { body: "#facc15", accent: "#fef9c3", fin: "#ca8a04" }, shape: { tall: 1.15, round: true, stripes: 2, spikes: false, longFins: true } },
  { id: "viperfish", name: "Viperfish", blurb: "Rare fish swimmer ($0.99).", category: "fish", kind: "fish", free: false, colors: { body: "#10b981", accent: "#d1fae5", fin: "#047857" }, shape: { tall: 1.25, round: false, stripes: 3, spikes: false, longFins: false } },
  { id: "flying-fish", name: "Flying Fish", blurb: "Rare fish swimmer ($0.99).", category: "fish", kind: "fish", free: false, colors: { body: "#a855f7", accent: "#f3e8ff", fin: "#7e22ce" }, shape: { tall: 0.85, round: false, stripes: 0, spikes: false, longFins: true } },
  { id: "coelacanth", name: "Coelacanth", blurb: "Rare fish swimmer ($0.99).", category: "fish", kind: "fish", free: false, colors: { body: "#ec4899", accent: "#fce7f3", fin: "#be185d" }, shape: { tall: 0.95, round: true, stripes: 1, spikes: true, longFins: false } },
  { id: "sunfish-mola", name: "Sunfish Mola", blurb: "Rare fish swimmer ($0.99).", category: "fish", kind: "fish", free: false, colors: { body: "#06b6d4", accent: "#cffafe", fin: "#0e7490" }, shape: { tall: 1.05, round: false, stripes: 2, spikes: false, longFins: true } },
  { id: "golden-leviathan", name: "Golden Leviathan", blurb: "Rare fish swimmer ($0.99).", category: "fish", kind: "fish", free: false, colors: { body: "#f97316", accent: "#ffedd5", fin: "#c2410c" }, shape: { tall: 1.15, round: false, stripes: 3, spikes: false, longFins: false } },
  { id: "celestial-koi", name: "Celestial Koi", blurb: "Rare fish swimmer ($0.99).", category: "fish", kind: "fish", free: false, colors: { body: "#ff6f61", accent: "#fff3e6", fin: "#d9483b" }, shape: { tall: 1.25, round: true, stripes: 0, spikes: false, longFins: true } },
  { id: "loggerhead", name: "Loggerhead", blurb: "Rare turtles swimmer ($0.99).", category: "turtles", kind: "turtle", free: false, colors: { body: "#06b6d4", accent: "#cffafe", fin: "#0e7490" }, shape: { tall: 0.85, round: true, stripes: 0, spikes: false, longFins: true } },
  { id: "olive-ridley", name: "Olive Ridley", blurb: "Rare turtles swimmer ($0.99).", category: "turtles", kind: "turtle", free: false, colors: { body: "#f97316", accent: "#ffedd5", fin: "#c2410c" }, shape: { tall: 0.95, round: false, stripes: 1, spikes: true, longFins: false } },
  { id: "kemps-ridley", name: "Kemps Ridley", blurb: "Rare turtles swimmer ($0.99).", category: "turtles", kind: "turtle", free: false, colors: { body: "#ff6f61", accent: "#fff3e6", fin: "#d9483b" }, shape: { tall: 1.05, round: false, stripes: 2, spikes: false, longFins: true } },
  { id: "flatback", name: "Flatback", blurb: "Rare turtles swimmer ($0.99).", category: "turtles", kind: "turtle", free: false, colors: { body: "#3b82f6", accent: "#dbeafe", fin: "#1d4ed8" }, shape: { tall: 1.15, round: true, stripes: 3, spikes: false, longFins: false } },
  { id: "painted-shell", name: "Painted Shell", blurb: "Rare turtles swimmer ($0.99).", category: "turtles", kind: "turtle", free: false, colors: { body: "#facc15", accent: "#fef9c3", fin: "#ca8a04" }, shape: { tall: 1.25, round: false, stripes: 0, spikes: false, longFins: true } },
  { id: "coral-slider", name: "Coral Slider", blurb: "Rare turtles swimmer ($0.99).", category: "turtles", kind: "turtle", free: false, colors: { body: "#10b981", accent: "#d1fae5", fin: "#047857" }, shape: { tall: 0.85, round: false, stripes: 1, spikes: false, longFins: false } },
  { id: "golden-terrapin", name: "Golden Terrapin", blurb: "Rare turtles swimmer ($0.99).", category: "turtles", kind: "turtle", free: false, colors: { body: "#a855f7", accent: "#f3e8ff", fin: "#7e22ce" }, shape: { tall: 0.95, round: true, stripes: 2, spikes: true, longFins: true } },
  { id: "jade-tortoise", name: "Jade Tortoise", blurb: "Rare turtles swimmer ($0.99).", category: "turtles", kind: "turtle", free: false, colors: { body: "#ec4899", accent: "#fce7f3", fin: "#be185d" }, shape: { tall: 1.05, round: false, stripes: 3, spikes: false, longFins: false } },
  { id: "obsidian-shell", name: "Obsidian Shell", blurb: "Rare turtles swimmer ($0.99).", category: "turtles", kind: "turtle", free: false, colors: { body: "#06b6d4", accent: "#cffafe", fin: "#0e7490" }, shape: { tall: 1.15, round: false, stripes: 0, spikes: false, longFins: true } },
  { id: "starlight-turtle", name: "Starlight Turtle", blurb: "Rare turtles swimmer ($0.99).", category: "turtles", kind: "turtle", free: false, colors: { body: "#f97316", accent: "#ffedd5", fin: "#c2410c" }, shape: { tall: 1.25, round: true, stripes: 1, spikes: false, longFins: false } },
  { id: "reef-snapper", name: "Reef Snapper", blurb: "Rare turtles swimmer ($0.99).", category: "turtles", kind: "turtle", free: false, colors: { body: "#ff6f61", accent: "#fff3e6", fin: "#d9483b" }, shape: { tall: 0.85, round: false, stripes: 2, spikes: false, longFins: true } },
  { id: "lagoon-shell", name: "Lagoon Shell", blurb: "Rare turtles swimmer ($0.99).", category: "turtles", kind: "turtle", free: false, colors: { body: "#3b82f6", accent: "#dbeafe", fin: "#1d4ed8" }, shape: { tall: 0.95, round: false, stripes: 3, spikes: true, longFins: false } },
  { id: "sunbeam-turtle", name: "Sunbeam Turtle", blurb: "Rare turtles swimmer ($0.99).", category: "turtles", kind: "turtle", free: false, colors: { body: "#facc15", accent: "#fef9c3", fin: "#ca8a04" }, shape: { tall: 1.05, round: true, stripes: 0, spikes: false, longFins: true } },
  { id: "abyssal-shell", name: "Abyssal Shell", blurb: "Rare turtles swimmer ($0.99).", category: "turtles", kind: "turtle", free: false, colors: { body: "#10b981", accent: "#d1fae5", fin: "#047857" }, shape: { tall: 1.15, round: false, stripes: 1, spikes: false, longFins: false } },
  { id: "prism-tortoise", name: "Prism Tortoise", blurb: "Rare turtles swimmer ($0.99).", category: "turtles", kind: "turtle", free: false, colors: { body: "#a855f7", accent: "#f3e8ff", fin: "#7e22ce" }, shape: { tall: 1.25, round: false, stripes: 2, spikes: false, longFins: true } },
  { id: "emerald-ridley", name: "Emerald Ridley", blurb: "Rare turtles swimmer ($0.99).", category: "turtles", kind: "turtle", free: false, colors: { body: "#ec4899", accent: "#fce7f3", fin: "#be185d" }, shape: { tall: 0.85, round: true, stripes: 3, spikes: false, longFins: false } },
  { id: "sapphire-shell", name: "Sapphire Shell", blurb: "Rare turtles swimmer ($0.99).", category: "turtles", kind: "turtle", free: false, colors: { body: "#06b6d4", accent: "#cffafe", fin: "#0e7490" }, shape: { tall: 0.95, round: false, stripes: 0, spikes: true, longFins: true } },
  { id: "amber-tortoise", name: "Amber Tortoise", blurb: "Rare turtles swimmer ($0.99).", category: "turtles", kind: "turtle", free: false, colors: { body: "#f97316", accent: "#ffedd5", fin: "#c2410c" }, shape: { tall: 1.05, round: false, stripes: 1, spikes: false, longFins: false } },
  { id: "volcanic-shell", name: "Volcanic Shell", blurb: "Rare turtles swimmer ($0.99).", category: "turtles", kind: "turtle", free: false, colors: { body: "#ff6f61", accent: "#fff3e6", fin: "#d9483b" }, shape: { tall: 1.15, round: true, stripes: 2, spikes: false, longFins: true } },
  { id: "glacier-turtle", name: "Glacier Turtle", blurb: "Rare turtles swimmer ($0.99).", category: "turtles", kind: "turtle", free: false, colors: { body: "#3b82f6", accent: "#dbeafe", fin: "#1d4ed8" }, shape: { tall: 1.25, round: false, stripes: 3, spikes: false, longFins: false } },
  { id: "banded-krait", name: "Banded Krait", blurb: "Rare turtles swimmer ($0.99).", category: "turtles", kind: "turtle", free: false, colors: { body: "#facc15", accent: "#fef9c3", fin: "#ca8a04" }, shape: { tall: 0.85, round: false, stripes: 0, spikes: false, longFins: true } },
  { id: "marine-iguana", name: "Marine Iguana", blurb: "Rare turtles swimmer ($0.99).", category: "turtles", kind: "turtle", free: false, colors: { body: "#10b981", accent: "#d1fae5", fin: "#047857" }, shape: { tall: 0.95, round: true, stripes: 1, spikes: true, longFins: false } },
  { id: "tidal-shell", name: "Tidal Shell", blurb: "Rare turtles swimmer ($0.99).", category: "turtles", kind: "turtle", free: false, colors: { body: "#a855f7", accent: "#f3e8ff", fin: "#7e22ce" }, shape: { tall: 1.05, round: false, stripes: 2, spikes: false, longFins: true } },
  { id: "kelp-rider", name: "Kelp Rider", blurb: "Rare turtles swimmer ($0.99).", category: "turtles", kind: "turtle", free: false, colors: { body: "#ec4899", accent: "#fce7f3", fin: "#be185d" }, shape: { tall: 1.15, round: false, stripes: 3, spikes: false, longFins: false } },
  { id: "poseidon-shell", name: "Poseidon Shell", blurb: "Rare turtles swimmer ($0.99).", category: "turtles", kind: "turtle", free: false, colors: { body: "#06b6d4", accent: "#cffafe", fin: "#0e7490" }, shape: { tall: 1.25, round: true, stripes: 0, spikes: false, longFins: true } },
  { id: "moon-jelly", name: "Moon Jelly", blurb: "Rare jellyfish swimmer ($0.99).", category: "jellyfish", kind: "jelly", free: false, colors: { body: "#3b82f6", accent: "#dbeafe", fin: "#1d4ed8" }, shape: { tall: 0.85, round: true, stripes: 0, spikes: false, longFins: true } },
  { id: "man-o-war", name: "Man o War", blurb: "Rare jellyfish swimmer ($0.99).", category: "jellyfish", kind: "jelly", free: false, colors: { body: "#facc15", accent: "#fef9c3", fin: "#ca8a04" }, shape: { tall: 0.95, round: false, stripes: 1, spikes: true, longFins: false } },
  { id: "sea-nettle", name: "Sea Nettle", blurb: "Rare jellyfish swimmer ($0.99).", category: "jellyfish", kind: "jelly", free: false, colors: { body: "#10b981", accent: "#d1fae5", fin: "#047857" }, shape: { tall: 1.05, round: false, stripes: 2, spikes: false, longFins: true } },
  { id: "box-jelly", name: "Box Jelly", blurb: "Rare jellyfish swimmer ($0.99).", category: "jellyfish", kind: "jelly", free: false, colors: { body: "#a855f7", accent: "#f3e8ff", fin: "#7e22ce" }, shape: { tall: 1.15, round: true, stripes: 3, spikes: false, longFins: false } },
  { id: "fried-egg-jelly", name: "Fried Egg Jelly", blurb: "Rare jellyfish swimmer ($0.99).", category: "jellyfish", kind: "jelly", free: false, colors: { body: "#ec4899", accent: "#fce7f3", fin: "#be185d" }, shape: { tall: 1.25, round: false, stripes: 0, spikes: false, longFins: true } },
  { id: "lions-mane", name: "Lions Mane", blurb: "Rare jellyfish swimmer ($0.99).", category: "jellyfish", kind: "jelly", free: false, colors: { body: "#06b6d4", accent: "#cffafe", fin: "#0e7490" }, shape: { tall: 0.85, round: false, stripes: 1, spikes: false, longFins: false } },
  { id: "crystal-jelly", name: "Crystal Jelly", blurb: "Rare jellyfish swimmer ($0.99).", category: "jellyfish", kind: "jelly", free: false, colors: { body: "#f97316", accent: "#ffedd5", fin: "#c2410c" }, shape: { tall: 0.95, round: true, stripes: 2, spikes: true, longFins: true } },
  { id: "sea-angel", name: "Sea Angel", blurb: "Rare jellyfish swimmer ($0.99).", category: "jellyfish", kind: "jelly", free: false, colors: { body: "#ff6f61", accent: "#fff3e6", fin: "#d9483b" }, shape: { tall: 1.05, round: false, stripes: 3, spikes: false, longFins: false } },
  { id: "blue-button", name: "Blue Button", blurb: "Rare jellyfish swimmer ($0.99).", category: "jellyfish", kind: "jelly", free: false, colors: { body: "#3b82f6", accent: "#dbeafe", fin: "#1d4ed8" }, shape: { tall: 1.15, round: false, stripes: 0, spikes: false, longFins: true } },
  { id: "crown-jelly", name: "Crown Jelly", blurb: "Rare jellyfish swimmer ($0.99).", category: "jellyfish", kind: "jelly", free: false, colors: { body: "#facc15", accent: "#fef9c3", fin: "#ca8a04" }, shape: { tall: 1.25, round: true, stripes: 1, spikes: false, longFins: false } },
  { id: "comb-jelly", name: "Comb Jelly", blurb: "Rare jellyfish swimmer ($0.99).", category: "jellyfish", kind: "jelly", free: false, colors: { body: "#10b981", accent: "#d1fae5", fin: "#047857" }, shape: { tall: 0.85, round: false, stripes: 2, spikes: false, longFins: true } },
  { id: "atolla-jelly", name: "Atolla Jelly", blurb: "Rare jellyfish swimmer ($0.99).", category: "jellyfish", kind: "jelly", free: false, colors: { body: "#a855f7", accent: "#f3e8ff", fin: "#7e22ce" }, shape: { tall: 0.95, round: false, stripes: 3, spikes: true, longFins: false } },
  { id: "cannonball-jelly", name: "Cannonball Jelly", blurb: "Rare jellyfish swimmer ($0.99).", category: "jellyfish", kind: "jelly", free: false, colors: { body: "#ec4899", accent: "#fce7f3", fin: "#be185d" }, shape: { tall: 1.05, round: true, stripes: 0, spikes: false, longFins: true } },
  { id: "upside-down-jelly", name: "Upside Down Jelly", blurb: "Rare jellyfish swimmer ($0.99).", category: "jellyfish", kind: "jelly", free: false, colors: { body: "#06b6d4", accent: "#cffafe", fin: "#0e7490" }, shape: { tall: 1.15, round: false, stripes: 1, spikes: false, longFins: false } },
  { id: "flower-hat-jelly", name: "Flower Hat Jelly", blurb: "Rare jellyfish swimmer ($0.99).", category: "jellyfish", kind: "jelly", free: false, colors: { body: "#f97316", accent: "#ffedd5", fin: "#c2410c" }, shape: { tall: 1.25, round: false, stripes: 2, spikes: false, longFins: true } },
  { id: "immortal-jelly", name: "Immortal Jelly", blurb: "Rare jellyfish swimmer ($0.99).", category: "jellyfish", kind: "jelly", free: false, colors: { body: "#ff6f61", accent: "#fff3e6", fin: "#d9483b" }, shape: { tall: 0.85, round: true, stripes: 3, spikes: false, longFins: false } },
  { id: "mauve-stinger", name: "Mauve Stinger", blurb: "Rare jellyfish swimmer ($0.99).", category: "jellyfish", kind: "jelly", free: false, colors: { body: "#3b82f6", accent: "#dbeafe", fin: "#1d4ed8" }, shape: { tall: 0.95, round: false, stripes: 0, spikes: true, longFins: true } },
  { id: "white-spotted", name: "White Spotted", blurb: "Rare jellyfish swimmer ($0.99).", category: "jellyfish", kind: "jelly", free: false, colors: { body: "#facc15", accent: "#fef9c3", fin: "#ca8a04" }, shape: { tall: 1.05, round: false, stripes: 1, spikes: false, longFins: false } },
  { id: "pink-meanie", name: "Pink Meanie", blurb: "Rare jellyfish swimmer ($0.99).", category: "jellyfish", kind: "jelly", free: false, colors: { body: "#10b981", accent: "#d1fae5", fin: "#047857" }, shape: { tall: 1.15, round: true, stripes: 2, spikes: false, longFins: true } },
  { id: "deep-red-jelly", name: "Deep Red Jelly", blurb: "Rare jellyfish swimmer ($0.99).", category: "jellyfish", kind: "jelly", free: false, colors: { body: "#a855f7", accent: "#f3e8ff", fin: "#7e22ce" }, shape: { tall: 1.25, round: false, stripes: 3, spikes: false, longFins: false } },
  { id: "biolume-bell", name: "Biolume Bell", blurb: "Rare jellyfish swimmer ($0.99).", category: "jellyfish", kind: "jelly", free: false, colors: { body: "#ec4899", accent: "#fce7f3", fin: "#be185d" }, shape: { tall: 0.85, round: false, stripes: 0, spikes: false, longFins: true } },
  { id: "starlight-medusa", name: "Starlight Medusa", blurb: "Rare jellyfish swimmer ($0.99).", category: "jellyfish", kind: "jelly", free: false, colors: { body: "#06b6d4", accent: "#cffafe", fin: "#0e7490" }, shape: { tall: 0.95, round: true, stripes: 1, spikes: true, longFins: false } },
  { id: "prism-jelly", name: "Prism Jelly", blurb: "Rare jellyfish swimmer ($0.99).", category: "jellyfish", kind: "jelly", free: false, colors: { body: "#f97316", accent: "#ffedd5", fin: "#c2410c" }, shape: { tall: 1.05, round: false, stripes: 2, spikes: false, longFins: true } },
  { id: "cosmic-kraken", name: "Cosmic Kraken", blurb: "Rare jellyfish swimmer ($0.99).", category: "jellyfish", kind: "jelly", free: false, colors: { body: "#ff6f61", accent: "#fff3e6", fin: "#d9483b" }, shape: { tall: 1.15, round: false, stripes: 3, spikes: false, longFins: false } },
  { id: "atlantis-bell", name: "Atlantis Bell", blurb: "Rare jellyfish swimmer ($0.99).", category: "jellyfish", kind: "jelly", free: false, colors: { body: "#3b82f6", accent: "#dbeafe", fin: "#1d4ed8" }, shape: { tall: 1.25, round: true, stripes: 0, spikes: false, longFins: true } }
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
