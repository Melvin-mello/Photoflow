import { useEffect, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, Sparkles, Undo2, Upload } from "lucide-react";
import { useDoc, useEditor } from "@/store/editor";
import type { Doc, ImageLayer } from "@/lib/editor/types";
import { importImageFile, resolveSrc, validateImageFile } from "@/lib/editor/images";
import { downloadBlob } from "@/lib/editor/zip";
import { fitReplacement } from "@/lib/editor/lumoGemini";
import { AI_TOOLS, aiPrompt, type AiTool } from "@/lib/editor/aiStudioTools";
import { importFiles } from "@/components/editor/ImportDialog";
import { useToast } from "@/components/ui/overlay";
import "./aiStudio.css";
import { PromptMaster } from "./PromptMaster";

/* Tool ids that have public/ai/<id>-before.jpg and <id>-after.jpg */
const EXAMPLES = new Set<string>(["remove-bg", "erase", "edit-area", "enhance", "new-bg", "restore", "colorize", "retouch", "relight", "expand", "art"]);

function Art({ tool }: { tool: AiTool }) {
  const [cut, setCut] = useState(50);
  const Icon = tool.icon;
  if (EXAMPLES.has(tool.id)) {
    return (
      <div className="lai-compare">
        <img src={`/ai/${tool.id}-after.jpg`} alt={`${tool.name}: after`} />
        <img src={`/ai/${tool.id}-before.jpg`} alt={`${tool.name}: before`} style={{ clipPath: `inset(0 ${100 - cut}% 0 0)` }} />
        <input type="range" aria-label="Compare before and after" value={cut} onChange={e => setCut(Number(e.target.value))} />
      </div>
    );
  }
  return (
    <span className={`lai-art lai-${tool.id}`} aria-hidden>
      <span className="lai-orb"><Icon size={26} /></span>
    </span>
  );
}

