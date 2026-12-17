import type { MaskShape, OverlayKind, ShapeKind } from "./types";
import { rng } from "../adapters/mock/store";

type Ctx = CanvasRenderingContext2D;

/** Traces a path in local coordinates centred on (0,0) inside a w×h box. */
export function shapePath(ctx: Ctx, kind: ShapeKind, w: number, h: number, radius = 0): void {
  const x0 = -w / 2, y0 = -h / 2;
  const P = (u: number, v: number): [number, number] => [x0 + u * w, y0 + v * h];
  ctx.beginPath();
  switch (kind) {
    case "rect":
    case "line":
      ctx.roundRect(x0, y0, w, h, Math.min(radius, Math.min(w, h) / 2));
      break;
    case "ellipse":
      ctx.ellipse(0, 0, Math.abs(w) / 2, Math.abs(h) / 2, 0, 0, Math.PI * 2);
      break;
    case "triangle": {
      ctx.moveTo(...P(0.5, 0));
      ctx.lineTo(...P(1, 1));
      ctx.lineTo(...P(0, 1));
      ctx.closePath();
      break;
    }
    case "diamond": {
      ctx.moveTo(...P(0.5, 0));
      ctx.lineTo(...P(1, 0.5));
      ctx.lineTo(...P(0.5, 1));
      ctx.lineTo(...P(0, 0.5));
      ctx.closePath();
      break;
    }
    case "hexagon": {
      [[0.25, 0], [0.75, 0], [1, 0.5], [0.75, 1], [0.25, 1], [0, 0.5]].forEach(([u, v], i) => (i ? ctx.lineTo(...P(u, v)) : ctx.moveTo(...P(u, v))));
      ctx.closePath();
      break;
    }
    case "star": {
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 === 0 ? 0.5 : 0.21;
        const px = Math.cos(a) * r * w, py = Math.sin(a) * r * h;
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.closePath();
      break;
    }
    case "heart": {
      ctx.moveTo(...P(0.5, 0.92));
      ctx.bezierCurveTo(...P(0.05, 0.6), ...P(0, 0.25), ...P(0.25, 0.12));
      ctx.bezierCurveTo(...P(0.4, 0.04), ...P(0.5, 0.15), ...P(0.5, 0.25));
      ctx.bezierCurveTo(...P(0.5, 0.15), ...P(0.6, 0.04), ...P(0.75, 0.12));
      ctx.bezierCurveTo(...P(1, 0.25), ...P(0.95, 0.6), ...P(0.5, 0.92));
      ctx.closePath();
      break;
    }
    case "arrow": {
      const hh = Math.max(h, w * 0.08);
      ctx.moveTo(x0, -hh / 4);
      ctx.lineTo(w / 2 - hh * 1.6, -hh / 4);
      ctx.lineTo(w / 2 - hh * 1.6, -hh);
      ctx.lineTo(w / 2, 0);
      ctx.lineTo(w / 2 - hh * 1.6, hh);
      ctx.lineTo(w / 2 - hh * 1.6, hh / 4);
      ctx.lineTo(x0, hh / 4);
      ctx.closePath();
      break;
    }
  }
}

