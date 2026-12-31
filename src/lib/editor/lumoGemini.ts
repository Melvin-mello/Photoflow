export function geminiPrompt(text: string): string {
  return `Edit the attached photo: ${text.trim()}\nChange only what I described and return the edited image.`;
}

type Box = { x: number; y: number; w: number; h: number };
type Size = { w: number; h: number };

export function fitReplacement(box: Box, before: Size, after: Size): Box {
  const ratio = after.w / after.h;
  if (Math.abs(ratio / (before.w / before.h) - 1) < 0.02) return { x: box.x, y: box.y, w: box.w, h: box.h };
  const w = Math.sqrt(box.w * box.h * ratio);
  const h = w / ratio;
  return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
}
