import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowUpRight, Copy, Download, Save, Share2, Shuffle, Sparkles, Trash2, Upload, X } from "lucide-react";
import "./create.css";

export const CreateIcon = Sparkles;
const OPEN_EVENT = "lr-create-ai";
export function openCreateWithAi() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

const KEYS = ["subject", "action", "details", "setting", "time", "weather", "style", "materials", "light", "frame", "lens", "depth", "composition", "palette", "colours", "mood", "text", "lettering", "place", "ratio", "quality", "avoid"] as const;
type Key = (typeof KEYS)[number];
type Form = Record<Key, string>;
type Field = { k: Key; label: string; say: string; weight: number; options?: string[]; multi?: number; ph?: string; max?: number; area?: boolean };

const AVOID_DEFAULT = "blurry, watermark";
const EMPTY = { ...Object.fromEntries(KEYS.map((k) => [k, ""])), avoid: AVOID_DEFAULT } as Form;

const PALETTES: Record<string, [string, string]> = {
  "Royal purple and pink": ["#5b3df5", "#ff4f8b"], "Teal and orange": ["#0f8b8d", "#ff8c42"], "Black and gold": ["#17130b", "#d4a53a"],
  "Pastel dream": ["#b8c0ff", "#ffc8dd"], "Earth tones": ["#7f5539", "#a3b18a"], "Electric neon": ["#00f5d4", "#f72585"],
  "Monochrome": ["#222222", "#bbbbbb"], "Tropical": ["#06d6a0", "#ffd166"],
};
const LOOK: Record<string, [string, string]> = {
  "Golden hour": ["#ffb347", "#ff4f8b"], "Soft studio": ["#c9d6ff", "#8f7bff"], "Neon": ["#00f5d4", "#f72585"],
  "Moody low-key": ["#1b1440", "#5b2a86"], "Bright daylight": ["#6ec6ff", "#ffe66d"], "Candlelight": ["#ff9e2c", "#5a1e0c"],
  "Overcast": ["#9aa7b8", "#4b5870"], "Dramatic spotlight": ["#fff1c1", "#14102b"], "Backlit rim": ["#ffd6a5", "#2b1d63"], "Moonlight": ["#8ecae6", "#0b132b"],
};

