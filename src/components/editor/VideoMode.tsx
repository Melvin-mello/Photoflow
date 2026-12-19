import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Music, Pause, Play, Plus, Scissors, Trash2, Type } from "lucide-react";
import { FILTERS, getFilter } from "@/lib/editor/filterDefs";
import type { FilterDef, VideoClip, VideoState, VideoText } from "@/lib/editor/types";
import { downloadBlob } from "@/lib/editor/zip";
import { Button } from "@/components/ui/button";
import { Input, MiniSelect, Slider } from "@/components/ui/form";
import { useToast } from "@/components/ui/overlay";
import { Chip, ColorField, Section, btn, pickFiles } from "./panels/ui";
import { cn } from "@/utils/cn";

const uid = () => Math.random().toString(36).slice(2, 9);
const CROPS: Record<VideoState["crop"], { label: string; ratio: number }> = { original: { label: "Original", ratio: 16 / 9 }, "1:1": { label: "1:1", ratio: 1 }, "9:16": { label: "9:16", ratio: 9 / 16 }, "16:9": { label: "16:9", ratio: 16 / 9 } };

export function cssFilter(f: FilterDef | null): string {
  if (!f) return "none";
  const a = f.adj;
  const parts = [`brightness(${1 + ((a.exposure ?? 0) + (a.brightness ?? 0)) / 200})`, `contrast(${1 + (a.contrast ?? 0) / 150})`, `saturate(${1 + (a.saturation ?? 0) / 100 + (a.vibrance ?? 0) / 200})`];
  if (a.hue) parts.push(`hue-rotate(${a.hue}deg)`);
  if ((a.warmth ?? 0) > 0) parts.push(`sepia(${Math.min(0.6, (a.warmth ?? 0) / 100)})`);
  if (f.mono) parts.push("grayscale(1)");
  return parts.join(" ");
}

const dur = (c: VideoClip) => Math.max(0.1, (c.trimEnd - c.trimStart) / c.speed);

