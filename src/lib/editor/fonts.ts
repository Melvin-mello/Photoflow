import { FONTS_CSS_URL } from "./stickers";

let pending: Promise<void> | null = null;

/** Injects the Google Fonts stylesheet for the editor's 30+ typefaces once. */
export function ensureEditorFonts(): Promise<void> {
  if (typeof document === "undefined") return Promise.resolve();
  if (pending) return pending;
  pending = new Promise<void>((resolve) => {
    const l = document.createElement("link");
    l.id = "editor-fonts";
    l.rel = "stylesheet";
    l.href = FONTS_CSS_URL;
    l.onload = () => resolve();
    l.onerror = () => resolve();
    document.head.appendChild(l);
  });
  return pending;
}