const SECTIONS: { title: string; fields: Field[] }[] = [
  { title: "1 · Subject", fields: [
    { k: "subject", label: "What is in the picture? (required)", say: "Subject", weight: 20, area: true, max: 500, ph: "A red vintage bicycle with a basket of flowers" },
    { k: "action", label: "What is happening? (action, pose, expression)", say: "Action and pose", weight: 6, ph: "leaning against a door, petals falling" },
    { k: "details", label: "Important details (clothing, features, count, objects)", say: "Important details", weight: 8, area: true, max: 500, ph: "brass bell, worn leather seat, one sleeping cat" },
  ] },
  { title: "2 · Scene", fields: [
    { k: "setting", label: "Place and background", say: "Setting and background", weight: 10, ph: "A quiet street in Nairobi" },
    { k: "time", label: "Time", say: "Time of day", weight: 4, options: ["Sunrise", "Midday", "Sunset", "Blue hour", "Night"] },
    { k: "weather", label: "Weather and air", say: "Weather and atmosphere", weight: 3, options: ["Clear", "Light rain", "Mist", "Storm", "Snow", "Dust in sunbeams"] },
  ] },
  { title: "3 · Style", fields: [
    { k: "style", label: "Art style (blend up to 2)", say: "Art style", weight: 12, multi: 2, options: ["Photorealistic", "Cinematic", "Editorial", "Illustration", "Watercolour", "Oil painting", "3D render", "Anime", "Comic book", "Vintage film", "Minimal flat", "Pixel art", "Afrofuturism", "Surreal", "Line art", "Claymation"] },
    { k: "materials", label: "Textures and materials", say: "Textures and materials", weight: 4, multi: 3, options: ["Glossy", "Matte", "Velvet", "Glass", "Brushed metal", "Weathered wood", "Fine fabric", "Film grain"] },
  ] },
  { title: "4 · Light and camera", fields: [
    { k: "light", label: "Lighting", say: "Lighting", weight: 12, options: Object.keys(LOOK) },
    { k: "frame", label: "Framing and angle", say: "Camera framing", weight: 8, options: ["Extreme close-up", "Close-up", "Portrait", "Full body", "Wide landscape", "Top-down", "Eye level", "Low angle", "Over the shoulder", "Aerial"] },
    { k: "lens", label: "Lens", say: "Lens", weight: 3, options: ["24mm wide", "35mm", "50mm", "85mm portrait", "Macro", "Fisheye"] },
    { k: "depth", label: "Focus", say: "Depth of field", weight: 3, options: ["Soft blurred background", "Everything sharp", "Tilt-shift", "Motion blur"] },
    { k: "composition", label: "Composition", say: "Composition", weight: 4, options: ["Centred", "Rule of thirds", "Symmetrical", "Leading lines", "Negative space for text", "Layered depth"] },
  ] },
  { title: "5 · Colour and mood", fields: [
    { k: "palette", label: "Palette", say: "Colour palette", weight: 6, options: Object.keys(PALETTES) },
    { k: "colours", label: "Your own colours", say: "Accent colours", weight: 3, ph: "cream and burnt orange" },
    { k: "mood", label: "Mood (up to 3)", say: "Mood", weight: 8, multi: 3, options: ["Calm", "Joyful", "Nostalgic", "Dreamy", "Bold", "Mysterious", "Romantic", "Hopeful", "Luxurious", "Energetic"] },
  ] },
  { title: "6 · Words in the image", fields: [
    { k: "text", label: "Exact text to show", say: "Text", weight: 0, max: 120, ph: "OPEN DAILY" },
    { k: "lettering", label: "Lettering", say: "Lettering style", weight: 0, options: ["Bold sans", "Elegant serif", "Handwritten", "Neon sign", "Retro", "Gold foil"] },
    { k: "place", label: "Placement", say: "Text placement", weight: 0, options: ["Top", "Centre", "Bottom", "On a sign in the scene"] },
  ] },
  { title: "7 · Output", fields: [
    { k: "ratio", label: "Aspect ratio", say: "Aspect ratio", weight: 6, options: ["Square 1:1", "Portrait 4:5", "Story 9:16", "Landscape 16:9", "Wide 3:2", "Poster 2:3", "Banner 3:1"] },
    { k: "quality", label: "Finish", say: "Finish", weight: 3, multi: 3, options: ["Highly detailed", "Sharp focus", "Realistic skin texture", "Accurate hands", "Clean edges", "Print quality"] },
    { k: "avoid", label: "Avoid", say: "Avoid", weight: 0, max: 400 },
  ] },
];
const FIELDS = SECTIONS.flatMap((s) => s.fields);
const AVOIDS = ["blurry", "watermark", "distorted hands", "extra limbs", "unreadable text", "cluttered background", "oversaturated colours", "cropped subject", "logos"];

