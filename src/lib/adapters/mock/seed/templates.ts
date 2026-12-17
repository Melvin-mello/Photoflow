import { createImageLayer, createShapeLayer, createTextLayer, defaultFrame } from "@/lib/editor/defaults";
import type { Background, Layer } from "@/lib/editor/types";
import type { Template } from "../../types";
import { contrastRatio, hexToRgb, readableOn } from "@/lib/editor/palette";
import { daysAgo, rng } from "../store";

/** Use `preferred` when it is readable on `bg`, otherwise fall back. */
const pick = (bg: string, preferred: string, fallback: string): string => (contrastRatio(hexToRgb(preferred.slice(0, 7)), hexToRgb(bg.slice(0, 7))) >= 3 ? preferred : fallback);

interface Palette { name: string; bg: string; bg2: string; fg: string; accent: string; soft: string }
const PALETTES: Palette[] = [
  { name: "Blush", bg: "#ffd6e0", bg2: "#ffb3c7", fg: "#3b1020", accent: "#ff4f8b", soft: "#fff0f4" },
  { name: "Midnight", bg: "#12102a", bg2: "#2a1f5c", fg: "#f4f2ff", accent: "#8b73ff", soft: "#3b3580" },
  { name: "Citrus", bg: "#fff3b0", bg2: "#ffd24d", fg: "#2d2200", accent: "#ff7a00", soft: "#fffbe0" },
  { name: "Sage", bg: "#dfe8d8", bg2: "#b9cdb0", fg: "#1f2d1c", accent: "#3f7a4a", soft: "#f2f7ee" },
  { name: "Ocean", bg: "#cfeaff", bg2: "#7cc4ff", fg: "#07243d", accent: "#0b6bd6", soft: "#eef8ff" },
  { name: "Sunset", bg: "#ff9966", bg2: "#ff3d77", fg: "#ffffff", accent: "#ffe27a", soft: "#ffd1b8" },
  { name: "Lilac", bg: "#e6dcff", bg2: "#c4b0ff", fg: "#251650", accent: "#6d3bff", soft: "#f5f1ff" },
  { name: "Mono", bg: "#f2f2f2", bg2: "#d4d4d4", fg: "#111111", accent: "#111111", soft: "#ffffff" },
];

type Kind = "quote" | "sale" | "photo" | "split" | "event" | "type" | "badge" | "polaroid";
interface Style { id: string; label: string; category: string; kind: Kind; platform: string; w: number; h: number; head: string; sub: string; tags: string[] }

