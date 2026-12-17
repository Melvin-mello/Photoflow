import { Brush, Crop, Film, Grid2x2, Image as ImageIcon, LayoutGrid, Palette, Scissors, Sparkles, SlidersHorizontal, Smile, Wand2, type LucideIcon } from "lucide-react";

export interface FeatureDef {
  slug: string; title: string; short: string; headline: string; body: string; icon: LucideIcon; hue: string;
  bullets: { title: string; text: string }[]; steps: string[]; faqs: { q: string; a: string }[];
}

export const FEATURES: FeatureDef[] = [
  {
    slug: "photo-editor", title: "Photo editor", short: "Pro-grade adjustments, curves and a fast canvas.", icon: SlidersHorizontal, hue: "from-violet-500 to-fuchsia-500",
    headline: "Edit with precision. Finish in seconds.",
    body: "Seventeen adjustment controls, curves, an HSL mixer and non-destructive layers — wrapped in an interface that stays out of your way.",
    bullets: [
      { title: "Light & color", text: "Exposure, highlights, shadows, warmth, tint, vibrance and more." },
      { title: "Curves & HSL", text: "Shape tone with a three-point curve and tune eight colour bands." },
      { title: "Detail tools", text: "Sharpness, clarity, grain, vignette and fade for finishing touches." },
      { title: "Compare instantly", text: "Hold the compare button to flip between original and edit." },
      { title: "Undo anything", text: "A 100-step history you can browse and jump through." },
      { title: "Auto-save", text: "Your work is saved every few seconds, even offline." },
    ],
    steps: ["Drop in a photo or pick a sample", "Tune light, colour and detail", "Export for any platform"],
    faqs: [{ q: "Are edits destructive?", a: "Never. Your original photo is kept and every adjustment can be changed or reset at any time." }, { q: "What formats can I import?", a: "PNG, JPG, WebP and GIF up to 25 MB, plus paste from clipboard, URL and camera." }],
  },
  {
    slug: "collage-maker", title: "Collage maker", short: "100+ layouts with adjustable gutters and corners.", icon: LayoutGrid, hue: "from-pink-500 to-orange-400",
    headline: "Turn many photos into one story.",
    body: "Pick from over a hundred procedural grid layouts, drag photos between cells, round the corners and tune the gutter until it feels just right.",
    bullets: [
      { title: "110+ layouts", text: "From two-photo splits to dense nine-cell mosaics." },
      { title: "Drag to swap", text: "Move images between cells with a single drag." },
      { title: "Gutters & corners", text: "Fine control over spacing, padding and radius." },
      { title: "Fill modes", text: "Cover or contain, with pan and zoom inside each cell." },
      { title: "Per-cell edits", text: "Filters and adjustments for each photo, or apply to all." },
      { title: "Backgrounds", text: "Colour, gradient, or a blurred copy of your hero shot." },
    ],
    steps: ["Choose a layout", "Add and arrange photos", "Style the gutters and export"],
    faqs: [{ q: "How many photos can I add?", a: "Up to nine per layout in the free plan and twelve in Pro." }],
  },
  {
    slug: "video-editor", title: "Video editor", short: "Trim, split, speed, text and music in the browser.", icon: Film, hue: "from-sky-500 to-indigo-500",
    headline: "Short-form video, no downloads.",
    body: "Trim and split clips, change speed, add text overlays and a music track, then export — all locally in your browser.",
    bullets: [
      { title: "Trim & split", text: "Drag handles on the timeline or split at the playhead." },
      { title: "Speed control", text: "0.25× slow motion up to 4× time-lapse." },
      { title: "Text overlays", text: "Timed titles with colour and size controls." },
      { title: "Your music", text: "Upload a track and balance its volume." },
      { title: "Crop for platform", text: "1:1, 9:16 and 16:9 in one tap." },
      { title: "Private by default", text: "Clips are processed on your device." },
    ],
    steps: ["Import clips", "Trim, caption and add music", "Export a share-ready file"],
    faqs: [{ q: "Which format is exported?", a: "The demo build records WebM in-browser. Connect the FFmpeg adapter to export H.264 MP4." }],
  },
  {
    slug: "resize", title: "Social resizer", short: "One design, every platform size — instantly.", icon: Crop, hue: "from-emerald-500 to-teal-400",
    headline: "Design once. Post everywhere.",
    body: "Magic Resize re-flows your layout to Instagram, TikTok, YouTube, Pinterest, LinkedIn and more — then exports them all as a ZIP.",
    bullets: [
      { title: "20 presets", text: "Every major platform and common print sizes." },
      { title: "Magic Resize", text: "Convert one design into many sizes at once." },
      { title: "Safe-zone overlays", text: "See where each app covers your content." },
      { title: "Smart reflow", text: "Text and shapes keep their proportions." },
      { title: "Custom sizes", text: "Any width and height up to 8000 px." },
      { title: "Batch ZIP export", text: "Download every size in one archive." },
    ],
    steps: ["Pick your platforms", "Review each reflowed size", "Download the ZIP"],
    faqs: [{ q: "Does resizing distort my photos?", a: "No. Photos are re-cropped with cover fit and you can adjust the focus point per size." }],
  },
  {
    slug: "filters", title: "Filters", short: "48 original looks with an intensity slider.", icon: Palette, hue: "from-amber-400 to-rose-500",
    headline: "Looks that feel like yours.",
    body: "Our filters are built from real colour science, grouped by mood, and always adjustable — scale any look from subtle to bold.",
    bullets: [
      { title: "48 original filters", text: "Warm, cool, film, mono, vivid and moody collections." },
      { title: "Intensity slider", text: "Dial any filter from 0 to 100%." },
      { title: "A/B compare", text: "Press and hold to see the original." },
      { title: "Smart suggestions", text: "The AI assistant recommends a filter for your photo." },
      { title: "Apply to all", text: "Use one look across a whole collage or batch." },
      { title: "Stack with edits", text: "Filters and manual adjustments combine." },
    ],
    steps: ["Open Filters", "Preview a category", "Fine-tune the intensity"],
    faqs: [{ q: "Can I create my own filter?", a: "Save any combination of adjustments as a style in your Brand Kit." }],
  },
  {
    slug: "retouch", title: "Retouch", short: "Skin, blemishes, teeth, eyes and red-eye.", icon: Smile, hue: "from-rose-400 to-pink-600",
    headline: "Natural-looking portrait polish.",
    body: "Gentle skin smoothing limited to skin tones, plus brushes for blemishes, teeth whitening, eye brightening and red-eye correction.",
    bullets: [
      { title: "Skin smooth", text: "Softens texture only where skin is detected." },
      { title: "Blemish brush", text: "Tap a spot to blend it away." },
      { title: "Teeth whitening", text: "Neutralises yellow tones without over-bleaching." },
      { title: "Eye brighten", text: "Adds sparkle with a soft, local lift." },
      { title: "Red-eye fix", text: "One brush stroke over the pupil." },
      { title: "Face slim (beta)", text: "Adapter-based, ready for your face model." },
    ],
    steps: ["Choose a retouch tool", "Brush over the area", "Tune strength and compare"],
    faqs: [{ q: "Is retouching reversible?", a: "Yes. Strokes are stored as editable data, so you can undo or clear them at any time." }],
  },
  {
    slug: "background-remover", title: "Background remover", short: "Cut out subjects and replace the backdrop.", icon: Scissors, hue: "from-cyan-500 to-blue-600",
    headline: "Cutouts without the scissors.",
    body: "Remove a background in one click, feather the edges, and swap in a colour, gradient, image or blur.",
    bullets: [
      { title: "One-click remove", text: "Runs on-device — your photo never leaves your browser." },
      { title: "Feather edges", text: "Soften the cutout so it blends naturally." },
      { title: "Replace background", text: "Solid colours, gradients, images or blur." },
      { title: "Transparent export", text: "Save a PNG or WebP with alpha." },
      { title: "Layer masks", text: "Refine with circle, heart, star and gradient masks." },
      { title: "Swap-in ready", text: "Plug in your own ONNX model through the adapter." },
    ],
    steps: ["Select a photo", "Click Remove background", "Choose a new backdrop"],
    faqs: [{ q: "Which photos work best?", a: "Subjects against a fairly uniform background give the cleanest result with the built-in model." }],
  },
  {
    slug: "ai-tools", title: "AI tools", short: "Auto-enhance, captions, palettes and upscaling.", icon: Sparkles, hue: "from-purple-500 to-blue-500",
    headline: "A creative assistant that gets out of the way.",
    body: "Auto-enhance, filter suggestions, caption and hashtag generation, best-crop suggestions, palette extraction, upscaling and denoise.",
    bullets: [
      { title: "Auto-enhance", text: "Analyses your histogram and applies balanced edits." },
      { title: "Caption writer", text: "Captions and hashtags tuned to platform and tone." },
      { title: "Smart crops", text: "Best crop per platform, centred on the subject." },
      { title: "Palette match", text: "Extract five colours and apply them in one click." },
      { title: "Upscale & denoise", text: "Rescue small or noisy photos." },
      { title: "Accessibility check", text: "Contrast, text size and alt-text suggestions." },
    ],
    steps: ["Open the AI panel", "Pick a tool", "Review, then apply or undo"],
    faqs: [{ q: "Is AI optional?", a: "Entirely. Every AI action is a suggestion you can accept, tweak or undo." }],
  },
];

export const EXTRA_FEATURES = [
  { title: "Templates", text: "160+ ready-made designs that reflow to any size.", icon: Grid2x2 },
  { title: "Brand kit", text: "Logos, colours and fonts applied in a click.", icon: Wand2 },
  { title: "Stickers & overlays", text: "Original shapes, light leaks and textures.", icon: ImageIcon },
  { title: "Drawing tools", text: "Brush, highlighter and eraser with soft edges.", icon: Brush },
];

export const featureBySlug = (slug: string): FeatureDef | undefined => FEATURES.find((f) => f.slug === slug);
