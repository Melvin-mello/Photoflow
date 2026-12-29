import { img } from "@/config/media";
import { LumoramaFree } from "@/components/marketing/LumoramaFree";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/i18n";
import { adapters } from "@/lib/adapters";
import { useAsync } from "@/hooks/useAsync";
import { ButtonLink } from "@/components/ui/button";
import { Accordion,Card,SectionHeading,Skeleton } from "@/components/ui/misc";
import { BeforeAfter,CheckList,Container,Reveal,Section } from "./blocks";
import { TemplateCard } from "./TemplateCard";
import { FEATURES } from "@/content/features";
import { FAQ } from "@/content/support";
import { cn } from "@/utils/cn";

export function Hero() {
  const { t } = useI18n();
  return (
    <section className="ui-hero relative overflow-hidden">
      <div aria-hidden className="ui-hero-dots pointer-events-none absolute inset-0" />
      <div aria-hidden className="ui-hero-glow pointer-events-none absolute rounded-full" />
      <Container className="relative grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="ui-hero-copy">
          
          <h1 className="ui-hero-title font-display font-normal uppercase"><span className="gradient-text">{t("hero.title")}</span></h1>
          <p className="mt-6 max-w-xl text-[length:var(--ui-lead-size)] font-extrabold leading-[1.35] text-fg">{t("hero.body")}</p>
          <div className="ui-hero-actions mt-8 flex flex-wrap gap-3">
            <ButtonLink to="/signup" size="lg" variant="gradient">{t("hero.cta")} <ArrowRight className="h-5 w-5" aria-hidden /></ButtonLink>
            <ButtonLink to="/templates" size="lg" variant="outline">{t("hero.cta2")}</ButtonLink>
          </div>
          
        </div>
        <div className="mx-auto w-full max-w-md animate-float [animation-duration:8s]">
          <BeforeAfter src={img("lumora-hero-before-after", 900, 1125)} alt="Sample photo shown before and after a filter" afterFilter="saturate(1.35) contrast(1.12) brightness(1.06) sepia(0.12)" />
        </div>
      </Container>
    </section>
  );
}