export function AIToolGallery() {
  const [, setParams] = useSearchParams();
  return (
    <section className="lai" aria-label="AI tools">
      <h2 className="lai-title">AI <em>Studio</em></h2>
      <p className="lai-sub">Pick your magic. Gemini does the work.</p>
      <div className="lai-grid">
        {AI_TOOLS.map(tool => (
          <div className="lai-card" key={tool.id}>
            <Art tool={tool} />
            <button type="button" onClick={() => setParams({ ai: tool.id })}>
              <strong>{tool.name}</strong>
              <span>{tool.line}</span>
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

export function AIRail() {
  return (
    <nav className="lai-rail" aria-label="AI tool">
      <button type="button" aria-pressed="true" onClick={() => useEditor.getState().set({ sheetOpen: true })}>
        <Sparkles size={22} aria-hidden /> AI
      </button>
    </nav>
  );
}

function Step({ n, title, open, done, children }: { n: number; title: string; open: boolean; done: boolean; children: ReactNode }) {
  return (
    <li className={`lai-step${open ? "" : " lai-locked"}${done ? " lai-done" : ""}`}>
      <span className="lai-num" aria-hidden>{done ? "✓" : n}</span>
      <div>
        <h3>{title}</h3>
        {open && children}
      </div>
    </li>
  );
}

export function AIStudio({ tool }: { tool: AiTool }) {
  const doc = useDoc();
  const selection = useEditor(s => s.selection);
  const projectId = useEditor(s => s.projectId);
  const [, setParams] = useSearchParams();
  const { toast } = useToast();
  const key = `lumo-ai:${projectId}:${tool.id}`;
  const [detail, setDetail] = useState("");
  const [sent, setSentState] = useState(() => sessionStorage.getItem(key));
  const [notice, setNotice] = useState("");
  const [prepared, setPrepared] = useState<{ src: string; file: File } | null>(null);
  const [last, setLast] = useState<Doc | null>(null);
  const [busy, setBusy] = useState(false);
  const source = useRef<HTMLInputElement>(null);
  const result = useRef<HTMLInputElement>(null);

  const photos = doc.layers.filter((l): l is ImageLayer => l.type === "image");
  const image = photos.find(l => selection.includes(l.id)) ?? (photos.length === 1 ? photos[0] : undefined);
  const ready = !!image && !image.locked;
  const src = image?.src;
  const file = prepared && prepared.src === src ? prepared.file : null;
  const [master, setMaster] = useState("");
  const base = aiPrompt(tool, detail);
  const message = base ? master || base : "";
  const canSend = ready && !!file && !!message;

  useEffect(() => { useEditor.getState().set({ sheetOpen: true }); }, []);

  useEffect(() => {
    if (!src) return;
    let live = true;
    fetch(resolveSrc(src))
      .then(r => { if (!r.ok) throw new Error("load"); return r.blob(); })
      .then(blob => {
        const type = blob.type || "image/jpeg";
        const ext = type.split("/")[1] === "jpeg" ? "jpg" : type.split("/")[1];
        if (live) setPrepared({ src, file: new File([blob], `lumorama-photo.${ext}`, { type }) });
      })
      .catch(() => { if (live) setNotice("This photo could not be prepared."); });
    return () => { live = false; };
  }, [src]);

  function markSent(id: string) {
    sessionStorage.setItem(key, id);
    setSentState(id);
  }

  function copy() {
    return navigator.clipboard
      ? navigator.clipboard.writeText(message).then(() => true, () => false)
      : Promise.resolve(false);
  }

  function share() {
    if (!canSend || !image || !file) return;
    const id = image.id;
    void copy();
    navigator.share({ files: [file], text: message }).then(
      () => { markSent(id); setNotice("Shared. If the instructions are missing in Gemini, paste them."); },
      () => setNotice("Sharing did not finish. You can use Open Gemini instead."),
    );
  }

  function openGemini(event: { preventDefault(): void }) {
    if (!canSend || !image || !file) { event.preventDefault(); return; }
    const copied = copy();
    downloadBlob(file, file.name);
    markSent(image.id);
    void copied.then(ok => setNotice(`Photo download started. Attach it in Gemini${ok ? " and paste the instructions." : " and type your request."}`));
  }

  async function addResult(picked: File) {
    const targetId = sent && photos.some(l => l.id === sent) ? sent : image?.id;
    if (!targetId) return;
    const problem = validateImageFile(picked);
    if (problem) { setNotice(problem); return; }
    setBusy(true);
    try {
      const loaded = await importImageFile(picked);
      const state = useEditor.getState();
      const target = state.history.present.layers.find(l => l.id === targetId);
      if (!target || target.type !== "image" || target.locked) {
        setNotice("The old photo is missing or locked. Nothing was changed.");
        return;
      }
      const natural = { w: loaded.w, h: loaded.h };
      const box = target.cell === undefined ? fitReplacement(target, target.natural, natural) : {};
      state.updateLayer<ImageLayer>(target.id, { ...box, src: loaded.src, originalSrc: undefined, natural }, `ai:${Date.now()}`);
      setLast(useEditor.getState().history.present);
      setNotice("Your new photo is in place.");
    } catch {
      setNotice("That file could not be read. Nothing was changed.");
    } finally {
      setBusy(false);
    }
  }

  const picker = (handle: (f: File) => void, ref: typeof source) => (
    <input ref={ref} type="file" hidden accept="image/png,image/jpeg,image/webp"
      onChange={e => {
        const picked = e.target.files?.[0];
        e.target.value = "";
        if (picked) handle(picked);
      }} />
  );

  return (
    <section className="lai" aria-label={tool.name}>
      <button type="button" className="lai-back" onClick={() => { useEditor.getState().set({ tool: "ai" }); setParams({}); }}>
        <ArrowLeft size={16} aria-hidden /> All tools
      </button>
      <div className="lai-hero">
        <Art tool={tool} />
        <h2 className="lai-title">{tool.name}</h2>
        <p className="lai-sub">{tool.line}</p>
      </div>
      {tool.note && <p className="lai-note">{tool.note}</p>}
      <ol className="lai-steps">
        <Step n={1} title="Add your photo" open done={ready}>
          {picker(f => void importFiles([f], toast), source)}
          {photos.length === 0 ? (
            <button type="button" className="lai-btn lai-pink" onClick={() => source.current?.click()}>
              <Upload size={16} aria-hidden /> Choose photo
            </button>
          ) : (
            <p>{!image ? "Tap the photo you want on the canvas." : image.locked ? "Unlock this photo first." : "Photo ready."}</p>
          )}
        </Step>
        <Step n={2} title="Send to Gemini" open={ready} done={!!sent}>
          {tool.ask && (
            <label>
              {tool.ask}
              <textarea rows={3} maxLength={600} value={detail} placeholder={tool.hint}
                onChange={e => setDetail(e.target.value)} onKeyDown={e => e.stopPropagation()} />
            </label>
          )}
          {tool.chips && (
            <div className="lai-chips">
              {tool.chips.map(c => <button type="button" key={c} aria-pressed={detail === c} onClick={() => setDetail(c)}>{c}</button>)}
            </div>
          )}
          <PromptMaster key={tool.id} toolId={tool.id} base={base} onChange={setMaster} />
          {typeof navigator.share === "function" && (
            <button type="button" className="lai-btn lai-pink" disabled={!canSend} onClick={share}>
              Send to Gemini <ArrowUpRight size={16} aria-hidden />
            </button>
          )}
          <a className="lai-btn" href={canSend ? "https://gemini.google.com/app" : undefined}
            target="_blank" rel="noopener noreferrer" aria-disabled={!canSend} onClick={openGemini}>
            Open Gemini <ArrowUpRight size={16} aria-hidden />
          </a>
          <p>Your photo goes to Google, under Google's terms.</p>
          {!sent && image && (
            <button type="button" className="lai-skip" onClick={() => markSent(image.id)}>I already have the result</button>
          )}
        </Step>
        <Step n={3} title="Bring it back" open={ready && !!sent} done={last === doc}>
          {picker(f => void addResult(f), result)}
          <p>Save the image in Gemini, then add it here.</p>
          <button type="button" className="lai-btn lai-green" disabled={busy} onClick={() => result.current?.click()}>
            <Upload size={16} aria-hidden /> {busy ? "Adding..." : "Add edited photo"}
          </button>
          {last === doc && (
            <button type="button" className="lai-btn" onClick={() => {
              useEditor.getState().undo();
              setLast(null);
              setNotice("Old photo restored.");
            }}>
              <Undo2 size={16} aria-hidden /> Undo
            </button>
          )}
        </Step>
      </ol>
      <p className="lai-notice" aria-live="polite">{notice}</p>
    </section>
  );
}
