import { Link } from "react-router-dom";
import { ArrowRight, Quote, Star } from "lucide-react";
import { img } from "@/config/media";
import { useI18n } from "@/i18n";
import { adapters } from "@/lib/adapters";
import type { Plan } from "@/lib/adapters/types";
import { useAsync } from "@/hooks/useAsync";
import { ButtonLink } from "@/components/ui/button";
import { Accordion, Card, SectionHeading, Skeleton } from "@/components/ui/misc";
import { BeforeAfter, CheckList, Container, Reveal, Section } from "./blocks";
import { TemplateCard } from "./TemplateCard";
import { FEATURES } from "@/content/features";
import { FAQ } from "@/content/support";
import { LOGOS, TESTIMONIALS } from "@/content/company";
import { cn } from "@/utils/cn";

export function Hero() {
  const { t } = useI18n();
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute -left-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-accent/20 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -right-32 top-20 h-[30rem] w-[30rem] rounded-full bg-brand/20 blur-3xl" />
      <Container className="relative grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-1.5 text-sm font-semibold text-muted">
            <span className="h-2 w-2 rounded-full bg-success" aria-hidden /> {t("hero.eyebrow")}
          </p>
          <h1 className="text-5xl font-extrabold leading-[1.02] sm:text-7xl"><span className="gradient-text">{t("hero.title")}</span></h1>
          <p className="mt-6 max-w-xl text-lg text-muted sm:text-xl">{t("hero.body")}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink to="/signup" size="lg" variant="gradient">{t("hero.cta")} <ArrowRight className="h-5 w-5" aria-hidden /></ButtonLink>
            <ButtonLink to="/templates" size="lg" variant="outline">{t("hero.cta2")}</ButtonLink>
          </div>
          <div className="mt-8 flex items-center gap-3 text-sm text-muted">
            <span className="flex" aria-hidden>{Array.from({ length: 5 }, (_, i) => <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />)}</span>
            Rated 4.8 by 120k+ creators <span className="text-xs">(sample figure)</span>
          </div>
        </div>
        <div className="mx-auto w-full max-w-md animate-float [animation-duration:8s]">
          <BeforeAfter src={img("lumora-hero-before-after", 900, 1125)} alt="Landscape photo shown before and after editing" afterFilter="saturate(1.35) contrast(1.12) brightness(1.06) sepia(0.12)" />
        </div>
      </Container>
    </section>
  );
}

export function SocialProof() {
  const row = [...LOGOS, ...LOGOS];
  return (
    <section aria-label="Trusted by" className="border-y border-line bg-surface py-8">
      <p className="mb-5 text-center text-sm font-semibold text-muted">Loved by creators and teams at (sample brands)</p>
      <div className="overflow-hidden" aria-hidden>
        <div className="flex w-max animate-marquee gap-12">
          {row.map((l, i) => <span key={i} className="font-display text-2xl font-extrabold text-muted/70">{l}</span>)}
        </div>
      </div>
      <Container className="mt-8 grid grid-cols-2 gap-6 text-center sm:grid-cols-4">
        {[["4.2M", "creators"], ["38M", "designs made"], ["190", "countries"], ["4.8★", "average rating"]].map(([v, l]) => (
          <div key={l}><p className="font-display text-3xl font-extrabold">{v}</p><p className="text-sm text-muted">{l}</p></div>
        ))}
      </Container>
    </section>
  );
}

