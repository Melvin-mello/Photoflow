import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowUpRight, Clapperboard, Copy, Plus, Save, Shuffle, Sparkles, Trash2, X } from "lucide-react";
import "./create.css";
import { VideoGuide } from "./VideoGuide";

export const VideoAiIcon = Clapperboard;
const OPEN_EVENT = "lr-video-ai";
export function openVideoStudio() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

type Shot = { action: string; size: string; move: string };
type Form = {
  vision: string; purpose: string; extras: string; feeling: string; onscreen: string; must: string; subject: string; look: string; setting: string; style: string; light: string; colour: string; lens: string;
  pace: string; length: string; ratio: string; sound: string; dialogue: string; avoid: string; shots: Shot[];
};
type Key = Exclude<keyof Form, "shots">;

const SHOT: Shot = { action: "", size: "Medium shot", move: "Slow push in" };
const AVOID = "flicker, warped faces, distorted hands, morphing objects, watermark, sudden jumps";
const EMPTY: Form = { vision: "", purpose: "", extras: "", feeling: "", onscreen: "", must: "", subject: "", look: "", setting: "", style: "", light: "", colour: "", lens: "", pace: "", length: "8 seconds", ratio: "Landscape 16:9", sound: "", dialogue: "", avoid: AVOID, shots: [SHOT] };

const SIZES = ["Extreme wide shot", "Wide shot", "Medium shot", "Close-up", "Extreme close-up", "Over the shoulder", "Top-down"];
const MOVES = ["Locked-off still camera", "Slow push in", "Pull back reveal", "Pan left to right", "Tilt up", "Orbit around the subject", "Tracking follow", "Drone rise", "Handheld"];
const OPTIONS: Partial<Record<Key, string[]>> = {
  style: ["Photorealistic", "Cinematic film", "Documentary", "Commercial", "3D animation", "Anime", "Claymation", "Vintage 16mm", "Music video"],
  light: ["Golden hour", "Soft daylight", "Neon night", "Moody low-key", "Studio", "Candlelight", "Overcast", "Backlit silhouette"],
  colour: ["Teal and orange", "Warm earth", "Cool blue", "Royal purple and pink", "Black and gold", "Pastel", "Black and white"],
  lens: ["24mm wide", "35mm", "50mm", "85mm portrait", "Macro"],
  pace: ["Slow motion", "Natural speed", "Fast and energetic", "Time-lapse"],
  length: ["4 seconds", "5 seconds", "8 seconds", "10 seconds"],
  ratio: ["Landscape 16:9", "Vertical 9:16", "Square 1:1"],
};
const LABELS: Record<Key, string> = {
  vision: "Your vision in your own words", purpose: "Purpose", extras: "Other people and objects", feeling: "Feeling", onscreen: "Words on screen", must: "Must be exactly right",
  subject: "Who or what is the star?", look: "Exact appearance (kept the same in every shot)", setting: "Place, time and weather",
  style: "Visual style", light: "Lighting", colour: "Colour grade", lens: "Lens", pace: "Pacing", length: "Length", ratio: "Frame",
  sound: "Music and sound effects", dialogue: "Spoken words (exact)", avoid: "Avoid",
};
const HINTS: Partial<Record<Key, string>> = {
  subject: "A young Maasai athlete", look: "red shuka, beaded bracelet, short hair", setting: "Open savannah at sunrise, light mist",
  sound: "deep drums, wind, footsteps", dialogue: "Every morning starts with one step.",
};
const ORDER: Key[] = ["vision", "purpose", "extras", "feeling", "onscreen", "must", "subject", "look", "setting", "style", "light", "colour", "lens", "pace", "length", "ratio", "sound", "dialogue", "avoid"];