export function FeatureGrid() {
  return (
    <Section className="lc-section-features">
      <SectionHeading eyebrow="Everything in one tab" title="A full studio, minus the learning curve" body="Powerful where it counts, simple everywhere else." />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((f, i) => (
          <Reveal key={f.slug} delay={i * 0.04}>
            <Link to={`/features/${f.slug}`} className="group block h-full">
              <Card className="lc-glass-feature h-full p-6 transition group-hover:-translate-y-1 group-hover:shadow-lift">
                <span className={cn("mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl border-[3px] border-ref-ink text-ref-ink shadow-soft", f.hue)}><f.icon className="h-6 w-6" aria-hidden /></span>
                <h3 className="font-display text-lg font-normal uppercase leading-[1.15] tracking-[-0.5px]">{f.title}</h3>
                <p className="mt-1 text-sm font-medium leading-[1.6] text-muted">{f.short}</p>
                <p className="mt-4 inline-flex items-center gap-1 text-sm font-extrabold uppercase tracking-[1px] text-brand-text">Explore <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden /></p>
              </Card>
            </Link>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

export function TemplateCarousel() {
  const { data, loading } = useAsync(() => adapters.templates.list({ limit: 12, sort: "popular" }), []);
  return (
    <Section className="bg-surface-2/60">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div><p className="mb-2 text-sm font-extrabold uppercase tracking-[1px] text-brand-text">Templates</p><h2 className="font-display text-[length:var(--ui-section-size)] font-normal uppercase leading-[1.1] tracking-[-1px]">Start from something beautiful</h2></div>
        <ButtonLink to="/templates" variant="outline">Browse all 160+ <ArrowRight className="h-4 w-4" aria-hidden /></ButtonLink>
      </div>
      <div className="no-scrollbar -mx-4 flex gap-5 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6">
        {loading || !data
          ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="aspect-[4/5] w-56 shrink-0" />)
          : data.items.map((t) => <div key={t.slug} className="w-56 shrink-0"><TemplateCard t={t} width={224} /></div>)}
      </div>
    </Section>
  );
}

export function EditorTeaser() {
  return (
    <Section>
      <div className="grid items-center gap-10 lg:grid-cols-2">
        <div>
          <p className="mb-2 text-sm font-extrabold uppercase tracking-[1px] text-brand-text">The editor</p>
          <h2 className="font-display text-[length:var(--ui-section-size)] font-normal uppercase leading-[1.1] tracking-[-1px]">Fast on a phone. Fierce on a desktop.</h2>
          <p className="mt-4 text-[length:var(--ui-copy-size)] leading-[1.6] text-fg">Layers, masks, curves, a command palette and 100-step history — with a bottom-sheet toolbar that feels native on mobile.</p>
          <div className="mt-6"><CheckList items={["Live filters with hold-to-compare", "Smart guides, snapping and rulers", "Magic Resize to 12 formats in one click", "Auto-save and offline editing (PWA)"]} /></div>
          <ButtonLink to="/signup" className="mt-8" size="lg">Open the editor</ButtonLink>
        </div>
        <Card className="overflow-hidden border-ref-ink bg-ref-dark p-0 text-white shadow-lift contrast:border-white contrast:bg-black" aria-hidden>
          <div className="flex items-center gap-2 border-b-2 border-ref-ink bg-[color:var(--ref-dark-panel)] px-4 py-3 contrast:bg-black contrast:border-white"><span className="h-3 w-3 rounded-full bg-ref-pink" /><span className="h-3 w-3 rounded-full bg-ref-yellow" /><span className="h-3 w-3 rounded-full bg-ref-green" /><span className="ml-3 text-xs font-bold text-[color:var(--ref-dark-text)] contrast:text-white">Summer launch · 1080×1920</span></div>
          <div className="grid grid-cols-[56px_1fr_150px] sm:grid-cols-[56px_1fr_190px]">
            <div className="space-y-2 border-r-2 border-ref-ink p-2 contrast:border-white">{Array.from({ length: 7 }, (_, i) => <div key={i} className={cn("h-9 rounded-xl", i === 1 ? "bg-brand" : "bg-[color:var(--ref-dark-raised)] contrast:bg-white/20")} />)}</div>
            <div className="flex items-center justify-center bg-[color:var(--ref-dark-inset)] p-5 contrast:bg-black"><img src={img("editor-teaser", 400, 500)} alt="" className="aspect-[4/5] w-full max-w-[220px] rounded-xl object-cover shadow-lift" loading="lazy" /></div>
            <div className="space-y-3 p-3">{["Exposure", "Contrast", "Warmth", "Vibrance", "Grain"].map((l, i) => <div key={l}><div className="mb-1 flex justify-between text-[10px] font-semibold text-[color:var(--ref-dark-text)] contrast:text-white"><span>{l}</span><span>{[24, 12, 8, 30, 5][i]}</span></div><div className="h-1 rounded-full bg-[color:var(--ref-dark-border)] contrast:bg-white"><div className="h-1 rounded-full bg-brand" style={{ width: `${40 + i * 9}%` }} /></div></div>)}</div>
          </div>
        </Card>
      </div>
    </Section>
  );
}



export function PricingTeaser() {
  return (
    <Section className="lc-section-pricing">
      <SectionHeading
        eyebrow="Pricing"
        title="One plan. Zero cost."
      />
      <LumoramaFree compact />
    </Section>
  );
}

export function FaqSection() {
  return (
    <Section className="lc-section-faq pt-0">
      <SectionHeading eyebrow="FAQ" title="Questions, answered" />
      <div className="mx-auto max-w-3xl"><Accordion items={FAQ.slice(0, 6).map((f) => ({ q: f.q, a: f.a }))} /></div>
      <p className="mt-6 text-center text-sm"><Link className="font-extrabold text-fg underline decoration-ref-purple decoration-[3px] underline-offset-[5px] hover:decoration-ref-pink" to="/faq">See all questions</Link></p>
    </Section>
  );
}
