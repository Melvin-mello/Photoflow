import type { TextLayer } from "./types";

type Ctx = CanvasRenderingContext2D;

export const fontString = (l: Pick<TextLayer, "italic" | "weight" | "size" | "font">): string =>
  `${l.italic ? "italic " : ""}${l.weight} ${Math.max(1, l.size)}px "${l.font}", system-ui, sans-serif`;

const requested = new Set<string>();
/** Triggers a font load if needed; calls onReady when the font becomes available. */
export function ensureFont(l: TextLayer, onReady: () => void): void {
  if (typeof document === "undefined" || !document.fonts) return;
  const fs = fontString({ ...l, size: 16 });
  if (document.fonts.check(fs)) return;
  if (requested.has(fs)) return;
  requested.add(fs);
  document.fonts.load(fs).then((faces) => { if (faces.length === 0) window.setTimeout(() => requested.delete(fs), 2000); onReady(); }).catch(() => undefined);
}

function charsWidth(ctx: Ctx, s: string, ls: number): number {
  if (!ls) return ctx.measureText(s).width;
  let w = 0;
  for (const ch of s) w += ctx.measureText(ch).width + ls;
  return w - ls;
}

export function layoutLines(ctx: Ctx, l: TextLayer): { lines: string[]; widths: number[] } {
  ctx.font = fontString(l);
  const src = l.uppercase ? l.text.toUpperCase() : l.text;
  const maxW = Math.max(10, l.w);
  const lines: string[] = [];
  for (const para of src.split("\n")) {
    const words = para.split(" ");
    let cur = "";
    for (const word of words) {
      const test = cur ? `${cur} ${word}` : word;
      if (charsWidth(ctx, test, l.letterSpacing) > maxW && cur) {
        lines.push(cur);
        cur = word;
      } else cur = test;
    }
    lines.push(cur);
  }
  return { lines, widths: lines.map((s) => charsWidth(ctx, s, l.letterSpacing)) };
}

let scratch: Ctx | null = null;
export function measureTextHeight(l: TextLayer): number {
  if (!scratch) scratch = document.createElement("canvas").getContext("2d");
  if (!scratch) return l.h;
  const { lines } = layoutLines(scratch, l);
  return Math.max(l.size * 1.1, lines.length * l.size * l.lineHeight);
}

function makeFill(ctx: Ctx, l: TextLayer): string | CanvasGradient {
  if (!l.gradient) return l.color;
  const a = (l.gradient.angle * Math.PI) / 180;
  const dx = Math.cos(a), dy = Math.sin(a);
  const half = (Math.abs(l.w * dx) + Math.abs(l.h * dy)) / 2;
  const g = ctx.createLinearGradient(-dx * half, -dy * half, dx * half, dy * half);
  g.addColorStop(0, l.gradient.from);
  g.addColorStop(1, l.gradient.to);
  return g;
}

export function drawTextBody(ctx: Ctx, l: TextLayer, onFont: () => void): void {
  ensureFont(l, onFont);
  ctx.font = fontString(l);
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  const { lines, widths } = layoutLines(ctx, l);
  const lh = l.size * l.lineHeight;
  const top = -(lines.length * lh) / 2;
  const startX = (i: number): number => (l.align === "left" ? -l.w / 2 : l.align === "right" ? l.w / 2 - widths[i] : -widths[i] / 2);

  if (l.pill) {
    const minX = Math.min(...lines.map((_, i) => startX(i)));
    const maxX = Math.max(...lines.map((_, i) => startX(i) + widths[i]));
    ctx.fillStyle = l.pill.color;
    ctx.beginPath();
    ctx.roundRect(minX - l.pill.padding, top - l.pill.padding * 0.5, maxX - minX + l.pill.padding * 2, lines.length * lh + l.pill.padding, l.pill.radius);
    ctx.fill();
  }

  ctx.fillStyle = makeFill(ctx, l);
  ctx.lineJoin = "round";
  if (l.textShadow) {
    ctx.shadowColor = l.textShadow.color;
    ctx.shadowBlur = l.textShadow.blur;
    ctx.shadowOffsetX = l.textShadow.x;
    ctx.shadowOffsetY = l.textShadow.y;
  }
  const paint = (s: string, x: number, y: number) => {
    if (l.stroke && l.stroke.width > 0) {
      ctx.save();
      ctx.shadowColor = "transparent";
      ctx.strokeStyle = l.stroke.color;
      ctx.lineWidth = l.stroke.width * 2;
      ctx.strokeText(s, x, y);
      ctx.restore();
    }
    ctx.fillText(s, x, y);
  };

  lines.forEach((line, i) => {
    const y = top + (i + 0.5) * lh;
    const x = startX(i);
    if (l.curve !== 0) {
      const k = l.curve / 100;
      const R = Math.max(10, widths[i] / (Math.abs(k) * Math.PI));
      let pos = 0;
      for (const ch of line) {
        const cw = ctx.measureText(ch).width;
        const mid = pos + cw / 2;
        const cx = x + widths[i] / 2;
        ctx.save();
        if (k > 0) {
          const phi = -Math.PI / 2 + (mid - widths[i] / 2) / R;
          ctx.translate(cx + R * Math.cos(phi), y + R + R * Math.sin(phi));
          ctx.rotate(phi + Math.PI / 2);
        } else {
          const phi = Math.PI / 2 - (mid - widths[i] / 2) / R;
          ctx.translate(cx + R * Math.cos(phi), y - R + R * Math.sin(phi));
          ctx.rotate(phi - Math.PI / 2);
        }
        ctx.textAlign = "center";
        paint(ch, 0, 0);
        ctx.restore();
        pos += cw + l.letterSpacing;
      }
    } else if (l.letterSpacing) {
      let cx = x;
      for (const ch of line) {
        paint(ch, cx, y);
        cx += ctx.measureText(ch).width + l.letterSpacing;
      }
    } else paint(line, x, y);
    if (l.underline) {
      ctx.save();
      ctx.shadowColor = "transparent";
      ctx.fillRect(x, y + l.size * 0.42, widths[i], Math.max(1, l.size / 18));
      ctx.restore();
    }
  });
}
