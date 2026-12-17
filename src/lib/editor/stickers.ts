/** Original SVG sticker library, generated from small templates + a palette. */
export interface StickerDef { id: string; name: string; category: "Shapes" | "Badges" | "Doodles" | "Nature"; svg: string }

const wrap = (inner: string): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${inner}</svg>`;
const PAL: [string, string][] = [["#ff4f8b", "#ffd1e1"], ["#5b3df5", "#d9d1ff"], ["#ffb703", "#fff0b8"], ["#00b894", "#c8f5e8"], ["#0984e3", "#cfe7ff"], ["#e17055", "#ffd9cf"]];

const burst = (a: string, b: string) => wrap(`<polygon fill="${a}" points="${Array.from({ length: 24 }, (_, i) => { const r = i % 2 ? 36 : 48; const t = (i * Math.PI) / 12; return `${50 + r * Math.cos(t)},${50 + r * Math.sin(t)}`; }).join(" ")}"/><circle cx="50" cy="50" r="26" fill="${b}"/>`);
const sparkle = (a: string) => wrap(`<path fill="${a}" d="M50 4 C54 34 66 46 96 50 C66 54 54 66 50 96 C46 66 34 54 4 50 C34 46 46 34 50 4Z"/>`);
const heart = (a: string, b: string) => wrap(`<path fill="${a}" d="M50 90 C8 60 6 28 28 18 C40 13 50 22 50 30 C50 22 60 13 72 18 C94 28 92 60 50 90Z"/><ellipse cx="32" cy="30" rx="8" ry="5" fill="${b}" transform="rotate(-30 32 30)"/>`);
const bubble = (a: string, b: string) => wrap(`<path fill="${a}" d="M14 18 H86 Q94 18 94 26 V58 Q94 66 86 66 H58 L40 86 V66 H14 Q6 66 6 58 V26 Q6 18 14 18Z"/><rect x="22" y="32" width="56" height="6" rx="3" fill="${b}"/><rect x="22" y="46" width="36" height="6" rx="3" fill="${b}"/>`);
const ribbon = (a: string, b: string) => wrap(`<path fill="${b}" d="M30 60 L18 96 L38 86 L50 98 L48 60Z"/><path fill="${b}" d="M70 60 L82 96 L62 86 L50 98 L52 60Z"/><circle cx="50" cy="40" r="32" fill="${a}"/><circle cx="50" cy="40" r="24" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="4 4"/>`);
const blob = (a: string) => wrap(`<path fill="${a}" d="M72 14 C92 26 98 52 84 72 C70 92 40 98 22 80 C4 62 8 32 28 18 C44 6 58 6 72 14Z"/>`);
const sun = (a: string, b: string) => wrap(`<g stroke="${a}" stroke-width="6" stroke-linecap="round">${Array.from({ length: 12 }, (_, i) => { const t = (i * Math.PI) / 6; return `<line x1="${50 + 34 * Math.cos(t)}" y1="${50 + 34 * Math.sin(t)}" x2="${50 + 46 * Math.cos(t)}" y2="${50 + 46 * Math.sin(t)}"/>`; }).join("")}</g><circle cx="50" cy="50" r="24" fill="${a}"/><circle cx="50" cy="50" r="14" fill="${b}"/>`);
const cloud = (a: string) => wrap(`<path fill="${a}" d="M26 74 C10 74 6 52 24 48 C24 28 52 20 62 40 C80 34 94 52 82 68 C80 74 74 74 70 74Z"/>`);
const flower = (a: string, b: string) => wrap(`${Array.from({ length: 6 }, (_, i) => `<ellipse cx="50" cy="26" rx="13" ry="22" fill="${a}" transform="rotate(${i * 60} 50 50)"/>`).join("")}<circle cx="50" cy="50" r="12" fill="${b}"/>`);
const bolt = (a: string) => wrap(`<path fill="${a}" d="M58 4 L22 56 H44 L38 96 L78 38 H54Z"/>`);
const crown = (a: string, b: string) => wrap(`<path fill="${a}" d="M10 76 L16 28 L36 50 L50 20 L64 50 L84 28 L90 76Z"/><rect x="10" y="76" width="80" height="10" rx="4" fill="${b}"/><circle cx="50" cy="20" r="5" fill="${b}"/>`);
const check = (a: string) => wrap(`<circle cx="50" cy="50" r="44" fill="${a}"/><path d="M28 52 L44 68 L74 34" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`);
const tag = (a: string, b: string) => wrap(`<path fill="${a}" d="M8 50 L40 14 H88 V86 H40Z"/><circle cx="34" cy="50" r="7" fill="${b}"/><rect x="50" y="42" width="30" height="7" rx="3" fill="${b}"/><rect x="50" y="56" width="20" height="7" rx="3" fill="${b}"/>`);
const squiggle = (a: string) => wrap(`<path d="M6 54 Q20 24 34 54 T62 54 T94 54" fill="none" stroke="${a}" stroke-width="9" stroke-linecap="round"/>`);
const arrow = (a: string) => wrap(`<path d="M10 60 C30 20 62 20 80 50" fill="none" stroke="${a}" stroke-width="7" stroke-linecap="round"/><path d="M62 52 L82 52 L82 30" fill="none" stroke="${a}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`);
const rainbow = () => wrap(["#ff4f8b", "#ffb703", "#00b894", "#0984e3", "#5b3df5"].map((c, i) => `<path d="M${10 + i * 7} 80 A${40 - i * 7} ${40 - i * 7} 0 0 1 ${90 - i * 7} 80" fill="none" stroke="${c}" stroke-width="7"/>`).join(""));
const ring = (a: string) => wrap(`<circle cx="50" cy="50" r="40" fill="none" stroke="${a}" stroke-width="8"/><circle cx="50" cy="50" r="26" fill="none" stroke="${a}" stroke-width="3" stroke-dasharray="3 7" stroke-linecap="round"/>`);
const confetti = (a: string, b: string) => wrap(Array.from({ length: 22 }, (_, i) => `<rect x="${(i * 37) % 90 + 3}" y="${(i * 53) % 90 + 3}" width="6" height="10" rx="2" fill="${i % 2 ? a : b}" transform="rotate(${i * 47} ${(i * 37) % 90 + 6} ${(i * 53) % 90 + 8})"/>`).join(""));
const leaf = (a: string, b: string) => wrap(`<path fill="${a}" d="M12 88 C8 40 40 8 90 10 C92 60 60 92 12 88Z"/><path d="M14 86 C34 62 56 38 84 16" fill="none" stroke="${b}" stroke-width="3"/>`);
const moon = (a: string) => wrap(`<path fill="${a}" d="M64 8 A42 42 0 1 0 92 64 A34 34 0 1 1 64 8Z"/>`);