/** Video mode: trim, split, speed, crop, filter, timed text and music; exports WebM via MediaRecorder (swap for ffmpeg.wasm to get MP4). */
export function VideoMode() {
  const { toast } = useToast();
  const [v, setV] = useState<VideoState>({ clips: [], texts: [], filterId: null, music: null, crop: "original" });
  const [sel, setSel] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [exporting, setExporting] = useState(false);
  const vid = useRef<HTMLVideoElement>(null);
  const aud = useRef<HTMLAudioElement>(null);
  const clip = v.clips[sel];
  const total = v.clips.reduce((a, c) => a + dur(c), 0);
  const offset = v.clips.slice(0, sel).reduce((a, c) => a + dur(c), 0);
  const filter = useMemo(() => cssFilter(getFilter(v.filterId)), [v.filterId]);

  const upd = (patch: Partial<VideoClip>) => setV((s) => ({ ...s, clips: s.clips.map((c, i) => (i === sel ? { ...c, ...patch } : c)) }));

  const addClips = async () => {
    const files = await pickFiles("video/mp4,video/webm,video/quicktime", true);
    for (const f of files) {
      if (f.size > 300 * 1024 * 1024) { toast(`${f.name} is larger than 300 MB`, "error"); continue; }
      const url = URL.createObjectURL(f);
      const d = await new Promise<number>((res) => { const el = document.createElement("video"); el.preload = "metadata"; el.onloadedmetadata = () => res(el.duration); el.onerror = () => res(0); el.src = url; });
      if (!d) { toast(`Can't read ${f.name}`, "error"); continue; }
      setV((s) => ({ ...s, clips: [...s.clips, { id: uid(), name: f.name.replace(/[<>]/g, ""), url, duration: d, trimStart: 0, trimEnd: d, speed: 1 }] }));
    }
  };

  useEffect(() => { if (vid.current && clip) { vid.current.playbackRate = clip.speed; vid.current.currentTime = clip.trimStart; setTime(offset); } }, [clip?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (aud.current) aud.current.volume = (v.music?.volume ?? 80) / 100; }, [v.music?.volume]);

  const toggle = () => {
    const el = vid.current;
    if (!el || !clip) return;
    if (playing) { el.pause(); aud.current?.pause(); setPlaying(false); } else { if (el.currentTime >= clip.trimEnd || el.currentTime < clip.trimStart) el.currentTime = clip.trimStart; el.playbackRate = clip.speed; void el.play(); void aud.current?.play(); setPlaying(true); }
  };
  const onTime = () => {
    const el = vid.current;
    if (!el || !clip) return;
    setTime(offset + (el.currentTime - clip.trimStart) / clip.speed);
    if (el.currentTime >= clip.trimEnd) { if (sel < v.clips.length - 1) setSel(sel + 1); else { el.pause(); aud.current?.pause(); setPlaying(false); } }
  };
  const split = () => {
    const el = vid.current;
    if (!el || !clip || el.currentTime <= clip.trimStart + 0.2 || el.currentTime >= clip.trimEnd - 0.2) return toast("Move the playhead inside the clip to split", "info");
    const t = el.currentTime;
    setV((s) => ({ ...s, clips: s.clips.flatMap((c, i) => (i === sel ? [{ ...c, trimEnd: t }, { ...c, id: uid(), trimStart: t }] : [c])) }));
  };
  const addText = () => setV((s) => ({ ...s, texts: [...s.texts, { id: uid(), text: "Your caption", start: 0, end: Math.max(2, Math.min(5, total)), color: "#ffffff", size: 48, y: 80 } as VideoText] }));

  const exportVideo = async () => {
    if (v.clips.length === 0) return;
    setExporting(true);
    try {
      const ratio = v.crop === "original" ? 16 / 9 : CROPS[v.crop].ratio;
      const W = ratio >= 1 ? 1280 : 720, H = Math.round(W / ratio);
      const c = document.createElement("canvas"); c.width = W; c.height = v.crop === "original" ? 720 : H;
      const g = c.getContext("2d");
      if (!g || typeof MediaRecorder === "undefined") throw new Error("Video export isn't supported in this browser.");
      const stream = c.captureStream(30);
      const ctx = new AudioContext();
      const dest = ctx.createMediaStreamDestination();
      const el = document.createElement("video");
      el.muted = false; el.playsInline = true;
      try { ctx.createMediaElementSource(el).connect(dest); if (aud.current && v.music) ctx.createMediaElementSource(aud.current).connect(dest); dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t)); } catch { /* audio optional */ }
      const rec = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm" });
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      const done = new Promise<Blob>((res) => { rec.onstop = () => res(new Blob(chunks, { type: "video/webm" })); });
      rec.start(250);
      if (v.music && aud.current) { aud.current.currentTime = 0; void aud.current.play(); }
      let gt = 0;
      for (const cl of v.clips) {
        el.src = cl.url; await new Promise<void>((r) => { el.onloadeddata = () => r(); });
        el.currentTime = cl.trimStart; el.playbackRate = cl.speed;
        await el.play();
        await new Promise<void>((resolve) => {
          const draw = () => {
            const s = Math.max(c.width / el.videoWidth, c.height / el.videoHeight);
            g.filter = filter; g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height);
            g.drawImage(el, (c.width - el.videoWidth * s) / 2, (c.height - el.videoHeight * s) / 2, el.videoWidth * s, el.videoHeight * s);
            g.filter = "none";
            const t = gt + (el.currentTime - cl.trimStart) / cl.speed;
            v.texts.filter((x) => t >= x.start && t <= x.end).forEach((x) => { g.font = `700 ${x.size * (c.width / 640)}px Inter, sans-serif`; g.textAlign = "center"; g.fillStyle = x.color; g.shadowColor = "#0008"; g.shadowBlur = 8; g.fillText(x.text, c.width / 2, (x.y / 100) * c.height); g.shadowBlur = 0; });
            if (el.currentTime >= cl.trimEnd || el.ended) { el.pause(); resolve(); } else requestAnimationFrame(draw);
          };
          draw();
        });
        gt += dur(cl);
      }
      aud.current?.pause(); rec.stop(); await ctx.close();
      downloadBlob(await done, "lumora-video.webm");
      toast("Video exported (WebM). Connect the ffmpeg.wasm adapter for MP4.");
    } catch (e) { toast(e instanceof Error ? e.message : "Export failed", "error"); }
    setExporting(false);
  };

  const ratio = CROPS[v.crop].ratio;
  return (
    <div className="flex h-full min-h-0 flex-col md:flex-row">
      <div className="flex min-h-0 flex-1 flex-col bg-surface-2">
        <div className="flex min-h-0 flex-1 items-center justify-center p-4">
          {clip ? (
            <div className="relative max-h-full max-w-full overflow-hidden rounded-2xl bg-black shadow-lift" style={{ aspectRatio: String(v.crop === "original" ? 16 / 9 : ratio), height: ratio < 1 ? "100%" : undefined, width: ratio >= 1 ? "min(100%, 720px)" : undefined }}>
              <video ref={vid} src={clip.url} className="h-full w-full object-cover" style={{ filter }} onTimeUpdate={onTime} playsInline aria-label={`Preview of ${clip.name}`} />
              {v.texts.filter((t) => time >= t.start && time <= t.end).map((t) => <span key={t.id} className="pointer-events-none absolute inset-x-0 text-center font-bold [text-shadow:0_2px_8px_rgba(0,0,0,.6)]" style={{ top: `${t.y}%`, color: t.color, fontSize: t.size * 0.6 }}>{t.text}</span>)}
            </div>
          ) : <div className="text-center"><p className="mb-3 text-muted">Import clips to start editing.</p><Button onClick={() => void addClips()} icon={<Plus className="h-4 w-4" />}>Import video clips</Button></div>}
        </div>
        <div className="border-t border-line bg-surface p-3">
          <div className="mb-2 flex flex-wrap items-center gap-2"><button type="button" aria-label={playing ? "Pause" : "Play"} className={btn} onClick={toggle} disabled={!clip}>{playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</button><button type="button" className={btn} onClick={split} disabled={!clip}><Scissors className="h-4 w-4" aria-hidden />Split</button><button type="button" className={btn} onClick={() => void addClips()}><Plus className="h-4 w-4" aria-hidden />Clips</button><button type="button" className={cn(btn, "!text-danger")} disabled={!clip} onClick={() => { setV((s) => ({ ...s, clips: s.clips.filter((_, i) => i !== sel) })); setSel(0); }}><Trash2 className="h-4 w-4" aria-hidden />Remove</button><span className="ml-auto text-xs tabular-nums text-muted">{time.toFixed(1)}s / {total.toFixed(1)}s</span></div>
          <div role="listbox" aria-label="Timeline" className="relative flex h-14 gap-1 overflow-x-auto rounded-xl bg-surface-2 p-1">
            {v.clips.map((c, i) => <button key={c.id} role="option" aria-selected={i === sel} type="button" onClick={() => setSel(i)} className={cn("shrink-0 overflow-hidden rounded-lg border-2 bg-brand-soft px-2 text-left text-[10px] font-extrabold text-fg transition-colors", i === sel ? "border-brand" : "border-transparent")} style={{ width: Math.max(64, dur(c) * 28) }}><span className="block truncate">{c.name}</span><span className="text-muted">{dur(c).toFixed(1)}s · {c.speed}×</span></button>)}
            {total > 0 && <span aria-hidden className="pointer-events-none absolute bottom-0 top-0 w-0.5 bg-accent" style={{ left: 4 + time * 28 + Math.floor(time / Math.max(1, total)) * 0 }} />}
          </div>
        </div>
      </div>
      <aside className="scroll-thin w-full overflow-y-auto border-t border-line bg-surface p-4 md:w-80 md:border-l md:border-t-0">
        <h2 className="mb-3 font-sans text-base font-extrabold leading-tight">Video</h2>
        {clip && <Section title="Selected clip">
          <Slider label="Trim start" min={0} max={clip.duration} step={0.1} value={clip.trimStart} onChange={(x) => upd({ trimStart: Math.min(x, clip.trimEnd - 0.2) })} format={(x) => `${x.toFixed(1)}s`} />
          <Slider label="Trim end" min={0} max={clip.duration} step={0.1} value={clip.trimEnd} onChange={(x) => upd({ trimEnd: Math.max(x, clip.trimStart + 0.2) })} format={(x) => `${x.toFixed(1)}s`} />
          <label className="block text-xs font-medium">Speed<MiniSelect aria-label="Speed" className="mt-1 w-full" value={clip.speed} onChange={(e) => { upd({ speed: Number(e.target.value) }); if (vid.current) vid.current.playbackRate = Number(e.target.value); }}>{[0.25, 0.5, 1, 1.5, 2, 4].map((s) => <option key={s} value={s}>{s}×</option>)}</MiniSelect></label></Section>}
        <Section title="Crop"><div className="flex flex-wrap gap-1.5">{(Object.keys(CROPS) as VideoState["crop"][]).map((k) => <Chip key={k} active={v.crop === k} onClick={() => setV({ ...v, crop: k })}>{CROPS[k].label}</Chip>)}</div></Section>
        <Section title="Filter"><div className="flex flex-wrap gap-1.5"><Chip active={v.filterId === null} onClick={() => setV({ ...v, filterId: null })}>None</Chip>{FILTERS.slice(0, 14).map((f) => <Chip key={f.id} active={v.filterId === f.id} onClick={() => setV({ ...v, filterId: f.id })}>{f.name}</Chip>)}</div></Section>
        <Section title="Text overlays" action={<button type="button" className="text-xs font-extrabold text-brand-text underline decoration-ref-purple decoration-2 underline-offset-4" onClick={addText}><Type className="mr-1 inline h-3 w-3" aria-hidden />Add</button>}>
          {v.texts.map((t) => <div key={t.id} className="space-y-2 rounded-xl border-2 border-line bg-surface p-2.5"><Input label="Text" value={t.text} maxLength={80} onChange={(e) => setV({ ...v, texts: v.texts.map((x) => (x.id === t.id ? { ...x, text: e.target.value.replace(/[<>]/g, "") } : x)) })} /><div className="grid grid-cols-2 gap-2"><Slider label="Start" min={0} max={Math.max(1, total)} step={0.1} value={t.start} onChange={(x) => setV({ ...v, texts: v.texts.map((y) => (y.id === t.id ? { ...y, start: x } : y)) })} format={(x) => `${x.toFixed(1)}s`} /><Slider label="End" min={0} max={Math.max(1, total)} step={0.1} value={t.end} onChange={(x) => setV({ ...v, texts: v.texts.map((y) => (y.id === t.id ? { ...y, end: x } : y)) })} format={(x) => `${x.toFixed(1)}s`} /></div><ColorField label="Colour" value={t.color} onChange={(c) => setV({ ...v, texts: v.texts.map((y) => (y.id === t.id ? { ...y, color: c } : y)) })} /><button type="button" className="text-xs font-bold text-danger" onClick={() => setV({ ...v, texts: v.texts.filter((y) => y.id !== t.id) })}>Remove</button></div>)}</Section>
        <Section title="Music"><button type="button" className={cn(btn, "w-full")} onClick={async () => { const [f] = await pickFiles("audio/mpeg,audio/wav,audio/mp4"); if (f) setV({ ...v, music: { name: f.name, url: URL.createObjectURL(f), volume: 80 } }); }}><Music className="h-4 w-4" aria-hidden />{v.music ? v.music.name : "Add your own track"}</button>{v.music && <Slider label="Volume" min={0} max={100} value={v.music.volume} onChange={(x) => setV({ ...v, music: v.music && { ...v.music, volume: x } })} />}{v.music && <audio ref={aud} src={v.music.url} loop />}</Section>
        <Button className="mt-2 w-full" loading={exporting} disabled={v.clips.length === 0} icon={<Download className="h-4 w-4" />} onClick={() => void exportVideo()}>{exporting ? "Rendering in real time…" : "Export video"}</Button>
        <p className="mt-2 text-[11px] text-muted">Exports run in real time in your browser (WebM). Swap in ffmpeg.wasm via the adapter for MP4.</p>
      </aside>
    </div>
  );
}
