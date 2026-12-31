import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Sparkles, Undo2, Upload } from "lucide-react";
import { useDoc, useEditor } from "@/store/editor";
import type { Doc, ImageLayer } from "@/lib/editor/types";
import { importImageFile, resolveSrc, validateImageFile } from "@/lib/editor/images";
import { downloadBlob } from "@/lib/editor/zip";
import { fitReplacement, geminiPrompt } from "@/lib/editor/lumoGemini";
import { LumoramaDock } from "./LumoramaDock";
import "./lumoramaChat.css";

export function LumoramaChat() {
  const doc = useDoc();
  const selection = useEditor(s => s.selection);
  const [prompt, setPrompt] = useState("");
  const [notice, setNotice] = useState("");
  const [prepared, setPrepared] = useState<{ src: string; file: File } | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const [last, setLast] = useState<Doc | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const photos = doc.layers.filter((l): l is ImageLayer => l.type === "image");
  const image = photos.find(l => selection.includes(l.id))
    ?? (photos.length === 1 ? photos[0] : undefined);
  const ready = !!image && !image.locked;
  const src = image?.src;
  const file = prepared && prepared.src === src ? prepared.file : null;

  useEffect(() => {
    if (!src) return;
    let live = true;
    fetch(resolveSrc(src))
      .then(r => {
        if (!r.ok) throw new Error("load");
        return r.blob();
      })
      .then(blob => {
        const type = blob.type || "image/jpeg";
        const ext = type.split("/")[1] === "jpeg" ? "jpg" : type.split("/")[1];
        if (live) setPrepared({ src, file: new File([blob], `lumorama-photo.${ext}`, { type }) });
      })
      .catch(() => {
        if (live) setNotice("This photo could not be prepared for sharing.");
      });
    return () => { live = false; };
  }, [src]);

  const canSend = ready && !!file && !!prompt.trim();

  function send(event: { preventDefault(): void }) {
    if (!canSend || !image || !file) {
      event.preventDefault();
      return;
    }
    const message = geminiPrompt(prompt);
    const copied: Promise<boolean> = navigator.clipboard
      ? navigator.clipboard.writeText(message).then(() => true, () => false)
      : Promise.resolve(false);
    setSent(image.id);
    downloadBlob(file, file.name);
    void copied.then(ok => setNotice(
      `Photo download started. In Gemini, attach that photo and ${ok ? "paste your description" : "type your description"}. Save the result, then tap Add edited photo.`,
    ));
  }

  async function addEdited(picked: File) {
    const targetId = sent && photos.some(l => l.id === sent) ? sent : image?.id;
    if (!targetId) return;
    const problem = validateImageFile(picked);
    if (problem) {
      setNotice(problem);
      return;
    }
    setBusy(true);
    try {
      const result = await importImageFile(picked);
      const state = useEditor.getState();
      const target = state.history.present.layers.find(l => l.id === targetId);
      if (!target || target.type !== "image" || target.locked) {
        setNotice("The old photo is missing or locked. Nothing was changed.");
        return;
      }
      const natural = { w: result.w, h: result.h };
      const box = target.cell === undefined ? fitReplacement(target, target.natural, natural) : {};
      state.updateLayer<ImageLayer>(
        target.id,
        { ...box, src: result.src, originalSrc: undefined, natural },
        `gemini:${Date.now()}`,
      );
      setLast(useEditor.getState().history.present);
      setNotice("Your edited photo replaced the old one.");
    } catch {
      setNotice("That file could not be read. Nothing was changed.");
    } finally {
      setBusy(false);
    }
  }

  function undo() {
    const state = useEditor.getState();
    if (last && state.history.present === last) {
      state.undo();
      setLast(null);
      setNotice("Old photo restored.");
    }
  }

  return (
    <section className="lma-chat" aria-label="Edit with Gemini">
      <div className="lma-head">
        <div className="lma-symbol"><Sparkles size={19} aria-hidden /></div>
        <div className="lma-name">EDIT WITH GEMINI</div>
      </div>
      <div className="lma-intro">
        <strong>Describe your change</strong>
        <p>
          Tap Send to Gemini, attach the saved photo there, save the result, then add it here.
          Your photo and description go to Google, under Google's terms.
          Save your design before you leave this page.
        </p>
      </div>
      {!ready && (
        <div className="lma-alert">
          {image ? "Unlock the photo to edit it." : "Add or select one photo to start."}
        </div>
      )}
      <LumoramaDock>
        <form className="lma-input" onSubmit={event => event.preventDefault()}>
          <textarea
            aria-label="Describe your photo edit"
            placeholder="Remove the car behind me..."
            maxLength={500}
            rows={3}
            value={prompt}
            disabled={!ready}
            onChange={event => { setPrompt(event.target.value); setNotice(""); }}
            onKeyDown={event => event.stopPropagation()}
          />
          <div className="lma-send">
            <span>{prompt.length}/500</span>
            <a
              href={canSend ? "https://gemini.google.com/app" : undefined}
              target="_blank"
              rel="noopener noreferrer"
              aria-disabled={!canSend}
              onClick={send}
            >
              Send to Gemini <ArrowUpRight size={16} aria-hidden />
            </a>
          </div>
        </form>
        <div className="lma-actions">
          <button type="button" className="lma-apply" disabled={!ready || busy}
            onClick={() => input.current?.click()}>
            <Upload size={15} aria-hidden /> {busy ? "Adding..." : "Add edited photo"}
          </button>
        </div>
        <input ref={input} type="file" hidden accept="image/png,image/jpeg,image/webp"
          onChange={event => {
            const picked = event.target.files?.[0];
            event.target.value = "";
            if (picked) void addEdited(picked);
          }} />
        <p className="lma-notice" aria-live="polite">{notice}</p>
        {last === doc && (
          <button type="button" className="lma-undo" onClick={undo}>
            <Undo2 size={15} aria-hidden /> Undo, bring back old photo
          </button>
        )}
      </LumoramaDock>
    </section>
  );
}