const makers: { name: string; category: StickerDef["category"]; fn: (a: string, b: string) => string }[] = [
  { name: "Burst", category: "Badges", fn: burst }, { name: "Sparkle", category: "Shapes", fn: (a) => sparkle(a) }, { name: "Heart", category: "Shapes", fn: heart },
  { name: "Bubble", category: "Doodles", fn: bubble }, { name: "Ribbon", category: "Badges", fn: ribbon }, { name: "Blob", category: "Shapes", fn: (a) => blob(a) },
  { name: "Sun", category: "Nature", fn: sun }, { name: "Cloud", category: "Nature", fn: (a) => cloud(a) }, { name: "Flower", category: "Nature", fn: flower },
  { name: "Bolt", category: "Shapes", fn: (a) => bolt(a) }, { name: "Crown", category: "Badges", fn: crown }, { name: "Check", category: "Badges", fn: (a) => check(a) },
  { name: "Price tag", category: "Badges", fn: tag }, { name: "Squiggle", category: "Doodles", fn: (a) => squiggle(a) }, { name: "Arrow", category: "Doodles", fn: (a) => arrow(a) },
  { name: "Ring", category: "Doodles", fn: (a) => ring(a) }, { name: "Confetti", category: "Doodles", fn: confetti }, { name: "Leaf", category: "Nature", fn: leaf }, { name: "Moon", category: "Nature", fn: (a) => moon(a) },
];

