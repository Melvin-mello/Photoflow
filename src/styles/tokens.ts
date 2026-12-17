/**
 * Design tokens. The runtime values live as CSS variables in src/index.css
 * (so themes can swap them); this file documents them in TypeScript and feeds
 * the /design-system page and canvas code that needs raw values.
 */
export const colors = {
  brand: { 50: "#eeeaff", 300: "#a897ff", 500: "#5b3df5", 600: "#4a2ee0", 900: "#1d1060" },
  accent: { 500: "#ff4f8b", 300: "#ff9bbd" },
  neutral: { 0: "#ffffff", 50: "#fbfaf8", 100: "#f3f1ed", 200: "#e6e2da", 500: "#5e5a6e", 900: "#14121f" },
  semantic: { success: "#0f8a5f", warning: "#b45f06", danger: "#d1293d", info: "#2563eb" },
} as const;

export const radii = { sm: "8px", md: "12px", lg: "16px", xl: "20px", "2xl": "28px", full: "9999px" } as const;

export const spacing = { 1: "4px", 2: "8px", 3: "12px", 4: "16px", 6: "24px", 8: "32px", 12: "48px", 16: "64px", 24: "96px" } as const;

export const shadows = {
  soft: "0 1px 2px rgb(20 18 31 / 0.04), 0 8px 24px -8px rgb(20 18 31 / 0.10)",
  lift: "0 2px 4px rgb(20 18 31 / 0.05), 0 24px 48px -16px rgb(91 61 245 / 0.28)",
} as const;

export const typeScale = [
  { name: "Display", cls: "font-display text-6xl font-extrabold", sample: "Make it glow" },
  { name: "H1", cls: "font-display text-4xl font-bold", sample: "Heading one" },
  { name: "H2", cls: "font-display text-2xl font-bold", sample: "Heading two" },
  { name: "Body", cls: "text-base", sample: "Body copy reads comfortably at 16px with generous leading." },
  { name: "Small", cls: "text-sm text-muted", sample: "Supporting text and captions." },
] as const;

export const motion = { fast: 0.12, base: 0.22, slow: 0.42, easeOut: [0.22, 1, 0.36, 1] } as const;

export const BRAND_GRADIENT = ["#5b3df5", "#b13fe0", "#ff4f8b"] as const;