export function FeatureGrid() {
  return (
    <Section>
      <SectionHeading eyebrow="Everything in one tab" title="A full studio, minus the learning curve" body="Powerful where it counts, simple everywhere else." />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((f, i) => (
          <Reveal key={f.slug} delay={i * 0.04}>
            <Link to={`/features/${f.slug}`} className="group block h-full">
              <Card className="h-full p-6 transition group-hover:-translate-y-1 group-hover:shadow-lift">
                <span className={cn("mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br text-white", f.hue)}><f.icon className="h-6 w-6" aria-hidden /></span>
                <h3 className="text-lg font-bold">{f.title}</h3>
                <p className="mt-1 text-sm text-muted">{f.short}</p>
                <p className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand">Explore <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden /></p>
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
        <div><p className="mb-2 text-sm font-bold uppercase tracking-widest text-brand">Templates</p><h2 className="text-3xl font-bold sm:text-4xl">Start from something beautiful</h2></div>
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
          <p className="mb-2 text-sm font-bold uppercase tracking-widest text-brand">The editor</p>
          <h2 className="text-3xl font-bold sm:text-5xl">Fast on a phone. Fierce on a desktop.</h2>
          <p className="mt-4 text-lg text-muted">Layers, masks, curves, a command palette and 100-step history — with a bottom-sheet toolbar that feels native on mobile.</p>
          <div className="mt-6"><CheckList items={["Live filters with hold-to-compare", "Smart guides, snapping and rulers", "Magic Resize to 12 formats in one click", "Auto-save and offline editing (PWA)"]} /></div>
          <ButtonLink to="/signup" className="mt-8" size="lg">Open the editor</ButtonLink>
        </div>
        <Card className="overflow-hidden p-0 shadow-lift" aria-hidden>
          <div className="flex items-center gap-2 border-b border-line bg-surface-2 px-4 py-3"><span className="h-3 w-3 rounded-full bg-danger" /><span className="h-3 w-3 rounded-full bg-warning" /><span className="h-3 w-3 rounded-full bg-success" /><span className="ml-3 text-xs text-muted">Summer launch · 1080×1920</span></div>
          <div className="grid grid-cols-[56px_1fr_150px] sm:grid-cols-[56px_1fr_190px]">
            <div className="space-y-2 border-r border-line p-2">{Array.from({ length: 7 }, (_, i) => <div key={i} className={cn("h-9 rounded-xl", i === 1 ? "bg-brand" : "bg-surface-2")} />)}</div>
            <div className="flex items-center justify-center bg-surface-2 p-5"><img src={img("editor-teaser", 400, 500)} alt="" className="aspect-[4/5] w-full max-w-[220px] rounded-xl object-cover shadow-lift" loading="lazy" /></div>
            <div className="space-y-3 p-3">{["Exposure", "Contrast", "Warmth", "Vibrance", "Grain"].map((l, i) => <div key={l}><div className="mb-1 flex justify-between text-[10px] text-muted"><span>{l}</span><span>{[24, 12, 8, 30, 5][i]}</span></div><div className="h-1 rounded-full bg-line"><div className="h-1 rounded-full bg-brand" style={{ width: `${40 + i * 9}%` }} /></div></div>)}</div>
          </div>
        </Card>
      </div>
    </Section>
  );
}

export function Testimonials() {
  return (
    <Section className="bg-surface-2/60">
      <SectionHeading eyebrow="Creators say" title="Made for people who post" />
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {TESTIMONIALS.map((t) => (
          <Card key={t.name} className="p-6">
            <Quote className="mb-3 h-6 w-6 text-brand" aria-hidden />
            <blockquote className="text-base">{t.quote}</blockquote>
            <figcaption className="mt-5 flex items-center gap-3"><img src={t.avatar} alt="" width={40} height={40} className="h-10 w-10 rounded-full" loading="lazy" /><span><span className="block text-sm font-bold">{t.name}</span><span className="block text-xs text-muted">{t.role}</span></span></figcaption>
          </Card>
        ))}
      </div>
      <p className="mt-4 text-center text-xs text-muted">Sample testimonials from fictional people.</p>
    </Section>
  );
}

export function PricingTeaser({ plans }: { plans: Plan[] }) {
  return (
    <Section>
      <SectionHeading eyebrow="Pricing" title="Free forever. Pro when you're ready." />
      <div className="mx-auto grid max-w-5xl gap-5 md:grid-cols-3">
        {plans.map((p) => (
          <Card key={p.id} className={cn("p-6", p.highlight && "border-brand shadow-lift")}>
            <h3 className="text-lg font-bold">{p.name}</h3>
            <p className="mt-2 font-display text-4xl font-extrabold">${p.monthly}<span className="text-base font-medium text-muted">/mo</span></p>
            <p className="mt-2 text-sm text-muted">{p.tagline}</p>
            <ButtonLink to="/pricing" variant={p.highlight ? "gradient" : "outline"} className="mt-5 w-full">{p.cta}</ButtonLink>
          </Card>
        ))}
      </div>
    </Section>
  );
}

export function FaqSection() {
  return (
    <Section className="pt-0">
      <SectionHeading eyebrow="FAQ" title="Questions, answered" />
      <div className="mx-auto max-w-3xl"><Accordion items={FAQ.slice(0, 6).map((f) => ({ q: f.q, a: f.a }))} /></div>
      <p className="mt-6 text-center text-sm"><Link className="font-semibold text-brand underline" to="/faq">See all questions</Link></p>
    </Section>
  );
}
