import { useRef, useState, type CSSProperties } from "react";
import { useNavigate } from "react-router-dom";
import { Compass, X } from "lucide-react";
import { ALL_ARTICLES, FAQ } from "@/content/support";
import { BRAND } from "@/config/brand";
import "./guide.css";

type Page = { name: string; to?: string; items: string[] };
const PAGES: Page[] = [
  { name: "Home", to: "/app", items: ["Create with AI|Describe an image, send it to Gemini, then bring it back to edit.", "Collage|Start a design with a collage layout.", "Video|Open a new video project.", "Edit a photo|Open the editor and add your photo.", "Recent projects|Tap one to keep editing. View all opens Projects.", "Getting started|A checklist you can tick off.", "Templates for you|Suggestions based on your setup choices.", "Coffee seal|An optional tip through Paystack.", "Theme|Light, dark, high contrast or system.", "Your avatar|Profile, plan and log out."] },
  { name: "Projects", to: "/app/projects", items: ["New folder|Make a folder.", "New design|Start a design.", "All / Trash|Switch between your work and deleted work.", "Search and sort|Find a project.", "Grid / list|Change the view.", "Checkboxes|Select projects to duplicate, move or trash.", "Star|Mark a favourite."] },
  { name: "AI Studio", to: "/app/studio", items: ["Tool strip|Choose one of the AI edits.", "Before / after|Drag to compare the example.", "Try it|Open the editor with that tool. Your photo goes to Google only when you send it."] },
  { name: "Assets", to: "/app/assets", items: ["Upload|Add photos, clips or audio up to 25 MB.", "Search and tags|Find files.", "Delete|Remove a file for good."] },
  { name: "Brand kit", to: "/app/brand-kit", items: ["Add colour|Save a brand colour.", "Fonts|Choose heading and body fonts.", "Upload logo|Keep your logo handy."] },
  { name: "Saved templates", to: "/app/templates/saved", items: ["Use|Start a design from the template.", "Remove|Take it off your saved list."] },
  { name: "Settings", to: "/app/settings/profile", items: ["Profile|Change your display name and avatar link.", "Account|Password, theme, shortcut mode and account deletion.", "Your plan|Lumorama is free."] },
  { name: "Editor top bar", items: ["Back arrow|Return to the app.", "Project name|Tap to rename.", "Undo / Redo|Step back or forward.", "View options|Grid, rulers, snapping and safe zones.", "Film / photo|Switch between photo and video mode.", "Export|Download PNG, JPG or WebP.", "Wider screens|Compare, zoom, command palette and shortcuts also appear."] },
  { name: "Editor tools", items: ["Add|Bring in photos.", "Move|Select and arrange layers.", "Adjust|Light, colour, curves and presets.", "Filters|One-tap looks.", "Retouch|Skin, blemishes, teeth and eyes.", "Crop|Crop, rotate and resize.", "Text|Add and style words.", "Stickers|Stickers, shapes, emoji and overlays.", "Draw|Brush, highlighter and eraser.", "Frames|Borders around your design.", "Collage|Multi-photo layouts.", "Backdrop|Remove or change the background.", "Layers|Reorder, hide, lock and mask.", "AI|AI Studio tools and Edit with Gemini.", "Apps|Quick adds and batch edit.", "Activity|History, restore points and comments."] },
  { name: "Video editor", items: ["Clips|Import video.", "Play|Preview the clip.", "Split|Cut at the playhead.", "Remove|Delete the selected clip.", "Trim and speed|Set start, end and speed.", "Crop and filter|Shape and colour the video.", "Text overlays|Add timed captions.", "Music|Add your own track.", "Motion Studio|Transitions, text motion and audio fades.", "Export video|Save a WebM file. Keep the screen on."] },
];
const KB = [
  ...PAGES.flatMap((p) => p.items.map((i) => { const [q, a] = i.split("|"); return { q: `${q} (${p.name})`, a }; })),
  ...FAQ,
  ...ALL_ARTICLES.map((x) => ({ q: x.title, a: `${x.summary} ${x.steps.join(" ")}` })),
];
const SKIP = ["the", "how", "what", "can", "does", "where", "and", "for", "you", "this", "with", "are"];
const search = (text: string) => {
  const words = (text.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []).filter((w) => !SKIP.includes(w));
  return KB.map((e) => ({ e, n: words.filter((w) => `${e.q} ${e.a}`.toLowerCase().includes(w)).length }))
    .filter((x) => words.length && x.n >= Math.ceil(words.length / 2)).sort((a, b) => b.n - a.n).slice(0, 3).map((x) => x.e);
};

