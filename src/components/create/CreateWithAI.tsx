import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowUpRight, Copy, Sparkles, Upload, X } from "lucide-react";

export const CreateIcon = Sparkles;
const OPEN_EVENT = "lr-create-ai";
export function openCreateWithAi() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

const STYLES = ["Photorealistic", "Cinematic", "Illustration", "Watercolour", "3D render", "Anime", "Vintage film", "Oil painting", "Minimal flat", "Pixel art"];
const LIGHTS = ["Golden hour", "Soft studio", "Neon", "Moody low-key", "Bright daylight", "Candlelight", "Overcast", "Dramatic spotlight"];
const FRAMES = ["Close-up", "Portrait", "Full body", "Wide landscape", "Top-down", "Eye level", "Low angle", "Over the shoulder"];
const RATIOS = ["Square 1:1", "Portrait 4:5", "Story 9:16", "Landscape 16:9", "Wide 3:2"];
const AVOID_DEFAULT = "blurry, distorted hands, extra limbs, watermark, unreadable text";
const MAX_PROMPT = 2000;
const MAX_BYTES = 25 * 1024 * 1024;
const MAX_FILES = 5;
const TYPES = ["image/png", "image/jpeg", "image/webp"];
const STEPS = ["Describe your image", "Send it to Gemini", "Bring it back to edit"];

type Form = {
  subject: string; setting: string; style: string; light: string; colours: string;
  mood: string; frame: string; ratio: string; details: string; text: string; avoid: string;
};
const EMPTY: Form = { subject: "", setting: "", style: "", light: "", colours: "", mood: "", frame: "", ratio: "", details: "", text: "", avoid: AVOID_DEFAULT };
const DETAILS: (keyof Form)[] = ["subject", "setting", "style", "light", "colours", "mood", "frame", "ratio", "details", "text"];

export function buildPrompt(f: Form): string {
  const lines = [`Create one image. Subject: ${f.subject.trim()}.`];
  const add = (label: string, v: string) => { if (v.trim()) lines.push(`${label}: ${v.trim()}.`); };
  add("Setting and background", f.setting);
  add("Art style", f.style);
  add("Lighting", f.light);
  add("Colour palette", f.colours);
  add("Mood and atmosphere", f.mood);
  add("Camera framing", f.frame);
  add("Extra details", f.details);
  if (f.text.trim()) lines.push(`Show this text exactly as written: "${f.text.trim()}".`);
  add("Aspect ratio", f.ratio);
  add("Avoid", f.avoid);
  return lines.join("\n");
}

const GRAD: CSSProperties = { background: "linear-gradient(135deg,#5b3df5,#ff4f8b)", color: "#fff", borderColor: "transparent" };
const INPUT = "mt-1 w-full rounded-xl border-2 border-line bg-transparent px-3 py-2 text-sm";
const BTN_PRIMARY = "inline-flex items-center gap-2 rounded-xl border-2 px-4 py-2 font-semibold disabled:opacity-50";
const BTN_GHOST = "inline-flex items-center gap-2 rounded-xl border-2 border-line px-4 py-2 font-semibold";

function TextField({ id, label, value, onChange, placeholder, rows, max = 300 }: { id: string; label: string; value: string; onChange: (v: string) => void; placeholder?: string; rows?: number; max?: number }) {
  return (
    <div className="mt-4">
      <label htmlFor={id} className="block text-sm font-semibold">{label}</label>
      {rows ? (
        <textarea id={id} rows={rows} maxLength={max} value={value} placeholder={placeholder} className={INPUT} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input id={id} maxLength={max} value={value} placeholder={placeholder} className={INPUT} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  );
}

function Chips({ label, options, value, onPick }: { label: string; options: string[]; value: string; onPick: (v: string) => void }) {
  return (
    <fieldset className="mt-4">
      <legend className="text-sm font-semibold">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => (
          <button key={o} type="button" aria-pressed={value === o} onClick={() => onPick(value === o ? "" : o)}
            className="rounded-full border-2 border-line px-3 py-1 text-sm" style={value === o ? GRAD : undefined}>{o}</button>
        ))}
      </div>
    </fieldset>
  );
}