const PRESETS: Record<string, Partial<Form>> = {
  "Movie trailer": { style: "Cinematic film", light: "Moody low-key", colour: "Teal and orange", lens: "35mm", pace: "Slow motion", ratio: "Landscape 16:9" },
  "Product ad": { style: "Commercial", light: "Studio", lens: "Macro", pace: "Slow motion", ratio: "Square 1:1" },
  "TikTok or Reel": { style: "Music video", light: "Neon night", pace: "Fast and energetic", ratio: "Vertical 9:16" },
  Documentary: { style: "Documentary", light: "Soft daylight", lens: "50mm", pace: "Natural speed" },
  Cartoon: { style: "3D animation", light: "Soft daylight", colour: "Pastel", pace: "Natural speed" },
};
const IDEAS: Partial<Form>[] = [
  { subject: "A young Maasai athlete", look: "red shuka, beaded bracelet", setting: "Open savannah at sunrise", style: "Cinematic film", light: "Golden hour", sound: "deep drums and wind", shots: [{ action: "ties their shoes and looks to the horizon", size: "Close-up", move: "Slow push in" }, { action: "sprints across the grass, dust rising", size: "Wide shot", move: "Tracking follow" }] },
  { subject: "A glass bottle of mango juice", look: "cold, covered in droplets, gold cap", setting: "A sunlit kitchen counter", style: "Commercial", light: "Studio", sound: "a crisp splash", shots: [{ action: "a droplet rolls down the glass", size: "Extreme close-up", move: "Tilt up" }, { action: "mango slices fly around it in slow motion", size: "Medium shot", move: "Orbit around the subject" }] },
  { subject: "A small robot gardener", look: "round, rusty teal body, one bright eye", setting: "A rooftop garden in Nairobi after rain", style: "3D animation", light: "Soft daylight", sound: "gentle piano and birds", shots: [{ action: "waters a tiny seedling", size: "Close-up", move: "Slow push in" }, { action: "watches it bloom and claps", size: "Wide shot", move: "Drone rise" }] },
];

const DRAFT = "lumora.video-draft";
const SAVED = "lumora.video-prompts";
const clean = (v: unknown): Form => {
  const out: Form = { ...EMPTY };
  if (!v || typeof v !== "object") return out;
  const src = v as Record<string, unknown>;
  for (const k of ORDER) { const x = src[k]; if (typeof x === "string") out[k] = x; }
  if (Array.isArray(src.shots) && src.shots.length) {
    out.shots = src.shots.slice(0, 4).map((s: Partial<Shot>) => ({ action: String(s?.action ?? ""), size: String(s?.size ?? SHOT.size), move: String(s?.move ?? SHOT.move) }));
  }
  return out;
};
function read(key: string): unknown {
  try { return JSON.parse(localStorage.getItem(key) ?? "null"); } catch { return null; }
}
function write(key: string, v: unknown) {
  try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage unavailable */ }
}
const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
const strip = (v: string) => v.trim().replace(/[.\s]+$/, "");
const stamp = (n: number) => `${Math.round(n * 10) / 10}s`;

export function buildVideoPrompt(f: Form): string {
  const secs = parseInt(f.length, 10) || 8;
  const used = f.shots.filter((s) => s.action.trim());
  const shots = used.length ? used : f.shots.slice(0, 1);
  const each = secs / shots.length;
  const out = [`Generate a ${secs}-second video, ${f.ratio}.`, ""];
  const add = (label: string, v: string) => { if (strip(v)) out.push(`${label}: ${strip(v)}.`); };
  add("THE VISION", f.vision);
  add("PURPOSE", f.purpose);
  add("SUBJECT", f.subject);
  add("APPEARANCE", f.look);
  add("OTHER PEOPLE AND OBJECTS", f.extras);
  add("SETTING", f.setting);
  add("FEELING", f.feeling);
  const look = [f.style, f.light && `${f.light} lighting`, f.colour && `${f.colour} colour grade`, f.lens && `${f.lens} lens`, f.pace].filter(Boolean).join(", ");
  add("LOOK", look);
  out.push("", shots.length > 1 ? "SHOT LIST:" : "SHOT:");
  shots.forEach((s, i) => {
    const what = strip(s.action) || "the subject moves naturally";
    out.push(`${stamp(i * each)} to ${stamp((i + 1) * each)}: ${s.size}. ${what}. Camera: ${s.move}.`);
  });
  out.push("");
  add("AUDIO", f.sound);
  if (f.dialogue.trim()) out.push(`SPOKEN WORDS, exactly: "${f.dialogue.trim()}"`);
  if (f.onscreen.trim()) out.push(`ON-SCREEN TEXT, exactly: "${f.onscreen.trim()}"`);
  add("MUST BE EXACTLY RIGHT", f.must);
  out.push("QUALITY: smooth natural motion, realistic physics, stable details, and the same subject identity, clothing and setting from first frame to last.");
  add("AVOID", f.avoid);
  return out.join("\n");
}