export function Guide({ card = false }: { card?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(0);
  const [item, setItem] = useState(0);
  const [text, setText] = useState("");
  const [asked, setAsked] = useState("");
  const here = PAGES[page];
  const [label, about] = here.items[item].split("|");
  const go = (p: number, i = 0) => { setPage((p + PAGES.length) % PAGES.length); setItem(i); };
  const next = () => (item < here.items.length - 1 ? setItem(item + 1) : go(page + 1));
  const back = () => (item > 0 ? setItem(item - 1) : go(page - 1, PAGES[(page - 1 + PAGES.length) % PAGES.length].items.length - 1));
  const close = () => ref.current?.close();
  const hits = asked ? search(asked) : [];
  return (
    <>
      <button type="button" className={card ? "lg-card" : "lg-icon"} aria-label="Open the guide" onClick={() => { setOpen(true); ref.current?.showModal(); }}>
        <Compass className="h-5 w-5" aria-hidden />{card && <span>Take the guided tour of Lumorama</span>}
      </button>
      <dialog ref={ref} className="lg" aria-label="Lumorama guide" onClose={() => setOpen(false)} onKeyDown={(e) => e.stopPropagation()}>
        {open && <div className="lg-in">
          <header><h2 className="font-display">Guide</h2><button type="button" onClick={close} aria-label="Close"><X className="h-6 w-6" /></button></header>
          <div className="lg-scene" aria-hidden>
            <div className="lg-floor" />
            <div className="lg-ring" style={{ transform: `translateZ(-320px) rotateY(${page * -36}deg)` }}>
              {PAGES.map((p, i) => (
                <div key={p.name} className={i === page ? "lg-pane lg-on" : "lg-pane"} style={{ "--a": `${i * 36}deg` } as CSSProperties}>
                  <b>{p.name}</b>
                  <div>{p.items.map((x, n) => <i key={x} className={i === page && n === item ? "lg-lit" : ""} />)}</div>
                </div>
              ))}
            </div>
          </div>
          <section aria-live="polite">
            <small>{here.name} {"\u00b7"} {item + 1} of {here.items.length}</small>
            <h3>{label}</h3>
            <p>{about}</p>
          </section>
          <div className="lg-row">
            <button type="button" onClick={back}>Back</button>
            <button type="button" className="lg-main" onClick={next}>Next</button>
            <button type="button" onClick={() => go(page + 1)}>Skip page</button>
          </div>
          <nav className="lg-chips" aria-label="Jump to page">{PAGES.map((p, i) => <button key={p.name} type="button" aria-pressed={i === page} onClick={() => go(i)}>{p.name}</button>)}</nav>
          {here.to && <button type="button" className="lg-open" onClick={() => { close(); nav(here.to ?? "/app"); }}>Open {here.name}</button>}
          <form onSubmit={(e) => { e.preventDefault(); setAsked(text.trim()); }}>
            <input aria-label="Ask a question" placeholder="Ask a question" value={text} maxLength={200} onChange={(e) => setText(e.target.value)} />
            <button type="submit">Ask</button>
          </form>
          {asked && <div className="lg-answers">
            {hits.map((x) => <p key={x.q}><b>{x.q}</b><br />{x.a}</p>)}
            {!hits.length && <p>The built-in guide has no answer for that.</p>}
            <p>Still stuck?{" "}
              <a href="https://gemini.google.com/app" target="_blank" rel="noopener noreferrer" onClick={() => void navigator.clipboard?.writeText(`About the Lumorama photo and video editor: ${asked}`).catch(() => undefined)}>Ask Gemini (question is copied, paste it there)</a>{" or "}
              <a href={`mailto:${BRAND.supportEmail}?subject=${encodeURIComponent("Lumorama question")}&body=${encodeURIComponent(asked)}`}>email us</a>.
            </p>
          </div>}
        </div>}
      </dialog>
    </>
  );
}