export function CreateWithAI({ onBlank }: { onBlank: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Form>(EMPTY);
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState(false);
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

  const prompt = useMemo(() => buildPrompt(form), [form]);
  const filled = DETAILS.filter((k) => form[k].trim() !== "").length;
  const ready = form.subject.trim().length >= 8 && prompt.length <= MAX_PROMPT;
  const set = (k: keyof Form, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const close = () => dialog.current?.close();

  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setManual(false);
    } catch {
      setManual(true);
    }
  }
  const goGemini = () => { void copy(); setStep(2); };

  function pickFiles(list: FileList | null) {
    setError("");
    const files = Array.from(list ?? []);
    const bad = files.find((f) => !TYPES.includes(f.type) || f.size > MAX_BYTES);
    if (bad) return setError(`"${bad.name}" isn't a PNG, JPG or WebP under 25 MB.`);
    if (files.length > MAX_FILES) return setError(`Pick up to ${MAX_FILES} images.`);
    setPicked(files);
  }

  async function bringBack() {
    if (!picked.length) return;
    if (!("caches" in window)) return setError("This browser can't hold the image here. Download it, then use Edit a photo.");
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

  return (
    <dialog ref={dialog} aria-labelledby="cwa-title"
      className="w-[min(680px,calc(100vw-24px))] max-h-[90vh] overflow-hidden rounded-3xl border-[3px] border-line bg-surface p-0 backdrop:bg-black/50">
      <div className="max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest opacity-70">Step {step + 1} of 3</p>
            <h2 id="cwa-title" className="font-display text-2xl">{STEPS[step]}</h2>
          </div>
          <button type="button" aria-label="Close" onClick={close} className="rounded-full border-2 border-line p-2"><X size={18} /></button>
        </div>

        {step === 0 && (
          <div>
            <TextField id="cwa-subject" label="What is in the picture? (required)" rows={2} max={400} value={form.subject}
              placeholder="A red vintage bicycle leaning on a blue door, with a basket of flowers" onChange={(v) => set("subject", v)} />
            <p className="mt-1 text-xs opacity-70">Say who or what, doing what, and how many. At least 8 characters.</p>
            <TextField id="cwa-setting" label="Where is it? (place, background, time)" value={form.setting}
              placeholder="A quiet street in Nairobi at sunset" onChange={(v) => set("setting", v)} />
            <Chips label="Art style" options={STYLES} value={form.style} onPick={(v) => set("style", v)} />
            <Chips label="Lighting" options={LIGHTS} value={form.light} onPick={(v) => set("light", v)} />
            <Chips label="Camera framing" options={FRAMES} value={form.frame} onPick={(v) => set("frame", v)} />
            <TextField id="cwa-colours" label="Colours" value={form.colours} placeholder="teal, cream and burnt orange" onChange={(v) => set("colours", v)} />
            <TextField id="cwa-mood" label="Mood" value={form.mood} placeholder="calm, nostalgic, energetic" onChange={(v) => set("mood", v)} />
            <TextField id="cwa-details" label="Extra details (objects, textures, weather)" rows={2} max={400} value={form.details}
              placeholder="wet cobblestones, a cat on the step, light rain" onChange={(v) => set("details", v)} />
            <TextField id="cwa-text" label="Text to show in the image (spelled exactly)" max={120} value={form.text}
              placeholder="OPEN DAILY" onChange={(v) => set("text", v)} />
            <Chips label="Aspect ratio" options={RATIOS} value={form.ratio} onPick={(v) => set("ratio", v)} />
            <TextField id="cwa-avoid" label="Avoid" value={form.avoid} onChange={(v) => set("avoid", v)} />

            <div className="mt-5">
              <p className="text-sm font-semibold">Your prompt</p>
              <pre className="mt-2 max-h-40 overflow-y-auto whitespace-pre-wrap rounded-xl border-2 border-line p-3 text-xs">{prompt}</pre>
              <p className="mt-1 text-xs opacity-70">{filled} of 10 details filled · {prompt.length}/{MAX_PROMPT} characters</p>
            </div>

            <div className="mt-5 flex flex-wrap justify-between gap-3">
              <button type="button" onClick={() => { close(); onBlank(); }} className={BTN_GHOST}>Start blank instead</button>
              <button type="button" disabled={!ready} onClick={() => setStep(1)} className={BTN_PRIMARY} style={GRAD}>Next</button>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="mt-5 space-y-4 text-sm">
            <p>Tap <b>Open Gemini</b>. Your prompt is copied, so paste it into Gemini and send it. Gemini makes the picture, and whether it can make images depends on your Google account.</p>
            {manual && <textarea readOnly rows={6} value={prompt} aria-label="Prompt to copy" className={INPUT} onFocus={(e) => e.target.select()} />}
            {copied && <p className="text-xs opacity-70">Prompt copied.</p>}
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => void copy()} className={BTN_GHOST}><Copy size={16} /> Copy prompt</button>
              <a href="https://gemini.google.com/app" target="_blank" rel="noopener noreferrer" onClick={goGemini} className={BTN_PRIMARY} style={GRAD}>
                Open Gemini <ArrowUpRight size={16} />
              </a>
            </div>
            <div className="flex flex-wrap justify-between gap-3 pt-2">
              <button type="button" onClick={() => setStep(0)} className={BTN_GHOST}>Back</button>
              <button type="button" onClick={() => setStep(2)} className={BTN_GHOST}>I already have my image</button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="mt-5 space-y-4 text-sm">
            <p>In Gemini, tap the image, choose <b>Download</b>, then pick it here. You can choose up to {MAX_FILES} images (PNG, JPG or WebP, 25 MB each).</p>
            <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp" multiple className="hidden" onChange={(e) => pickFiles(e.target.files)} />
            <button type="button" onClick={() => fileInput.current?.click()} className={BTN_GHOST}><Upload size={16} /> Choose images</button>
            {picked.length > 0 && <ul className="text-xs">{picked.map((f) => <li key={f.name + f.size}>{f.name}</li>)}</ul>}
            {error && <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-red-600">{error}</p>}
            <div className="flex flex-wrap justify-between gap-3 pt-2">
              <button type="button" onClick={() => setStep(1)} className={BTN_GHOST}>Back to Gemini</button>
              <button type="button" disabled={!picked.length || busy} onClick={() => void bringBack()} className={BTN_PRIMARY} style={GRAD}>
                {busy ? "Opening…" : "Open in editor"}
              </button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