const PRESETS: Record<string, Partial<Form>> = {
  Portrait: { style: "Photorealistic", light: "Soft studio", frame: "Portrait", lens: "85mm portrait", depth: "Soft blurred background", ratio: "Portrait 4:5", quality: "Realistic skin texture, Accurate hands" },
  Product: { style: "Photorealistic, Editorial", light: "Soft studio", frame: "Eye level", composition: "Centred", depth: "Everything sharp", ratio: "Square 1:1", quality: "Sharp focus, Clean edges" },
  Poster: { style: "Cinematic", light: "Dramatic spotlight", composition: "Negative space for text", ratio: "Poster 2:3", lettering: "Bold sans", place: "Top" },
  Logo: { style: "Minimal flat", composition: "Centred", ratio: "Square 1:1", quality: "Clean edges", setting: "Plain solid background" },
  Landscape: { style: "Photorealistic", light: "Golden hour", frame: "Wide landscape", lens: "24mm wide", composition: "Layered depth", ratio: "Landscape 16:9" },
  Food: { style: "Editorial", light: "Bright daylight", frame: "Top-down", lens: "Macro", ratio: "Square 1:1" },
  Character: { style: "3D render", light: "Backlit rim", frame: "Full body", ratio: "Portrait 4:5" },
  "Social post": { style: "Illustration", composition: "Negative space for text", ratio: "Story 9:16", mood: "Bold, Energetic" },
};
const IDEAS: Partial<Form>[] = [
  { subject: "A red vintage bicycle with a basket of flowers", action: "leaning against a blue door", setting: "A quiet coastal street", style: "Cinematic", light: "Golden hour", mood: "Nostalgic", ratio: "Portrait 4:5" },
  { subject: "A giraffe wearing headphones", action: "dancing with its eyes closed", setting: "A Nairobi rooftop at night", style: "3D render", light: "Neon", mood: "Joyful", frame: "Low angle", ratio: "Square 1:1" },
  { subject: "A tiny wooden house floating on a cloud", details: "one glowing window, a rope ladder", setting: "A starry evening sky", style: "Watercolour", light: "Moonlight", mood: "Dreamy", ratio: "Landscape 16:9" },
  { subject: "An astronaut planting a glowing tree", setting: "A silver desert on a distant moon", style: "Oil painting", light: "Dramatic spotlight", mood: "Hopeful", frame: "Full body", ratio: "Story 9:16" },
  { subject: "A queen in a woven golden headdress", action: "looking calmly into the camera", style: "Afrofuturism", palette: "Black and gold", light: "Backlit rim", mood: "Luxurious, Bold", frame: "Close-up", ratio: "Portrait 4:5" },
  { subject: "A steaming cup of chai with cinnamon sticks", setting: "A rustic wooden table by a rainy window", style: "Editorial", light: "Candlelight", lens: "Macro", mood: "Calm", ratio: "Square 1:1" },
];
const SHUFFLE: Key[] = ["style", "light", "frame", "palette", "mood", "composition"];

const DRAFT = "lumora.prompt-draft";
const SAVED = "lumora.prompts";
type Saved = { id: number; form: Form };
const clean = (v: unknown): Form => {
  const f = { ...EMPTY };
  if (v && typeof v === "object") for (const k of KEYS) { const x = (v as Record<string, unknown>)[k]; if (typeof x === "string") f[k] = x; }
  return f;
};
function read(key: string): unknown {
  try { return JSON.parse(localStorage.getItem(key) ?? "null"); } catch { return null; }
}
function write(key: string, v: unknown) {
  try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage unavailable */ }
}
const loadSaved = (): Saved[] => {
  const v = read(SAVED);
  return Array.isArray(v) ? (v as Saved[]).map((x) => ({ id: Number(x?.id) || 0, form: clean(x?.form) })) : [];
};
const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
const parts = (v: string) => v.split(", ").filter(Boolean);

export function buildPrompt(f: Form, list = true, variations = 1, polish = false): string {
  const bits: string[] = [];
  for (const d of FIELDS) {
    const v = f[d.k].trim();
    if (!v || d.k === "subject" || d.k === "lettering" || d.k === "place") continue;
    if (d.k === "text") {
      bits.push(`Show this text exactly as written: "${v}"` + (f.lettering ? `, in ${f.lettering.toLowerCase()} lettering` : "") + (f.place ? `, placed: ${f.place.toLowerCase()}` : ""));
    } else bits.push(`${d.say}: ${v}`);
  }
  const lead = `Create an image of ${f.subject.trim()}`;
  let out = [lead, ...bits].map((x) => x.replace(/[.\s]+$/, "") + ".").join(list ? "\n" : " ");
  if (variations > 1) out += `\nMake ${variations} clearly different variations if you can.`;
  if (polish) out = `You are an expert image prompt writer. First improve the brief below, keeping every requirement, then generate the image from your improved version.\n\n${out}`;
  return out;
}

const INPUT = "cwa-input";
const GO = "cwa-btn cwa-go";
const BTN = "cwa-btn";
const STEPS = ["Design your masterpiece", "Send it to Gemini", "Bring it back to edit"];
const MAX_PROMPT = 4000;
const MAX_BYTES = 25 * 1024 * 1024;
const MAX_FILES = 5;
const TYPES = ["image/png", "image/jpeg", "image/webp"];