export function fillMask(ctx: Ctx, shape: MaskShape, w: number, h: number): void {
  ctx.fillStyle = "#000";
  if (shape === "fade-down" || shape === "fade-right") {
    const g = shape === "fade-down" ? ctx.createLinearGradient(0, -h / 2, 0, h / 2) : ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    g.addColorStop(0, "rgba(0,0,0,1)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    return;
  }
  const kind: ShapeKind = shape === "circle" ? "ellipse" : shape === "rounded" ? "rect" : shape;
  shapePath(ctx, kind, w, h, shape === "rounded" ? Math.min(w, h) * 0.18 : 0);
  ctx.fill();
}

export const MASK_SHAPES: { id: MaskShape; label: string }[] = [
  { id: "circle", label: "Circle" }, { id: "rounded", label: "Rounded" }, { id: "heart", label: "Heart" }, { id: "star", label: "Star" },
  { id: "diamond", label: "Diamond" }, { id: "fade-down", label: "Fade ↓" }, { id: "fade-right", label: "Fade →" },
];

export const OVERLAYS: { id: OverlayKind; label: string }[] = [
  { id: "leak-warm", label: "Warm leak" }, { id: "leak-cool", label: "Cool leak" }, { id: "leak-rose", label: "Rose leak" }, { id: "bokeh", label: "Bokeh" },
  { id: "dust", label: "Dust" }, { id: "paper", label: "Paper" }, { id: "halftone", label: "Halftone" }, { id: "scanlines", label: "Scanlines" },
  { id: "glow", label: "Glow" }, { id: "grid-lines", label: "Grid" },
];

/** Procedural light leaks / textures drawn in local coordinates. */
export function drawOverlay(ctx: Ctx, kind: OverlayKind, w: number, h: number, intensity: number): void {
  ctx.save();
  ctx.translate(-w / 2, -h / 2);
  ctx.globalAlpha *= intensity;
  const r = rng(kind.length * 977 + kind.charCodeAt(kind.length - 1));
  const lin = (x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([o, c]) => g.addColorStop(o, c));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  };
  const rad = (x: number, y: number, rr: number, c0: string, c1: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, rr);
    g.addColorStop(0, c0);
    g.addColorStop(1, c1);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  };
  switch (kind) {
    case "leak-warm":
      lin(0, 0, w * 0.7, h * 0.5, [[0, "rgba(255,120,30,0.95)"], [0.4, "rgba(255,190,60,0.45)"], [1, "rgba(255,200,80,0)"]]);
      rad(w * 0.1, h * 0.1, w * 0.5, "rgba(255,240,180,0.8)", "rgba(255,200,80,0)");
      break;
    case "leak-cool":
      lin(w, 0, w * 0.3, h * 0.6, [[0, "rgba(60,140,255,0.9)"], [0.5, "rgba(120,80,255,0.4)"], [1, "rgba(120,80,255,0)"]]);
      break;
    case "leak-rose":
      lin(0, h, w * 0.7, h * 0.3, [[0, "rgba(255,70,140,0.9)"], [0.5, "rgba(255,150,100,0.4)"], [1, "rgba(255,150,100,0)"]]);
      break;
    case "glow":
      rad(w / 2, h / 2, Math.max(w, h) * 0.7, "rgba(255,255,255,0.85)", "rgba(255,255,255,0)");
      break;
    case "bokeh":
      for (let i = 0; i < 26; i++) {
        const x = r() * w, y = r() * h, rr = (0.02 + r() * 0.06) * Math.min(w, h);
        const hue = 20 + r() * 40;
        ctx.fillStyle = `hsla(${hue},100%,${70 + r() * 20}%,${0.12 + r() * 0.3})`;
        ctx.beginPath();
        ctx.arc(x, y, rr, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case "dust":
      for (let i = 0; i < 260; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.6})`;
        ctx.beginPath();
        ctx.arc(r() * w, r() * h, 0.6 + r() * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 12; i++) {
        ctx.strokeStyle = "rgba(255,255,255,0.35)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        const x = r() * w, y = r() * h;
        ctx.moveTo(x, y);
        ctx.lineTo(x + (r() - 0.5) * 60, y + (r() - 0.5) * 60);
        ctx.stroke();
      }
      break;
    case "paper":
      ctx.fillStyle = "rgba(245,238,225,1)";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 1800; i++) {
        ctx.fillStyle = `rgba(120,100,80,${r() * 0.18})`;
        ctx.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
      }
      break;
    case "halftone": {
      const step = Math.max(10, Math.min(w, h) / 48);
      ctx.fillStyle = "rgba(0,0,0,0.9)";
      for (let y = 0; y < h; y += step) {
        for (let x = 0; x < w; x += step) {
          const rr = (step / 2) * (y / h) * 0.9;
          ctx.beginPath();
          ctx.arc(x + step / 2, y + step / 2, rr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    case "scanlines":
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1.5);
      break;
    case "grid-lines":
      ctx.strokeStyle = "rgba(255,255,255,0.8)";
      ctx.lineWidth = Math.max(1, w / 600);
      for (let i = 1; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo((w * i) / 3, 0); ctx.lineTo((w * i) / 3, h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, (h * i) / 3); ctx.lineTo(w, (h * i) / 3); ctx.stroke();
      }
      break;
  }
  ctx.restore();
}