export const STICKERS: StickerDef[] = [
  ...makers.flatMap((m, i) => [0, 1, 2].map((v): StickerDef => { const [a, b] = PAL[(i + v * 2) % PAL.length]; return { id: `${m.name}-${v}`, name: m.name, category: m.category, svg: m.fn(a, b) }; })),
  { id: "rainbow", name: "Rainbow", category: "Nature", svg: rainbow() },
];

export const EMOJI = ["😀", "😍", "🥳", "😎", "🤩", "😂", "🥹", "🔥", "✨", "💖", "💯", "🎉", "🎂", "🎁", "🌈", "☀️", "🌙", "⭐", "🌸", "🌿", "🍕", "🍓", "☕", "🍩", "🎧", "📸", "✈️", "🏝️", "🐶", "🐱", "🦋", "🌻", "💫", "🎈", "🪩", "👑", "💌", "🧡", "💙", "🖤", "👏", "🙌", "👀", "📍", "🛍️", "🏆", "🚀", "🎬", "🎨", "🧿"];

export const TEXT_PRESETS: { name: string; text: string; patch: Record<string, unknown> }[] = [
  { name: "Bold headline", text: "BIG NEWS", patch: { font: "Anton", weight: 400, uppercase: true, letterSpacing: 2, color: "#ffffff", stroke: null } },
  { name: "Elegant serif", text: "Golden hour", patch: { font: "Playfair Display", weight: 700, italic: true, color: "#ffffff" } },
  { name: "Handwritten", text: "good vibes only", patch: { font: "Caveat", weight: 700, color: "#ffffff" } },
  { name: "Neon", text: "OPEN LATE", patch: { font: "Bebas Neue", weight: 400, color: "#ffffff", letterSpacing: 6, textShadow: { color: "#ff4f8b", blur: 24, x: 0, y: 0 } } },
  { name: "Outline", text: "OUTLINE", patch: { font: "Anton", weight: 400, color: "#00000000", stroke: { width: 3, color: "#ffffff" } } },
  { name: "Pill label", text: "NEW DROP", patch: { font: "Inter", weight: 800, color: "#14121f", letterSpacing: 3, pill: { color: "#ffffff", padding: 28, radius: 999 } } },
  { name: "Gradient pop", text: "Hello!", patch: { font: "Bricolage Grotesque", weight: 800, gradient: { from: "#ffb703", to: "#ff4f8b", angle: 90 } } },
  { name: "Arc badge", text: "SUMMER VIBES", patch: { font: "Montserrat", weight: 800, curve: 55, letterSpacing: 4, color: "#ffffff" } },
];

export const FONTS = [
  "Inter", "Bricolage Grotesque", "Playfair Display", "Anton", "Caveat", "Bebas Neue", "Montserrat", "Poppins", "Lora", "Merriweather",
  "Oswald", "Raleway", "Pacifico", "Dancing Script", "Lobster", "Abril Fatface", "DM Serif Display", "Space Grotesk", "Archivo Black", "Fredoka",
  "Permanent Marker", "Righteous", "Cinzel", "Josefin Sans", "Work Sans", "Rubik", "Quicksand", "Nunito", "Satisfy", "Press Start 2P", "Shadows Into Light", "Courier Prime",
] as const;

export const FONTS_CSS_URL = `https://fonts.googleapis.com/css2?${FONTS.filter((f) => f !== "Inter" && f !== "Bricolage Grotesque").map((f) => `family=${f.replace(/ /g, "+")}`).join("&")}&display=swap`;
