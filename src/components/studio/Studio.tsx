import { useEffect, useState, type CSSProperties } from "react";
import { useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { AI_TOOLS } from "@/lib/editor/aiStudioTools";
import { ButtonLink } from "@/components/ui/button";
import { Reveal, Section } from "@/components/marketing/blocks";
import "./studio.css";

const TONES = ["#ff4d9d", "#f5a800", "#a0e820", "#ff8a00", "#b7a4ff"];
const tone = (i: number) => ({ "--tone": TONES[i % TONES.length] }) as CSSProperties;
const pic = (id: string, side: "before" | "after") => `./ai/${id}-${side}.jpg`;

function Sweep({ id, name }: { id: string; name: string }) {
  const [pos, setPos] = useState(50);
  const [touched, setTouched] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (touched || reduce) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setPos(50 + Math.sin((now - start) / 1100) * 38);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [touched, reduce]);

  return (
    <div className="st-sweep">
      <img src={pic(id, "after")} alt={`${name}: after`} />
      <img src={pic(id, "before")} alt={`${name}: before`} style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }} />
      <i style={{ left: `${pos}%` }} aria-hidden />
      <b className="st-tag st-tag-before">Before</b>
      <b className="st-tag st-tag-after">After</b>
      <input type="range" min={0} max={100} value={Math.round(pos)} aria-label={`Compare ${name} before and after`}
        onChange={e => { setTouched(true); setPos(Number(e.target.value)); }} />
    </div>
  );
}

export function StudioStage() {
  const [index, setIndex] = useState(0);
  const tool = AI_TOOLS[index];
  const Icon = tool.icon;
  return (
    <div className="st" style={tone(index)}>
      <header className="st-head">
        <h1>AI <em>Studio</em></h1>
        <p>Watch it change. Then make it yours.</p>
      </header>
      <section className="st-stage" aria-label={tool.name}>
        <span className="st-count" aria-hidden>{String(index + 1).padStart(2, "0")}</span>
        <div className="st-frame">
          <Sweep key={tool.id} id={tool.id} name={tool.name} />
          <span className="st-sticker" aria-hidden><Icon size={28} /></span>
        </div>
        <h2>{tool.name}</h2>
        <p className="st-line">{tool.line}</p>
        <ButtonLink to={`/app/editor/new?ai=${tool.id}`} size="lg" variant="secondary">
          Try it <ArrowRight className="h-5 w-5" aria-hidden />
        </ButtonLink>
      </section>
      <nav className="st-film no-scrollbar" aria-label="Choose a tool">
        {AI_TOOLS.map((t, i) => (
          <button type="button" key={t.id} style={tone(i)} aria-pressed={i === index} onClick={() => setIndex(i)}>
            <img src={pic(t.id, "after")} alt="" loading="lazy" />
            <span>{t.name}</span>
          </button>
        ))}
      </nav>
      <ol className="st-tickets">
        {["Add your photo", "Send it to Gemini", "Bring it back"].map((step, i) => (
          <li key={step} style={tone(i)}><strong>{i + 1}</strong>{step}</li>
        ))}
      </ol>
      <p className="st-small">Examples were made with Gemini. Results vary. Your photo goes to Google, under Google's terms.</p>
    </div>
  );
}

export function AIShowcase() {
  return (
    <Section className="st-show">
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <Reveal>
          <p className="mb-2 text-sm font-extrabold uppercase tracking-[1px] text-brand-text">AI Studio</p>
          <h2 className="st-show-title">One photo. <em>Eleven</em> transformations.</h2>
          <p className="mt-4 text-[length:var(--ui-copy-size)] leading-[1.6] text-fg">
            Erase, restore, relight and repaint. Lumorama writes the instructions, you finish it in the Gemini app, then bring it back.
          </p>
          <ButtonLink to="/app/studio" size="lg" variant="gradient" className="mt-7">
            Enter the studio <ArrowRight className="h-5 w-5" aria-hidden />
          </ButtonLink>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="st-frame">
            <Sweep id="restore" name="Restore" />
          </div>
          <p className="st-small">Example made with Gemini. Results vary.</p>
        </Reveal>
      </div>
      <div className="st-fan">
        {["new-bg", "art", "colorize"].map((id, i) => {
          const tool = AI_TOOLS.find(t => t.id === id);
          return (
            <figure key={id} style={tone(i)}>
              <img src={pic(id, "after")} alt={`${tool?.name} example`} loading="lazy" />
              <figcaption>{tool?.name}</figcaption>
            </figure>
          );
        })}
      </div>
      <div className="st-ribbon" aria-hidden>
        <div className="animate-marquee">
          {[...AI_TOOLS, ...AI_TOOLS].map((t, i) => <span key={`${t.id}-${i}`}>{t.name} ✦</span>)}
        </div>
      </div>
    </Section>
  );
}