const STYLES: Style[] = [
  { id: "quote-post", label: "Quote", category: "Quotes", kind: "quote", platform: "Instagram", w: 1080, h: 1080, head: "Small steps still move you forward.", sub: "— Daily reminder", tags: ["quote", "motivation", "minimal", "post"] },
  { id: "quote-story", label: "Story Quote", category: "Quotes", kind: "quote", platform: "Instagram", w: 1080, h: 1920, head: "Be the calm in the chaos.", sub: "— Monday mantra", tags: ["quote", "story", "minimal", "calm"] },
  { id: "sale-post", label: "Flash Sale", category: "Sale & Promo", kind: "sale", platform: "Instagram", w: 1080, h: 1080, head: "SALE", sub: "Up to 50% off this weekend", tags: ["sale", "promo", "shop", "discount", "post"] },
  { id: "sale-story", label: "Story Sale", category: "Sale & Promo", kind: "sale", platform: "Instagram", w: 1080, h: 1920, head: "BIG DROP", sub: "New arrivals · limited stock", tags: ["sale", "story", "launch", "shop"] },
  { id: "travel-story", label: "Travel Diary", category: "Travel", kind: "photo", platform: "Instagram", w: 1080, h: 1920, head: "Lost in Lisbon", sub: "Day 03 · golden hour", tags: ["travel", "story", "photo", "vacation"] },
  { id: "travel-post", label: "Postcard", category: "Travel", kind: "polaroid", platform: "Instagram", w: 1080, h: 1350, head: "Greetings from the coast", sub: "Summer 2025", tags: ["travel", "polaroid", "summer", "postcard"] },
  { id: "birthday-story", label: "Birthday Story", category: "Celebrations", kind: "badge", platform: "Instagram", w: 1080, h: 1920, head: "Happy Birthday!", sub: "Make a wish", tags: ["birthday", "story", "party", "celebrate", "pink"] },
  { id: "birthday-post", label: "Birthday Invite", category: "Celebrations", kind: "event", platform: "Instagram", w: 1080, h: 1350, head: "You're invited", sub: "Saturday · 7 PM · Rooftop", tags: ["birthday", "invite", "party", "event"] },
  { id: "wedding", label: "Save the Date", category: "Celebrations", kind: "event", platform: "Pinterest", w: 1000, h: 1500, head: "Save the date", sub: "June 14 · Hudson Valley", tags: ["wedding", "invite", "elegant", "save the date"] },
  { id: "yt-thumb", label: "Video Thumbnail", category: "YouTube", kind: "split", platform: "YouTube", w: 1280, h: 720, head: "I tried it for 30 days", sub: "Honest results", tags: ["youtube", "thumbnail", "video", "bold"] },
  { id: "yt-type", label: "Bold Thumbnail", category: "YouTube", kind: "type", platform: "YouTube", w: 1280, h: 720, head: "DON'T DO THIS", sub: "Common mistakes", tags: ["youtube", "thumbnail", "bold", "typography"] },
  { id: "podcast", label: "Podcast Cover", category: "Business", kind: "badge", platform: "Instagram", w: 1080, h: 1080, head: "The Studio Hour", sub: "Episode 24 · Creative habits", tags: ["podcast", "cover", "audio", "business"] },
  { id: "announce", label: "Announcement", category: "Business", kind: "type", platform: "LinkedIn", w: 1200, h: 627, head: "We're hiring", sub: "Join our design team", tags: ["announcement", "linkedin", "hiring", "business"] },
  { id: "event-fb", label: "Event Cover", category: "Business", kind: "split", platform: "Facebook", w: 1200, h: 630, head: "Open studio night", sub: "Thu 6 PM · Free entry", tags: ["event", "facebook", "community", "cover"] },
  { id: "recipe", label: "Recipe Pin", category: "Food", kind: "photo", platform: "Pinterest", w: 1000, h: 1500, head: "15-minute lemon pasta", sub: "Easy weeknight dinner", tags: ["food", "recipe", "pin", "dinner", "pinterest"] },
  { id: "menu", label: "Menu Special", category: "Food", kind: "sale", platform: "Instagram", w: 1080, h: 1350, head: "TODAY'S SPECIAL", sub: "Fresh · local · seasonal", tags: ["food", "menu", "cafe", "restaurant"] },
  { id: "fitness", label: "Workout Plan", category: "Fitness", kind: "type", platform: "Instagram", w: 1080, h: 1350, head: "MOVE DAILY", sub: "20-min full body plan", tags: ["fitness", "workout", "health", "bold"] },
  { id: "realestate", label: "Just Listed", category: "Real Estate", kind: "split", platform: "Facebook", w: 1200, h: 630, head: "Just listed", sub: "3 bed · 2 bath · Sunny garden", tags: ["real estate", "listing", "home", "facebook"] },
  { id: "x-announce", label: "Launch Post", category: "Business", kind: "quote", platform: "X", w: 1600, h: 900, head: "It's finally here.", sub: "Version 2.0 is live", tags: ["launch", "x", "twitter", "announcement", "minimal"] },
  { id: "profile", label: "Profile Badge", category: "Social", kind: "badge", platform: "Instagram", w: 1080, h: 1080, head: "Hello, I'm Ana", sub: "Photographer & dreamer", tags: ["profile", "intro", "about me", "social"] },
];

