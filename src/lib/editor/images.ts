import { rng } from "../adapters/mock/store";

/** Procedural "photos" so samples and templates work offline. `sample:N` URIs resolve here. */
const SAMPLE_PALETTES: [string, string, string, string][] = [
  ["#1b2a5e", "#ff7a59", "#ffd58a", "#14213d"],
  ["#5ec2d8", "#e8f6ff", "#ffd966", "#2f6b6f"],
  ["#2d1b4e", "#ff4f8b", "#ffc2a1", "#1a1033"],
  ["#74a9ff", "#c7e3ff", "#fff1c1", "#3a7d44"],
  ["#f6a65a", "#fbd9a6", "#fff6e0", "#8c4a2f"],
  ["#bcd8e9", "#f3e3d3", "#e8b89b", "#5b6f8a"],
];

const sampleCache = new Map<number, string>();

const mixHex = (a: string, b: string, t: number): string => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v * t + pb[i] * (1 - t))).join(",")})`;
};

export function makeSample(n: number): string {
  const idx = ((n % SAMPLE_PALETTES.length) + SAMPLE_PALETTES.length) % SAMPLE_PALETTES.length;
  const hit = sampleCache.get(idx);
  if (hit) return hit;
  const [top, mid, sun, ground] = SAMPLE_PALETTES[idx];
  const W = 1200;
  const H = 900;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d");
  if (!g) return "";
  const r = rng(idx + 11);
  const sky = g.createLinearGradient(0, 0, 0, H * 0.7);
  sky.addColorStop(0, top);
  sky.addColorStop(1, mid);
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  const sx = W * (0.25 + r() * 0.5);
  const sy = H * (0.35 + r() * 0.15);
  const glow = g.createRadialGradient(sx, sy, 10, sx, sy, 320);
  glow.addColorStop(0, sun);
  glow.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, W, H);
  g.fillStyle = sun;
  g.beginPath();
  g.arc(sx, sy, 56, 0, Math.PI * 2);
  g.fill();
  for (let layer = 0; layer < 4; layer++) {
    const base = H * (0.55 + layer * 0.1);
    g.fillStyle = mixHex(ground, mid, (40 + layer * 20) / 100);
    g.beginPath();
    g.moveTo(0, H);
    for (let x = 0; x <= W; x += 20) g.lineTo(x, base + Math.sin(x / (140 - layer * 20) + layer * 2 + idx) * (40 - layer * 6) + Math.sin(x / 47 + layer) * 8);
    g.lineTo(W, H);
    g.fill();
  }
  if (idx === 5) {
    // A stylised portrait with skin tones, handy for retouch demos.
    g.fillStyle = "#3b2a2a";
    g.beginPath();
    g.ellipse(W / 2, H * 0.4, 190, 230, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#e0a98a";
    g.beginPath();
    g.ellipse(W / 2, H * 0.45, 150, 190, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#fff";
    g.fillRect(W / 2 - 62, H * 0.5 + 56, 124, 18);
    g.fillStyle = "#3b2a2a";
    g.beginPath();
    g.arc(W / 2 - 62, H * 0.4, 14, 0, Math.PI * 2);
    g.arc(W / 2 + 62, H * 0.4, 14, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#4a6fa5";
    g.beginPath();
    g.ellipse(W / 2, H + 40, 340, 250, 0, 0, Math.PI * 2);
    g.fill();
  }
  const noise = g.getImageData(0, 0, W, H);
  for (let i = 0; i < noise.data.length; i += 4) {
    const v = (r() - 0.5) * 14;
    noise.data[i] += v;
    noise.data[i + 1] += v;
    noise.data[i + 2] += v;
  }
  g.putImageData(noise, 0, 0);
  const url = c.toDataURL("image/jpeg", 0.88);
  sampleCache.set(idx, url);
  return url;
}

const imgCache = new Map<string, Promise<HTMLImageElement>>();

export function resolveSrc(src: string): string {
  return src.startsWith("sample:") ? makeSample(Number(src.slice(7)) || 0) : src;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  const hit = imgCache.get(src);
  if (hit) return hit;
  const p = new Promise<HTMLImageElement>((resolve, reject) => {
    const im = new Image();
    if (!src.startsWith("data:") && !src.startsWith("blob:")) im.crossOrigin = "anonymous";
    im.onload = () => resolve(im);
    im.onerror = () => {
      imgCache.delete(src);
      reject(new Error("Could not load image"));
    };
    im.src = resolveSrc(src);
  });
  imgCache.set(src, p);
  return p;
}

/** Synchronous accessor for the renderer: returns the image only once loaded. */
const ready = new Map<string, HTMLImageElement>();
export function getLoaded(src: string): HTMLImageElement | undefined {
  return ready.get(src);
}
export function ensureLoaded(src: string, onLoad: () => void): void {
  if (ready.has(src)) return;
  loadImage(src).then((im) => {
    ready.set(src, im);
    onLoad();
  }).catch(() => undefined);
}
export const registerLoaded = (src: string, im: HTMLImageElement): void => {
  ready.set(src, im);
};

export function fileToDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = () => reject(fr.error);
    fr.readAsDataURL(file);
  });
}

/** Read an image, downscale very large photos (keeps memory sane) and return a data URL. */
export async function importImageFile(file: File, maxDim = 4096): Promise<{ src: string; w: number; h: number }> {
  const raw = await fileToDataUrl(file);
  const im = await loadImage(raw);
  const s = Math.min(1, maxDim / Math.max(im.naturalWidth, im.naturalHeight));
  if (s === 1) return { src: raw, w: im.naturalWidth, h: im.naturalHeight };
  const c = document.createElement("canvas");
  c.width = Math.round(im.naturalWidth * s);
  c.height = Math.round(im.naturalHeight * s);
  c.getContext("2d")?.drawImage(im, 0, 0, c.width, c.height);
  return { src: c.toDataURL("image/jpeg", 0.92), w: c.width, h: c.height };
}

export const ACCEPTED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
export const MAX_IMAGE_BYTES = 25 * 1024 * 1024;
export function validateImageFile(file: File): string | null {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) return "Unsupported file type. Use PNG, JPG, WebP or GIF.";
  if (file.size > MAX_IMAGE_BYTES) return "That image is larger than 25 MB.";
  return null;
}