function Stage({ form, score }: { form: Form; score: number }) {
  const [a, b] = PALETTES[form.palette] ?? LOOK[form.light] ?? ["#5b3df5", "#ff4f8b"];
  const ratio = form.ratio.split(" ").pop()?.replace(":", " / ");
  const vars = { "--a": a, "--b": b, aspectRatio: form.ratio ? ratio : "4 / 5" } as CSSProperties;
  return (
    <div className="cwa-stage">
      <div className="cwa-stars" aria-hidden />
      <div className="cwa-float">
        <div className="cwa-frame" data-style={parts(form.style)[0]} style={vars}>
          <div className="cwa-art" aria-hidden><i /><i /><i /></div>
          <p className="cwa-words font-display">{form.subject.trim() || "Imagine anything"}</p>
          {form.text.trim() && <p className="cwa-sign">{form.text}</p>}
        </div>
      </div>
      <p className="cwa-tags">{[form.style, form.light, form.frame, form.mood].filter(Boolean).join(" · ") || "Your choices paint this canvas"}</p>
      <div className="cwa-meter" role="meter" aria-label="Prompt power" aria-valuenow={score} aria-valuemin={0} aria-valuemax={100}>
        <span style={{ width: `${score}%` }} />
      </div>
      <p className="cwa-note">Prompt power {score}% · mood preview, not the generated image</p>
    </div>
  );
}

