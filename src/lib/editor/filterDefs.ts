import type { FilterDef } from "./types";

type A = FilterDef["adj"];
const f = (category: string, id: string, name: string, adj: A, extra: Partial<Pick<FilterDef, "split" | "mono">> = {}): FilterDef => ({ id, name, category, adj, ...extra });

/** 48 original filters in six categories. Each is a recipe over the adjustment pipeline. */
export const FILTERS: FilterDef[] = [
  // Fresh
  f("Fresh", "fresh-mint", "Mint Breeze", { exposure: 6, saturation: 8, warmth: -8, tint: -6, vibrance: 14, clarity: 8 }),
  f("Fresh", "soft-matte", "Soft Matte", { contrast: -10, fade: 28, saturation: -6, exposure: 6, highlights: -10 }),
  f("Fresh", "daylight", "Daylight", { exposure: 8, vibrance: 18, contrast: 6, warmth: 4, shadows: 14 }),
  f("Fresh", "clean-white", "Clean White", { exposure: 14, contrast: 8, saturation: -4, highlights: -14, shadows: 18 }),
  f("Fresh", "dew", "Morning Dew", { exposure: 4, saturation: 10, warmth: -4, tint: 4, fade: 10, clarity: 12 }),
  f("Fresh", "spring", "Spring Green", { vibrance: 24, saturation: 6, warmth: 6, tint: -10, shadows: 10 }),
  f("Fresh", "airy", "Airy Light", { exposure: 18, contrast: -8, saturation: -8, fade: 14, highlights: -12 }),
  f("Fresh", "petal", "Petal Pink", { warmth: 4, tint: 14, saturation: 8, exposure: 6, fade: 12 }),
  // Warm
  f("Warm", "golden-hour", "Golden Hour", { warmth: 28, exposure: 6, saturation: 10, contrast: 8, vignette: 12, highlights: -8 }),
  f("Warm", "amber", "Amber Glow", { warmth: 36, saturation: 4, contrast: 6, fade: 8 }),
  f("Warm", "sunset", "Sunset Boulevard", { warmth: 26, tint: 12, saturation: 18, contrast: 10, vignette: 16 }),
  f("Warm", "honey", "Honey", { warmth: 20, saturation: -4, fade: 14, exposure: 4, contrast: 4 }),
  f("Warm", "desert", "Desert Dust", { warmth: 22, saturation: -10, contrast: 12, fade: 12, tint: 6 }),
  f("Warm", "cozy", "Cozy Cabin", { warmth: 24, exposure: -4, contrast: 10, vignette: 22, shadows: 12 }),
  f("Warm", "peach", "Peach Fizz", { warmth: 12, tint: 10, saturation: 8, exposure: 8, fade: 10 }),
  f("Warm", "coral", "Coral Reef", { warmth: 14, saturation: 22, vibrance: 14, contrast: 8, tint: 6 }),
  // Cool
  f("Cool", "cinema-teal", "Teal & Amber", { warmth: -6, contrast: 18, saturation: 6, vignette: 18, shadows: -6 }, { split: { shadow: [20, 110, 130], high: [255, 175, 90], amount: 0.9 } }),
  f("Cool", "arctic", "Arctic", { warmth: -26, exposure: 6, contrast: 8, saturation: -6, clarity: 10 }),
  f("Cool", "ocean", "Ocean Deep", { warmth: -18, saturation: 14, contrast: 10, tint: -4, vibrance: 12 }),
  f("Cool", "moonlight", "Moonlight", { warmth: -20, exposure: -8, contrast: 14, saturation: -10, vignette: 24 }),
  f("Cool", "glacier", "Glacier", { warmth: -14, tint: -6, fade: 12, exposure: 8, saturation: -12 }),
  f("Cool", "twilight", "Twilight", { warmth: -12, tint: 14, saturation: 10, contrast: 8, vignette: 14 }),
  f("Cool", "steel", "Steel Blue", { warmth: -22, saturation: -20, contrast: 16, clarity: 14 }),
  f("Cool", "lagoon", "Lagoon", { warmth: -10, tint: -14, saturation: 18, vibrance: 14, exposure: 4 }),
  // Film
  f("Film", "film-warm", "Kodak-ish Warm", { warmth: 14, contrast: 10, saturation: -6, grain: 24, fade: 14, vignette: 10 }),
  f("Film", "film-cool", "Cool Negative", { warmth: -10, contrast: 8, grain: 22, fade: 16, tint: 4, saturation: -8 }),
  f("Film", "polaroid", "Instant 77", { warmth: 12, tint: 8, contrast: -6, fade: 26, grain: 18, saturation: -8, vignette: 14 }),
  f("Film", "super8", "Super 8", { warmth: 16, saturation: 8, contrast: 12, grain: 36, vignette: 30, fade: 10 }),
  f("Film", "portra", "Portrait 400", { warmth: 8, saturation: -4, contrast: -4, fade: 14, grain: 14, shadows: 10 }),
  f("Film", "slide", "Slide Pop", { contrast: 22, saturation: 22, grain: 10, vibrance: 8 }),
  f("Film", "expired", "Expired Roll", { warmth: 10, tint: 16, contrast: -4, fade: 30, grain: 30, saturation: -12 }),
  f("Film", "cross", "Cross Process", { contrast: 18, saturation: 14, tint: 12 }, { split: { shadow: [40, 110, 150], high: [250, 220, 120], amount: 0.8 } }),
  // Mono
  f("Mono", "noir", "Noir", { contrast: 26, exposure: -2, vignette: 22, clarity: 14 }, { mono: true }),
  f("Mono", "silver", "Silver Screen", { contrast: 10, fade: 12, clarity: 8 }, { mono: true }),
  f("Mono", "ink", "Ink Wash", { contrast: 40, exposure: -6, shadows: -12, clarity: 22 }, { mono: true }),
  f("Mono", "mist", "Mono Mist", { contrast: -12, fade: 30, exposure: 8 }, { mono: true }),
  f("Mono", "sepia", "Antique Sepia", { contrast: 6, fade: 10, vignette: 20 }, { mono: true, split: { shadow: [80, 50, 20], high: [255, 225, 175], amount: 1 } }),
  f("Mono", "cyan-type", "Cyanotype", { contrast: 12, fade: 6 }, { mono: true, split: { shadow: [10, 40, 90], high: [190, 230, 250], amount: 1 } }),
  f("Mono", "grit", "Gritty Street", { contrast: 32, grain: 40, clarity: 26, vignette: 16 }, { mono: true }),
  f("Mono", "high-key", "High Key", { exposure: 22, contrast: -8, highlights: -10, fade: 6 }, { mono: true }),
  // Vivid / Moody
  f("Vivid", "vivid-pop", "Vivid Pop", { saturation: 26, vibrance: 22, contrast: 14, clarity: 10 }),
  f("Vivid", "neon", "Neon Nights", { saturation: 30, contrast: 18, tint: 16, warmth: -8, vignette: 20, shadows: -10 }),
  f("Vivid", "candy", "Candy", { saturation: 24, exposure: 8, tint: 12, fade: 8, vibrance: 14 }),
  f("Vivid", "tropical", "Tropical", { saturation: 22, warmth: 8, tint: -8, vibrance: 20, contrast: 8 }),
  f("Vivid", "moody-forest", "Moody Forest", { saturation: -8, warmth: -4, tint: -10, contrast: 20, exposure: -10, vignette: 28, fade: 8 }),
  f("Vivid", "dusk", "Dusky Rose", { saturation: -4, warmth: 6, tint: 16, contrast: 14, exposure: -6, vignette: 24 }),
  f("Vivid", "drama", "Drama", { contrast: 30, clarity: 28, shadows: -14, highlights: -14, saturation: 8, vignette: 18 }),
  f("Vivid", "dreamy", "Dreamy Haze", { exposure: 10, contrast: -14, saturation: 8, fade: 22, warmth: 6, clarity: -10 }),
];

export const FILTER_CATEGORIES: string[] = Array.from(new Set(FILTERS.map((x) => x.category)));
export const getFilter = (id: string | null): FilterDef | null => (id ? FILTERS.find((x) => x.id === id) ?? null : null);