export function VideoStudio({ onEdit }: { onEdit: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [form, setForm] = useState<Form>(() => clean(read(DRAFT)));
  const [custom, setCustom] = useState<string | null>(null);
  const [saved, setSaved] = useState<Form[]>(() => { const v = read(SAVED); return Array.isArray(v) ? v.map(clean) : []; });
  const [note, setNote] = useState("");
  const [step, setStep] = useState(0);
  const [active, setActive] = useState(0);
  const [guided, setGuided] = useState(true);
  const [at, setAt] = useState(0);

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
  useEffect(() => {
    const id = window.setInterval(() => setActive((n) => n + 1), 3000);
    return () => window.clearInterval(id);
  }, []);

  const prompt = custom ?? buildVideoPrompt(form);
  const ready = (custom ?? (form.subject || form.vision)).trim().length >= 5;
  const filled = ORDER.filter((k) => k !== "avoid" && form[k].trim()).length + form.shots.filter((s) => s.action.trim()).length;
  const score = Math.min(100, Math.round((filled / 20) * 100));
  const missing = ORDER.filter((k) => !form[k].trim()).slice(0, 3).map((k) => LABELS[k].split(" (")[0].toLowerCase());
  const now = active % form.shots.length;
  const shot = form.shots[now];

  const apply = (v: Partial<Form>) => { setForm((f) => ({ ...f, ...v })); setCustom(null); setNote(""); };
  const setShot = (i: number, v: Partial<Shot>) => apply({ shots: form.shots.map((s, n) => (n === i ? { ...s, ...v } : s)) });
  const shuffle = () => apply({
    ...Object.fromEntries((["style", "light", "colour", "lens", "pace"] as Key[]).map((k) => [k, pick(OPTIONS[k] ?? [""])])),
    shots: form.shots.map((s) => ({ ...s, size: pick(SIZES), move: pick(MOVES) })),
  });
  async function copy() {
    try { await navigator.clipboard.writeText(prompt); setNote("Prompt copied."); }
    catch { setNote("Copy blocked. Select the prompt and copy it."); }
  }
  const save = () => { const out = [form, ...saved].slice(0, 20); setSaved(out); write(SAVED, out); setNote("Saved on this device."); };
  const remove = (i: number) => { const out = saved.filter((_, n) => n !== i); setSaved(out); write(SAVED, out); };

  const chips = (options: string[], value: string, onPick: (v: string) => void) => (
    <div className="mt-2 flex flex-wrap gap-2">
      {options.map((o) => <button key={o} type="button" className="cwa-chip" aria-pressed={value === o} onClick={() => onPick(o)}>{o}</button>)}
    </div>
  );
  const field = (k: Key) => {
    const options = OPTIONS[k];
    const required = k === "length" || k === "ratio";
    return (
      <div className="mt-4" key={k}>
        {options ? (
          <fieldset><legend className="text-sm font-semibold">{LABELS[k]}</legend>{chips(options, form[k], (v) => apply({ [k]: form[k] === v && !required ? "" : v }))}</fieldset>
        ) : (
          <label className="block text-sm font-semibold">{LABELS[k]}
            <textarea rows={2} maxLength={400} className="cwa-input" placeholder={HINTS[k]} value={form[k]} onChange={(e) => apply({ [k]: e.target.value })} />
          </label>
        )}
      </div>
    );
  };
  const section = (title: string, keys: Key[], open = false) => (
    <details className="cwa-sec" open={open}><summary className="font-display">{title}<span>{keys.filter((k) => k !== "avoid" && form[k]).length || ""}</span></summary>{keys.map(field)}</details>
  );

  return (
    <dialog ref={dialog} aria-labelledby="vid-title" className="cwa bg-surface">
      <div className="cwa-scroll">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest opacity-70">AI video director · step {step + 1} of 2</p>
            <h2 id="vid-title" className="font-display">{step === 0 ? "Direct your film" : "Send it to Arena"}</h2>
          </div>
          <button type="button" aria-label="Close" onClick={() => dialog.current?.close()} className="rounded-full border-2 border-line p-2"><X size={18} /></button>
        </div>
        <div className="cwa-body">
          <div className="cwa-stage">
            <div className="cwa-stars" aria-hidden />
            <div className="cwa-film" aria-hidden />
            <div className="cwa-frame cwa-screen" style={{ aspectRatio: form.ratio.split(" ").pop()?.replace(":", " / ") } as CSSProperties}>
              <div className="cwa-art cwa-cam" key={`${now}-${shot.move}`} data-move={shot.move} aria-hidden><i /><i /><i /></div>
              <p className="cwa-words font-display">{shot.action.trim() || form.subject.trim() || "Lights, camera, imagine"}</p>
              <p className="cwa-sign">● SHOT {now + 1}/{form.shots.length}</p>
            </div>
            <div className="cwa-film" aria-hidden />
            <p className="cwa-tags">{shot.size} · {shot.move} · {form.length}</p>
            <div className="cwa-meter" role="meter" aria-label="Prompt power" aria-valuenow={score} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${score}%` }} /></div>
            <p className="cwa-note">Prompt power {score}% · motion preview, not the generated video</p>
          </div>

          <div className="cwa-panel" key={step}>
            {step === 0 && guided ? (
              <VideoGuide form={form} apply={(v) => apply(v as Partial<Form>)} options={OPTIONS} sizes={SIZES} moves={MOVES} at={at} setAt={setAt} prompt={prompt} onDone={() => { setNote(""); setStep(1); }} onPro={() => setGuided(false)} />
            ) : step === 0 ? (
              <div>
                <button type="button" className="cwa-btn mb-3" onClick={() => setGuided(true)}>Guide me step by step</button>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="cwa-btn cwa-go" onClick={() => apply({ ...EMPTY, ...pick(IDEAS) })}><Sparkles size={16} /> Surprise me</button>
                  <button type="button" className="cwa-btn" onClick={shuffle}><Shuffle size={16} /> Shuffle the look</button>
                  <button type="button" className="cwa-btn" onClick={() => apply(EMPTY)}>Clear</button>
                </div>
                <p className="mt-4 text-sm font-semibold">Start from a preset</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {Object.entries(PRESETS).map(([n, v]) => <button key={n} type="button" className="cwa-chip" onClick={() => apply(v)}>{n}</button>)}
                </div>

                {section("1 · Star and scene", ["vision", "purpose", "subject", "look", "extras", "setting", "feeling"], true)}
                <details className="cwa-sec" open>
                  <summary className="font-display">2 · Storyboard<span>{form.shots.length}</span></summary>
                  {form.shots.map((s, i) => (
                    <div key={i} className="mt-4">
                      <div className="flex items-center justify-between">
                        <b className="text-sm">Shot {i + 1}</b>
                        {form.shots.length > 1 && <button type="button" aria-label={`Remove shot ${i + 1}`} className="p-2" onClick={() => apply({ shots: form.shots.filter((_, n) => n !== i) })}><Trash2 size={16} /></button>}
                      </div>
                      <textarea rows={2} maxLength={300} aria-label={`What happens in shot ${i + 1}`} className="cwa-input" placeholder="What happens?" value={s.action} onChange={(e) => setShot(i, { action: e.target.value })} />
                      {chips(SIZES, s.size, (v) => setShot(i, { size: v }))}
                      {chips(MOVES, s.move, (v) => setShot(i, { move: v }))}
                    </div>
                  ))}
                  {form.shots.length < 4 && <button type="button" className="cwa-btn mt-4" onClick={() => apply({ shots: [...form.shots, SHOT] })}><Plus size={16} /> Add shot</button>}
                </details>
                {section("3 · Cinematography", ["style", "light", "colour", "lens", "pace"])}
                {section("4 · Sound and words", ["sound", "dialogue", "onscreen"])}
                {section("5 · Output", ["length", "ratio", "must", "avoid"])}

                <div className="mt-5">
                  {missing.length > 0 && <p className="text-xs font-semibold">Make it stronger, add: {missing.join(", ")}.</p>}
                  <label className="mt-3 block text-sm font-semibold">Your master video prompt (you can edit it)
                    <textarea rows={10} className="cwa-input" value={prompt} onChange={(e) => setCustom(e.target.value)} />
                  </label>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" className="cwa-btn" onClick={() => void copy()}><Copy size={16} /> Copy</button>
                    <button type="button" className="cwa-btn" disabled={!(form.subject || form.vision).trim()} onClick={save}><Save size={16} /> Save</button>
                  </div>
                  {note && <p role="status" className="mt-2 text-xs">{note}</p>}
                </div>
                {saved.length > 0 && (
                  <details className="cwa-sec"><summary className="font-display">Saved prompts<span>{saved.length}</span></summary>
                    <ul>{saved.map((x, i) => (
                      <li key={i} className="mt-2 flex items-center gap-2">
                        <button type="button" className="cwa-chip min-w-0 flex-1 truncate text-left" onClick={() => apply(x)}>{x.subject || x.vision}</button>
                        <button type="button" aria-label="Delete saved prompt" className="p-2" onClick={() => remove(i)}><Trash2 size={16} /></button>
                      </li>
                    ))}</ul>
                  </details>
                )}
                <div className="mt-6 flex justify-end">
                  <button type="button" className="cwa-btn cwa-go" disabled={!ready} onClick={() => { setNote(""); setStep(1); }}>Next</button>
                </div>
              </div>
            ) : (
              <div className="space-y-4 text-sm">
                <p>Tap <b>Open Arena</b>, choose <b>Video</b> mode, paste your prompt and send it. The video model may not follow the exact length, shots or sound.</p>
                <p className="rounded-xl border-2 border-line p-3">Arena is a separate company. Your prompt and results may be shared or used for research under its terms, so don't include private information.</p>
                <textarea readOnly rows={8} aria-label="Your prompt" className="cwa-input" value={prompt} onFocus={(e) => e.target.select()} />
                {note && <p role="status" className="text-xs">{note}</p>}
                <div className="flex flex-wrap gap-3">
                  <button type="button" className="cwa-btn" onClick={() => void copy()}><Copy size={16} /> Copy prompt</button>
                  <a href="https://arena.ai" target="_blank" rel="noopener noreferrer" className="cwa-btn cwa-go" onClick={() => void copy()}>Open Arena <ArrowUpRight size={16} /></a>
                </div>
                <p>Got your video? Download it, then add it in the video editor.</p>
                <div className="flex flex-wrap justify-between gap-3">
                  <button type="button" className="cwa-btn" onClick={() => setStep(0)}>Back</button>
                  <button type="button" className="cwa-btn" onClick={() => { dialog.current?.close(); onEdit(); }}>Open video editor</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