function build(style: Style, p: Palette): { background: Background; layers: Layer[] } {
  const { w, h } = style;
  const m = Math.round(w * 0.08);
  const big = Math.round(Math.min(w, h) * 0.11);
  const layers: Layer[] = [];
  let background: Background = { kind: "gradient", from: p.bg, to: p.bg2, angle: 160 };
  const head = (patch: Partial<Parameters<typeof createTextLayer>[3]> = {}) =>
    createTextLayer(style.head, w, h, { x: m, w: w - m * 2, size: big, color: p.fg, name: "Headline", ...patch });
  const sub = (y: number, patch: Partial<Parameters<typeof createTextLayer>[3]> = {}) =>
    createTextLayer(style.sub, w, h, { x: m, y, w: w - m * 2, size: Math.round(big * 0.42), weight: 500, font: "Inter", color: p.fg, name: "Subtitle", ...patch });

  switch (style.kind) {
    case "quote": {
      layers.push(createShapeLayer("rect", w, h, { x: w / 2 - 40, y: h * 0.22, w: 80, h: 8, fill: p.accent, name: "Accent bar" }));
      layers.push(head({ y: h * 0.32, h: h * 0.3, font: "Playfair Display", weight: 700, size: Math.round(big * 0.95), lineHeight: 1.2 }));
      layers.push(sub(h * 0.72, { color: pick(p.bg, p.accent, p.fg), weight: 600, uppercase: true, letterSpacing: 3 }));
      break;
    }
    case "sale": {
      const cs = w * 0.8, cy = h * 0.46, bh = Math.max(64, h * 0.06), bs = Math.round(big * 0.4);
      const ink = readableOn(p.accent);
      layers.push(createShapeLayer("ellipse", w, h, { x: w * 0.1, y: cy - cs / 2, w: cs, h: cs, fill: p.accent, name: "Burst" }));
      layers.push(head({ y: cy - big * 1.5, size: Math.round(big * 1.9), weight: 800, color: ink, h: big * 2.4 }));
      layers.push(sub(cy + big * 0.7, { x: w * 0.2, w: w * 0.6, size: Math.round(big * 0.44), color: ink }));
      layers.push(createShapeLayer("rect", w, h, { x: w * 0.32, y: cy + cs * 0.3, w: w * 0.36, h: bh, fill: p.fg, radius: 999, name: "Button" }));
      layers.push(createTextLayer("Shop now", w, h, { x: w * 0.32, y: cy + cs * 0.3 + (bh - bs * 1.4) / 2, w: w * 0.36, size: bs, color: readableOn(p.fg), weight: 700, font: "Inter", name: "Button label" }));
      break;
    }
    case "photo": {
      const n = Math.round(rng(w + h)() * 5);
      layers.push(createImageLayer(`sample:${n}`, { w: 1200, h: 900 }, { x: 0, y: 0, w, h }, "Photo"));
      layers.push(createShapeLayer("rect", w, h, { x: 0, y: h * 0.55, w, h: h * 0.45, gradient: { from: "#00000000", to: "#000000cc", angle: 90 }, name: "Scrim" }));
      layers.push(head({ y: h * 0.74, color: "#ffffff", align: "left", size: Math.round(big * 1.1), h: big * 1.4 }));
      layers.push(sub(h * 0.86, { color: "#ffffffd9", align: "left" }));
      break;
    }
    case "split": {
      background = { kind: "color", color: p.bg };
      layers.push(createImageLayer(`sample:${Math.round(rng(w * 3 + h)() * 5)}`, { w: 1200, h: 900 }, { x: w * 0.5, y: 0, w: w * 0.5, h }, "Photo"));
      layers.push(head({ x: m, w: w * 0.5 - m * 1.4, y: h * 0.2, h: h * 0.4, align: "left", size: Math.round(big * 1.15), weight: 800, lineHeight: 1.05 }));
      layers.push(sub(h * 0.66, { x: m, w: w * 0.5 - m * 1.4, align: "left", color: pick(p.bg, p.accent, p.fg), weight: 700 }));
      layers.push(createShapeLayer("rect", w, h, { x: m, y: h * 0.8, w: 120, h: 10, fill: p.accent, name: "Accent bar" }));
      break;
    }
    case "event": {
      layers.push(createShapeLayer("rect", w, h, { x: m * 0.5, y: m * 0.5, w: w - m, h: h - m, fill: "#00000000", stroke: p.accent, strokeWidth: 6, radius: 24, name: "Frame" }));
      layers.push(createTextLayer("✦", w, h, { y: h * 0.2, size: big, color: p.accent, h: big * 1.4, name: "Ornament" }));
      layers.push(head({ y: h * 0.34, h: h * 0.22, font: "Playfair Display", italic: true, size: Math.round(big * 1.25) }));
      layers.push(sub(h * 0.62, { letterSpacing: 4, uppercase: true, size: Math.round(big * 0.34) }));
      break;
    }
    case "type": {
      background = { kind: "color", color: p.bg };
      layers.push(createShapeLayer("rect", w, h, { x: 0, y: h * 0.62, w, h: h * 0.38, fill: p.accent, name: "Band" }));
      layers.push(head({ y: h * 0.14, h: h * 0.5, size: Math.round(big * 1.7), weight: 800, uppercase: true, lineHeight: 0.98, font: "Anton" }));
      layers.push(sub(h * 0.76, { color: readableOn(p.accent), size: Math.round(big * 0.55), weight: 700 }));
      break;
    }
    case "badge": {
      const cs = w * 0.84, cy = h * 0.46;
      layers.push(createShapeLayer("ellipse", w, h, { x: w * 0.08, y: cy - cs / 2, w: cs, h: cs, fill: p.accent, name: "Badge" }));
      layers.push(head({ y: cy - big * 1.2, h: big * 2.4, size: Math.round(big * 1.05), color: readableOn(p.accent), w: w * 0.6, x: w * 0.2, weight: 800 }));
      layers.push(sub(cy + cs / 2 + h * 0.03, { weight: 600 }));
      break;
    }
    case "polaroid": {
      layers.push(createShapeLayer("rect", w, h, { x: w * 0.12, y: h * 0.1, w: w * 0.76, h: h * 0.72, fill: "#ffffff", name: "Card", rotation: -4, shadow: { color: "#00000055", blur: 30, x: 0, y: 14 } }));
      const ph = createImageLayer(`sample:${Math.round(rng(h)() * 5)}`, { w: 1200, h: 900 }, { x: w * 0.17, y: h * 0.14, w: w * 0.66, h: h * 0.52 }, "Photo");
      ph.rotation = -4;
      layers.push(ph);
      layers.push(head({ y: h * 0.7, h: h * 0.08, size: Math.round(big * 0.7), font: "Caveat", color: "#222222", rotation: -4, x: w * 0.17, w: w * 0.66 }));
      layers.push(sub(h * 0.88, { align: "center" }));
      break;
    }
  }
  return { background, layers };
}

function make(): Template[] {
  const out: Template[] = [];
  const rand = rng(42);
  STYLES.forEach((s, si) => {
    PALETTES.forEach((p, pi) => {
      const { background, layers } = build(s, p);
      out.push({
        slug: `${s.id}-${p.name.toLowerCase()}`,
        name: `${s.label} · ${p.name}`,
        category: s.category,
        tags: [...s.tags, p.name.toLowerCase(), s.platform.toLowerCase()],
        platform: s.platform,
        width: s.w,
        height: s.h,
        palette: [p.bg, p.bg2, p.accent, p.fg],
        premium: (si + pi) % 5 === 0,
        popularity: Math.round(rand() * 9000 + 500),
        createdAt: daysAgo(Math.round(rand() * 300)),
        doc: { width: s.w, height: s.h, background, layers, frame: defaultFrame() },
      });
    });
  });
  return out;
}

/** 20 designs × 8 palettes = 160 templates, generated deterministically. */
export const TEMPLATE_SEED: Template[] = make();
