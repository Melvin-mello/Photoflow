/**
 * Design tokens. The runtime values live as CSS variables in src/index.css
 * (so themes can swap them); this file documents them in TypeScript and feeds
 * the /design-system page and canvas code that needs raw values.
 */
export const colors = {
  brand: { 50: "#efefef", 300: "#cfc6ff", 500: "#7c5cff", 600: "#514475", 900: "#1a1230" },
  accent: { 500: "#ff4d9d", 300: "#f5a800" },
  neutral: { 0: "#ffffff", 50: "#efefef", 100: "#c9c9c9", 200: "#b9b9b9", 500: "#514475", 900: "#111111" },
  semantic: { success: "#a0e820", warning: "#ff8a00", danger: "#ff4d9d", info: "#7c5cff" },
} as const;

export const radii = { sm: "6px", md: "12px", lg: "18px", xl: "20px", "2xl": "26px", full: "999px" } as const;

export const spacing = { 1: "4px", 2: "8px", 3: "12px", 4: "16px", 6: "24px", 8: "32px", 12: "48px", 16: "64px", 24: "96px" } as const;

export const shadows = {
  soft: "3px 4px 0 var(--ui-stroke)",
  lift: "8px 10px 0 var(--ui-stroke)",
} as const;

export const typeScale = [
  { name: "Display", cls: "font-display text-[clamp(42px,9.5vw,96px)] font-normal uppercase leading-[0.98] tracking-[-1px] [overflow-wrap:anywhere]", sample: "Make it glow" },
  { name: "H1", cls: "font-display text-[clamp(30px,5.5vw,52px)] font-normal uppercase leading-[1.1] tracking-[-1px] [overflow-wrap:anywhere]", sample: "Heading one" },
  { name: "H2", cls: "font-display text-[clamp(28px,5vw,44px)] font-normal uppercase leading-[1.15] tracking-[-1px] [overflow-wrap:anywhere]", sample: "Heading two" },
  { name: "Body", cls: "font-sans text-base leading-[1.6]", sample: "Body copy reads comfortably at 16px with generous leading." },
  { name: "Small", cls: "font-sans text-sm font-medium text-muted", sample: "Supporting text and captions." },
] as const;

export const motion = { fast: 0.18, base: 0.25, slow: 0.6, easeOut: [0.22, 1, 0.36, 1] } as const;

export const BRAND_GRADIENT = ["#7c5cff", "#f5a800", "#ff4d9d"] as const;
