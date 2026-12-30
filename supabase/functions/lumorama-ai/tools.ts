export const FILTER_IDS: readonly string[] = ["fresh-mint", "soft-matte", "daylight", "clean-white", "dew", "spring", "airy", "petal", "golden-hour", "amber", "sunset", "honey", "desert", "cozy", "peach", "coral", "cinema-teal", "arctic", "ocean", "moonlight", "glacier", "twilight", "steel", "lagoon", "film-warm", "film-cool", "polaroid", "super8", "portra", "slide", "expired", "cross", "noir", "silver", "ink", "mist", "sepia", "cyan-type", "grit", "high-key", "vivid-pop", "neon", "candy", "tropical", "moody-forest", "dusk", "drama", "dreamy"];
export const CANVAS_IDS: readonly string[] = ["ig-post", "ig-portrait", "ig-story", "ig-reel", "ig-profile", "fb-post", "fb-cover", "x-post", "x-header", "tt-video", "yt-thumb", "yt-banner", "pin", "li-post", "li-banner", "snap", "wa-status", "a4", "letter", "postcard"];
export const RATIOS: readonly string[] = ["1:1", "4:5", "3:4", "2:3", "9:16", "16:9", "3:2", "4:3", "21:9"];
export const FRAMES: readonly string[] = ["none", "solid", "rounded", "gradient", "pattern", "shadow", "polaroid", "film"];
export const TOOL_NAMES = ["filter", "crop", "rotate", "flip", "straighten", "text", "skin_smooth", "remove_background", "canvas", "frame"] as const;
export type ToolName = typeof TOOL_NAMES[number];
export interface AiAction { tool: ToolName; value: string; amount: number; }

const within = (n: number, lo: number, hi: number) => Number.isInteger(n) && n >= lo && n <= hi;

export function parseActions(raw: unknown): AiAction[] {
  if (!Array.isArray(raw)) return [];
  const out: AiAction[] = [];
  for (const item of raw.slice(0, 8)) {
    if (typeof item !== "object" || item === null) continue;
    const { tool, value, amount } = item as Record<string, unknown>;
    if (typeof value !== "string" || typeof amount !== "number") continue;
    const ok =
      tool === "filter" ? (value === "none" || FILTER_IDS.includes(value)) && within(amount, 0, 100) :
      tool === "crop" ? RATIOS.includes(value) :
      tool === "rotate" ? [90, 180, 270].includes(amount) :
      tool === "flip" ? value === "horizontal" || value === "vertical" :
      tool === "straighten" ? within(amount, -45, 45) :
      tool === "text" ? value.trim().length > 0 && value.length <= 200 && !/[<>]/.test(value) && within(amount, 0, 100) :
      tool === "skin_smooth" ? within(amount, 0, 100) :
      tool === "remove_background" ? true :
      tool === "canvas" ? CANVAS_IDS.includes(value) :
      tool === "frame" ? FRAMES.includes(value) : false;
    if (ok) out.push({ tool: tool as ToolName, value, amount });
  }
  return out;
}

export const TOOL_GUIDE = [
  "Editor tools go in actions as {tool, value, amount}. Use an empty string or 0 when not needed.",
  "filter: value is a filter id or none, amount is intensity 0-100. Ids: " + FILTER_IDS.join(", "),
  "crop: value is one of " + RATIOS.join(", "),
  "rotate: amount 90, 180 or 270. flip: value horizontal or vertical. straighten: amount -45 to 45.",
  "text: value is the text, amount is vertical position 0 (top) to 100 (bottom).",
  "skin_smooth: amount 0-100. remove_background: works best on plain backdrops.",
  "canvas: value is one of " + CANVAS_IDS.join(", "),
  "frame: value is one of " + FRAMES.join(", "),
].join("\n");
