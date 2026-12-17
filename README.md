# Lumora — photo editor, collage maker & social design studio

A complete front end for a Instasize-class web product: marketing site, auth + onboarding, an
authenticated app (dashboard, projects, assets, brand kit, schedule, analytics, team, settings), a small
admin area and a full canvas **editor** (photo + collage + video mode). Everything talks to a
**service/adapter layer** with in-browser mocks, so you can plug in your own database, auth, storage
and payments by editing one folder.

> "Lumora" is a placeholder brand. See [Renaming the brand](#renaming-the-brand).

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build → dist/index.html (single file)
npx vitest run     # unit tests + a render-every-route smoke test
```

Demo login: click **Continue with demo account** on `/#/login` (admin user, so `/#/admin` works too).
Any email/password also works for seeded users; accounts you create are stored in localStorage.

## Stack (and where it differs from the original brief)

The workspace is a fixed **React 19 + Vite + Tailwind v4** template that builds to one `dist/index.html`,
so Next.js specifics were replaced as follows:

| Brief | What is here |
|---|---|
| Next.js App Router | `react-router-dom` with `HashRouter` (works from any static host). Every page is lazy-loaded. |
| Metadata API / JSON-LD / OG | `useSeo()` hook sets title, description, canonical, OG/Twitter and JSON-LD (Organization, FAQ, Product, Article, HowTo) on the client. `public/robots.txt` + `sitemap.xml` included. **Not** server-rendered and OG images are placeholders — add SSR/prerender for crawlers that don't run JS. |
| next-themes | `ThemeProvider`: light, dark, **high-contrast**, system. |
| next-intl | Small typed i18n (`src/i18n`) with EN / ES / FR for nav, hero, footer and cookie strings. |
| MDX blog | Typed content blocks (`BlogBlock[]`) rendered by the blog pages; 8 original posts. |
| shadcn/ui + Radix | Hand-written accessible primitives in `src/components/ui` (Modal with focus trap, Menu, Tabs, Accordion, Switch, Slider…). |
| Konva / Fabric | **Custom Canvas 2D engine** (`src/lib/editor`). One `renderDoc()` draws both preview and export (pixel-identical), runs the CPU filter pipeline, masks and blend modes, and adds no dependency weight. |
| WebGL filters | CPU pixel pipeline (`filters.ts`), cached per layer, pure and unit-tested. |
| ONNX background removal | Adapter with a border-flood-fill heuristic (plain backdrops). Swap in a model inside `AIAdapter.removeBackground`. |
| FFmpeg.wasm | Video mode records **WebM** with `MediaRecorder`; `exportVideo()` is the single place to swap in ffmpeg.wasm for MP4. |
| Zustand + undo/redo | `src/store/editor.ts` + `src/lib/editor/history.ts` (100 steps, slider-drag coalescing). |
| react-hook-form + zod | All forms. |
| ESLint | Not configured here (the template's scripts are fixed). Code is strict TypeScript with no `any` and passes `tsc` with `noUnusedLocals`. |

## Folder structure

```
src/
  config/        brand.ts  ← rename the product here; media.ts (placeholder image CDN)
  styles/        tokens.ts (documented design tokens); index.css holds the CSS-variable themes
  i18n/          typed dictionaries (en, es, fr)
  context/       AuthContext (+ RequireAuth guard)
  lib/
    adapters/    ← THE ONLY FOLDER YOU SWAP
      types.ts   interfaces for all 14 adapters
      index.ts   the container (`adapters`)
      mock/      localStorage / IndexedDB implementations + seed data (150+ templates, blog, users…)
    editor/      document model, render engine, filters, text, shapes, collage layouts, presets, zip, history
  store/         editor store (zustand)
  components/
    ui/          design-system primitives          marketing/   page blocks
    editor/      canvas, panels, dialogs, commands  shell/       cookie banner, feedback, error boundary
  content/       marketing copy: features, help articles (24), FAQ, changelog (12), jobs, roadmap, legal
  layouts/       Marketing, App
  pages/         marketing/, auth/, app/, admin/, Errors.tsx
docs/BACKEND_INTEGRATION.md   method-by-method guide + suggested schemas (plain TS types)
public/          manifest, service worker, robots, sitemap
```

## Renaming the brand

1. Change `BRAND` in `src/config/brand.ts` (name, domain, emails, storage prefix).
2. Update the `<title>`/meta in `index.html`, the `lumora.theme` key in its inline script, and `public/manifest.webmanifest`.
3. Optionally replace `LogoMark` in `src/components/Logo.tsx` and `public/icon.svg`.
4. (Optional) The words "Lumora" also appear in marketing copy under `src/content` and `src/pages`; search & replace.

## What's in the editor

Import (drag-drop, picker, **paste**, URL, **camera**, samples) · zoom/pan, rulers, grid, **smart alignment guides + snapping**, rotate/flip/crop ratios/**straighten** ·
20 size presets, **safe-zone overlays**, **Magic Resize** → ZIP · 15 adjustments + 3-point curves + **HSL mixer** · **48 filters** with intensity and hold-to-compare ·
retouch (skin smooth, blemish, teeth, eyes, red-eye; face-slim via adapter) · background remove/replace/blur/gradient/image · borders & frames (8 kinds) ·
**110+ procedural collage layouts**, gutters, radius, drag-to-swap · 32 fonts, curved text, outline, shadow, gradient, pill, presets ·
58 original SVG stickers, shapes, emoji, light-leak/texture overlays · brush / highlighter / eraser · layers (reorder, group, lock, hide, opacity, 16 blend modes, rename, duplicate),
**shape masks + clip-to-below** · 100-step undo/redo + history panel + **version restore points** · auto-save every 3 s ·
export PNG/JPG/WebP, quality, 1×/2×/4×, transparency, **clipboard**, **Web Share**, **batch ZIP** · **video mode** ·
**command palette** (⌘/Ctrl + K), **customisable shortcuts**, power mode · AI panel (auto-enhance, filter suggestion, captions, smart crops, palette, brand kit auto-apply, upscale/denoise, **accessibility checker**) ·
**presence cursors** (BroadcastChannel), comments, share link, batch photo editing.

## Known limitations (be aware before launch)

- Verified with `tsc`, unit tests and a jsdom render-every-route test — **not** with real browsers or Lighthouse. Canvas output, touch gestures and the mobile bottom-sheet deserve a manual pass.
- Curves are three tone sliders (not a draggable spline); layer masks are shape/gradient masks (no painted masks); rulers are visual only (no draggable guides).
- Preview/export filters run on the CPU: very large photos at 4× export can take a few seconds.
- The single-file build inlines all chunks (~1.5 MB). Remove `vite-plugin-singlefile` from `vite.config.ts` to get real route-level code splitting.
- Mock data lives in `localStorage` (≈5 MB) and IndexedDB (asset blobs); clear site data to reset the demo.
- Legal pages and testimonials are **sample text** — have counsel review before launch.
