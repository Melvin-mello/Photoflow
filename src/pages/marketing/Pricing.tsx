import { useState } from "react";
import { Check, Minus } from "lucide-react";
import { BRAND } from "@/config/brand";
import { adapters } from "@/lib/adapters";
import { useAsync } from "@/hooks/useAsync";
import { useSeo } from "@/hooks/useSeo";
import { CheckList, CtaBand, PageHero, Section } from "@/components/marketing/blocks";
import { ButtonLink } from "@/components/ui/button";
import { Accordion, Badge, Card, SectionHeading, Skeleton } from "@/components/ui/misc";
import { PRICING_FAQ } from "@/content/support";
import { cn } from "@/utils/cn";

const ROWS: [string, boolean | string, boolean | string, boolean | string][] = [
  ["Photo editor & 48 filters", true, true, true],
  ["Collage maker (110+ layouts)", true, true, true],
  ["Cloud projects", "5", "Unlimited", "Unlimited"],
  ["Export scale", "2×", "4×", "4×"],
  ["Premium templates & stickers", false, true, true],
  ["Retouch tools & background remover", false, true, true],
  ["Magic Resize & batch ZIP export", false, true, true],
  ["AI assistant & upscaler", false, true, true],
  ["Content calendar & feed planner", false, true, true],
  ["Shared brand kit & locked templates", false, false, true],
  ["Comments, roles & permissions", false, false, true],
  ["Seats", "1", "1", "5 included"],
  ["Support", "Community", "Email", "Priority"],
];

const cell = (v: boolean | string) => (typeof v === "string" ? <span className="text-sm font-semibold">{v}</span> : v ? <><Check className="mx-auto h-5 w-5 text-success" aria-hidden /><span className="sr-only">Included</span></> : <><Minus className="mx-auto h-5 w-5 text-muted" aria-hidden /><span className="sr-only">Not included</span></>);

export default function Pricing() {
  const [yearly, setYearly] = useState(true);
  const { data: plans, loading } = useAsync(() => adapters.billing.listPlans(), []);
  useSeo({
    title: "Pricing", path: "pricing", description: "Start free. Upgrade to Pro for premium tools, or Team for brand-consistent collaboration.",
    jsonLd: plans ? { "@context": "https://schema.org", "@type": "Product", name: `${BRAND.name} Pro`, offers: plans.map((p) => ({ "@type": "Offer", name: p.name, price: yearly ? (p.yearly / 12).toFixed(2) : p.monthly, priceCurrency: "USD" })) } : undefined,
  });
  return (
    <>
      <PageHero eyebrow="Pricing" title="Simple pricing, serious tools" body="Start free. Upgrade when you want more power. Cancel any time.">
        <div role="group" aria-label="Billing period" className="inline-flex rounded-full bg-surface-2 p-1">
          {[false, true].map((y) => (
            <button key={String(y)} type="button" aria-pressed={yearly === y} onClick={() => setYearly(y)} className={cn("rounded-full px-5 py-2 text-sm font-semibold transition", yearly === y ? "bg-surface shadow-soft border-2 border-line" : "text-muted")}>
              {y ? "Yearly" : "Monthly"} {y && <Badge tone="success" className="ml-1">Save 33%</Badge>}
            </button>
          ))}
        </div>
      </PageHero>
      <Section>
        {loading || !plans ? <Skeleton className="h-96" /> : (
          <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-3">
            {plans.map((p) => {
              const price = yearly ? p.yearly / 12 : p.monthly;
              return (
                <Card key={p.id} className={cn("relative flex flex-col p-7", p.highlight && "border-[3px] border-ref-ink bg-surface shadow-lift contrast:border-line")}>
                  {p.highlight && <Badge className="absolute -top-3 left-7 bg-brand text-brand-fg">Most popular</Badge>}
                  <h2 className="text-xl font-bold">{p.name}</h2>
                  <p className="mt-1 text-sm text-muted">{p.tagline}</p>
                  <p className="mt-5 font-display text-5xl font-normal uppercase tracking-[-1.5px]">${Number.isInteger(price) ? price : price.toFixed(2)}<span className="text-base font-medium text-muted"> /mo</span></p>
                  <p className="mb-5 h-5 text-xs text-muted">{p.monthly === 0 ? "Free forever" : yearly ? `Billed $${p.yearly} yearly` : "Billed monthly"}</p>
                  <ButtonLink to={p.id === "free" ? "/signup" : `/signup?plan=${p.id}`} variant={p.highlight ? "gradient" : "outline"} className="mb-6 w-full">{p.cta}</ButtonLink>
                  <CheckList items={p.features} />
                </Card>
              );
            })}
          </div>
        )}
        <p className="mt-6 text-center text-sm text-muted">Students, teachers and non-profits get 50% off. <a className="font-semibold text-brand underline" href="#/contact">Ask us</a>.</p>
      </Section>
      <Section className="bg-surface-2/60">
        <SectionHeading title="Compare plans" />
        <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
          <table className="w-full min-w-[640px] text-left">
            <caption className="sr-only">Feature comparison between Free, Pro and Team plans</caption>
            <thead><tr className="border-b border-line"><th scope="col" className="p-4 text-sm font-semibold text-muted">Feature</th>{["Free", "Pro", "Team"].map((n) => <th key={n} scope="col" className="p-4 text-center text-sm font-bold">{n}</th>)}</tr></thead>
            <tbody>{ROWS.map(([label, a, b, c]) => <tr key={label} className="border-b border-line last:border-0"><th scope="row" className="p-4 text-sm font-medium">{label}</th><td className="p-4 text-center">{cell(a)}</td><td className="p-4 text-center">{cell(b)}</td><td className="p-4 text-center">{cell(c)}</td></tr>)}</tbody>
          </table>
        </div>
      </Section>
      <Section>
        <SectionHeading title="Pricing FAQ" />
        <div className="mx-auto max-w-3xl"><Accordion items={PRICING_FAQ.map((f) => ({ q: f.q, a: f.a }))} /></div>
      </Section>
      <CtaBand />
    </>
  );
}