export function CreateWithAI({ onBlank }: { onBlank: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Form>(() => clean(read(DRAFT)));
  const [custom, setCustom] = useState<string | null>(null);
  const [list, setList] = useState(true);
  const [variations, setVariations] = useState(1);
  const [polish, setPolish] = useState(false);
  const [saved, setSaved] = useState<Saved[]>(loadSaved);
  const [note, setNote] = useState("");
  const [picked, setPicked] = useState<File[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const show = () => {
      const d = dialog.current;
      if (d && !d.open) d.showModal();
      setStep(0);
    };
    window.addEventListener(OPEN_EVENT, show);
    return () => window.removeEventListener(OPEN_EVENT, show);
  }, []);
  useEffect(() => write(DRAFT, form), [form]);

  const auto = useMemo(() => buildPrompt(form, list, variations, polish), [form, list, variations, polish]);
  const prompt = custom ?? auto;
  const total = FIELDS.reduce((n, d) => n + d.weight, 0);
  const score = Math.round((100 * FIELDS.reduce((n, d) => n + (form[d.k].trim() ? d.weight : 0), 0)) / total);
  const next = FIELDS.filter((d) => d.weight && !form[d.k].trim()).sort((x, y) => y.weight - x.weight).slice(0, 3);
  const ready = (custom !== null ? custom.trim().length >= 8 : form.subject.trim().length >= 8) && prompt.length <= MAX_PROMPT;

  const apply = (v: Partial<Form>) => { setForm((f) => ({ ...f, ...v })); setCustom(null); setNote(""); };
  const toggle = (d: Field, o: string) => {
    const cur = parts(form[d.k]);
    const v = cur.includes(o) ? cur.filter((x) => x !== o) : [...cur, o].slice(-(d.multi ?? 1));
    apply({ [d.k]: v.join(", ") });
  };
  const toggleAvoid = (o: string) => {
    const cur = form.avoid.split(",").map((x) => x.trim()).filter(Boolean);
    apply({ avoid: (cur.includes(o) ? cur.filter((x) => x !== o) : [...cur, o]).join(", ") });
  };
  const shuffle = () => apply(Object.fromEntries(SHUFFLE.map((k) => [k, pick(FIELDS.find((d) => d.k === k)?.options ?? [""])])));

  async function copy() {
    try { await navigator.clipboard.writeText(prompt); setNote("Prompt copied."); }
    catch { setNote("Copy blocked. Select the prompt and copy it."); }
  }
  function save() {
    const out = [{ id: Date.now(), form }, ...saved].slice(0, 20);
    setSaved(out); write(SAVED, out); setNote("Saved on this device.");
  }
  function remove(id: number) {
    const out = saved.filter((x) => x.id !== id);
    setSaved(out); write(SAVED, out);
  }
  function download() {
    const url = URL.createObjectURL(new Blob([prompt], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url; a.download = "lumorama-prompt.txt"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const share = () => { void navigator.share({ text: prompt }).catch(() => undefined); };

  function pickFiles(files: File[]) {
    setError("");
    const bad = files.find((f) => !TYPES.includes(f.type) || f.size > MAX_BYTES);
    if (bad) return setError(`"${bad.name}" isn't a PNG, JPG or WebP under 25 MB.`);
    if (files.length > MAX_FILES) return setError(`Pick up to ${MAX_FILES} images.`);
    setPicked(files);
  }
  async function bringBack() {
    if (!picked.length) return;
    if (!("caches" in window)) return setError("This browser can't hold the image here. Use Edit a photo instead.");
    setBusy(true);
    try {
      const c = await caches.open("lumorama-share");
      for (const k of await c.keys()) await c.delete(k);
      const t = Date.now();
      for (const [i, f] of picked.entries()) {
        await c.put(`/shared/${t}-${i}`, new Response(f, { headers: { "content-type": f.type, "x-time": String(t) } }));
      }
      window.location.assign("/app/editor/new");
    } catch {
      setError("Couldn't prepare the image. Try again.");
      setBusy(false);
    }
  }

  const control = (d: Field) => (
    <div className="mt-4" key={d.k}>
      {d.options ? (
        <fieldset>
          <legend className="text-sm font-semibold">{d.label}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {d.options.map((o) => (
              <button key={o} type="button" className="cwa-chip" aria-pressed={parts(form[d.k]).includes(o)} onClick={() => toggle(d, o)}>
                {d.k === "palette" && <b className="cwa-dot" style={{ background: `linear-gradient(135deg,${PALETTES[o].join(",")})` }} />}{o}
              </button>
            ))}
          </div>
        </fieldset>
      ) : (
        <label className="block text-sm font-semibold">{d.label}
          {d.area
            ? <textarea rows={2} className={INPUT} maxLength={d.max ?? 300} placeholder={d.ph} value={form[d.k]} onChange={(e) => apply({ [d.k]: e.target.value })} />
            : <input className={INPUT} maxLength={d.max ?? 300} placeholder={d.ph} value={form[d.k]} onChange={(e) => apply({ [d.k]: e.target.value })} />}
        </label>
      )}
      {d.k === "avoid" && (
        <div className="mt-2 flex flex-wrap gap-2">
          {AVOIDS.map((o) => <button key={o} type="button" className="cwa-chip" aria-pressed={form.avoid.split(",").map((x) => x.trim()).includes(o)} onClick={() => toggleAvoid(o)}>{o}</button>)}
        </div>
      )}
    </div>
  );

  return (
    <dialog ref={dialog} aria-labelledby="cwa-title" className="cwa bg-surface">
      <div className="cwa-scroll">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest opacity-70">Master prompt studio · step {step + 1} of 3</p>
            <h2 id="cwa-title" className="font-display">{STEPS[step]}</h2>
          </div>
          <button type="button" aria-label="Close" onClick={() => dialog.current?.close()} className="rounded-full border-2 border-line p-2"><X size={18} /></button>
        </div>
        <div className="cwa-body">
          <Stage form={form} score={score} />
          <div className="cwa-panel" key={step}>
            {step === 0 && (
              <div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={GO} onClick={() => apply({ ...EMPTY, ...pick(IDEAS) })}><Sparkles size={16} /> Surprise me</button>
                  <button type="button" className={BTN} onClick={shuffle}><Shuffle size={16} /> Shuffle the look</button>
                  <button type="button" className={BTN} onClick={() => apply(EMPTY)}>Clear</button>
                </div>
                <p className="mt-4 text-sm font-semibold">Start from a preset</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {Object.entries(PRESETS).map(([n, v]) => <button key={n} type="button" className="cwa-chip" onClick={() => apply(v)}>{n}</button>)}
                </div>
                {SECTIONS.map((s, i) => (
                  <details key={s.title} className="cwa-sec" open={i === 0}>
                    <summary className="font-display">{s.title}<span>{s.fields.filter((d) => d.k !== "avoid" && form[d.k]).length || ""}</span></summary>
                    {s.fields.map(control)}
                  </details>
                ))}

                <div className="mt-5">
                  {next.length > 0 && <p className="text-xs font-semibold">Make it stronger, add: {next.map((d) => d.say.toLowerCase()).join(", ")}.</p>}
                  <label className="mt-3 block text-sm font-semibold">Your master prompt (you can edit it)
                    <textarea rows={8} className={INPUT} value={prompt} onChange={(e) => setCustom(e.target.value)} />
                  </label>
                  <p className="mt-1 text-xs opacity-70">{prompt.length}/{MAX_PROMPT} characters{custom !== null && " · edited by you; changing an option rebuilds it"}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button type="button" className="cwa-chip" aria-pressed={list} onClick={() => { setList(!list); setCustom(null); }}>List format</button>
                    <button type="button" className="cwa-chip" aria-pressed={variations === 4} onClick={() => { setVariations(variations === 4 ? 1 : 4); setCustom(null); }}>4 variations</button>
                    <button type="button" className="cwa-chip" aria-pressed={polish} onClick={() => { setPolish(!polish); setCustom(null); }}>Gemini polishes it first</button>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" className={BTN} onClick={() => void copy()}><Copy size={16} /> Copy</button>
                    <button type="button" className={BTN} onClick={save} disabled={!form.subject.trim()}><Save size={16} /> Save</button>
                    <button type="button" className={BTN} onClick={download}><Download size={16} /> Download</button>
                    {typeof navigator.share === "function" && <button type="button" className={BTN} onClick={share}><Share2 size={16} /> Share</button>}
                  </div>
                  {note && <p role="status" className="mt-2 text-xs">{note}</p>}
                </div>

                {saved.length > 0 && (
                  <details className="cwa-sec">
                    <summary className="font-display">Saved prompts<span>{saved.length}</span></summary>
                    <ul>{saved.map((x) => (
                      <li key={x.id} className="mt-2 flex items-center gap-2">
                        <button type="button" className="cwa-chip min-w-0 flex-1 truncate text-left" onClick={() => apply(x.form)}>{x.form.subject}</button>
                        <button type="button" aria-label="Delete saved prompt" className="p-2" onClick={() => remove(x.id)}><Trash2 size={16} /></button>
                      </li>
                    ))}</ul>
                  </details>
                )}

                <div className="mt-6 flex flex-wrap justify-between gap-3">
                  <button type="button" className={BTN} onClick={() => { dialog.current?.close(); onBlank(); }}>Start blank instead</button>
                  <button type="button" className={GO} disabled={!ready} onClick={() => { setNote(""); setStep(1); }}>Next</button>
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4 text-sm">
                <p>Tap <b>Open Gemini</b>. Your prompt is copied, so paste it into Gemini and send it. Whether Gemini can make images depends on your Google account.</p>
                <textarea readOnly rows={8} aria-label="Your prompt" className={INPUT} value={prompt} onFocus={(e) => e.target.select()} />
                {note && <p role="status" className="text-xs">{note}</p>}
                <div className="flex flex-wrap gap-3">
                  <button type="button" className={BTN} onClick={() => void copy()}><Copy size={16} /> Copy prompt</button>
                  <a href="https://gemini.google.com/app" target="_blank" rel="noopener noreferrer" className={GO} onClick={() => { void copy(); setStep(2); }}>Open Gemini <ArrowUpRight size={16} /></a>
                </div>
                <div className="flex flex-wrap justify-between gap-3">
                  <button type="button" className={BTN} onClick={() => setStep(0)}>Back</button>
                  <button type="button" className={BTN} onClick={() => setStep(2)}>I already have my image</button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4 text-sm">
                <p>In Gemini, download your image, then pick it here. Up to {MAX_FILES} images (PNG, JPG or WebP, 25 MB each).</p>
                <input ref={fileInput} type="file" accept={TYPES.join(",")} multiple className="hidden" onChange={(e) => pickFiles(Array.from(e.target.files ?? []))} />
                <button type="button" className={BTN} onClick={() => fileInput.current?.click()}><Upload size={16} /> Choose images</button>
                {picked.length > 0 && <ul className="text-xs">{picked.map((f) => <li key={f.name + f.size}>{f.name}</li>)}</ul>}
                {error && <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-red-600">{error}</p>}
                <div className="flex flex-wrap justify-between gap-3">
                  <button type="button" className={BTN} onClick={() => setStep(1)}>Back to Gemini</button>
                  <button type="button" className={GO} disabled={!picked.length || busy} onClick={() => void bringBack()}>{busy ? "Opening…" : "Open in editor"}</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
