import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Check } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/utils/cn";

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-7xl px-4 sm:px-6", className)}>{children}</div>;
}

export function PageHero({ eyebrow, title, body, children }: { eyebrow?: string; title: ReactNode; body?: string; children?: ReactNode }) {
  return (
    <section className="ui-hero relative overflow-hidden border-b-2 border-line">
      <div aria-hidden className="ui-hero-glow pointer-events-none absolute rounded-full" />
      <Container className="relative py-16 text-center sm:py-24">
        {eyebrow && <p className="mb-3 text-sm font-extrabold uppercase tracking-[1px] text-brand-text">{eyebrow}</p>}
        <h1 className="mx-auto max-w-3xl font-display text-[length:var(--ui-heading-size)] font-normal uppercase leading-[0.98] tracking-[-1px] [overflow-wrap:anywhere]">{title}</h1>
        {body && <p className="mx-auto mt-5 max-w-2xl font-sans text-[length:var(--ui-copy-size)] font-normal leading-[1.6] text-fg">{body}</p>}
        {children && <div className="mt-8 flex flex-wrap justify-center gap-3">{children}</div>}
      </Container>
    </section>
  );
}

export function Section({ className, children, id }: { className?: string; children: ReactNode; id?: string }) {
  return <section id={id} className={cn("py-16 sm:py-24", className)}><Container>{children}</Container></section>;
}

export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} initial={reduce ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.div>
  );
}

export function CtaBand({ title = "Your next post is one tab away.", body = "Start free — no credit card, no download.", cta = "Start editing free", to = "/signup" }: { title?: string; body?: string; cta?: string; to?: string }) {
  return (
    <Section className="pt-0">
      <div className="ui-cta-surface relative overflow-hidden px-6 py-14 text-center sm:px-12 sm:py-20">
        <div aria-hidden className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-white/25 blur-2xl" />
        <h2 className="mx-auto max-w-2xl font-display text-[clamp(30px,5.5vw,52px)] font-normal uppercase leading-[1.1] tracking-[-1px] [overflow-wrap:anywhere]">{title}</h2>
        <p className="mx-auto mt-4 max-w-xl text-[clamp(18px,2.6vw,24px)] font-extrabold leading-[1.4]">{body}</p>
        <ButtonLink to={to} size="lg" variant="secondary" className="mt-8">{cta}</ButtonLink>
      </div>
    </Section>
  );
}

export function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map((i) => (
        <li key={i} className="flex gap-2.5 text-sm font-semibold leading-[1.6]"><Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />{i}</li>
      ))}
    </ul>
  );
}

/** Draggable + keyboard accessible before/after slider that gently auto-sweeps until used. */
export function BeforeAfter({ src, alt, afterFilter }: { src: string; alt: string; afterFilter: string }) {
  const [pos, setPos] = useState(50);
  const [touched, setTouched] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (touched || reduce) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      setPos(50 + Math.sin((t - t0) / 1200) * 32);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [touched, reduce]);

  const move = (clientX: number) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    setTouched(true);
    setPos(Math.max(0, Math.min(100, ((clientX - r.left) / r.width) * 100)));
  };

  return (
    <div
      ref={box}
      className="relative aspect-[4/5] w-full touch-none select-none overflow-hidden rounded-3xl border-[3px] border-line bg-surface-2 shadow-lift"
      onPointerDown={(e) => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); move(e.clientX); }}
      onPointerMove={(e) => e.buttons === 1 && move(e.clientX)}
    >
      <img src={src} alt={alt} className="absolute inset-0 h-full w-full object-cover" style={{ filter: afterFilter }} draggable={false} />
      <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <img src={src} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover" style={{ filter: "grayscale(0.55) brightness(0.88) contrast(0.9)" }} draggable={false} />
      </div>
      <span className="absolute left-3 top-3 rounded-full border-2 border-ref-ink bg-white px-3 py-1 text-xs font-extrabold uppercase tracking-[1px] text-ref-ink shadow-soft">Before</span>
      <span className="absolute right-3 top-3 rounded-full border-2 border-ref-ink bg-ref-green px-3 py-1 text-xs font-extrabold uppercase tracking-[1px] text-ref-ink shadow-soft">After</span>
      <div className="absolute inset-y-0 w-0.5 bg-white ring-1 ring-ref-ink" style={{ left: `${pos}%` }}>
        <span className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[3px] border-ref-ink bg-ref-pink text-xs font-extrabold text-ref-ink shadow-soft">↔</span>
      </div>
      <input type="range" min={0} max={100} value={Math.round(pos)} aria-label="Compare before and after" onChange={(e) => { setTouched(true); setPos(Number(e.target.value)); }} className="absolute inset-x-4 bottom-3 opacity-0 focus-visible:opacity-100" />
    </div>
  );
}
