import { BadgeDollarSign, BarChart3, Gift, Lock, Palette, Users } from "lucide-react";
import { BRAND } from "@/config/brand";
import { useSeo } from "@/hooks/useSeo";
import { CheckList, CtaBand, PageHero, Section } from "@/components/marketing/blocks";
import { AffiliateForm, DemoForm } from "@/components/marketing/forms";
import { ButtonLink } from "@/components/ui/button";
import { Card, SectionHeading } from "@/components/ui/misc";

type Perk = { icon: typeof Gift; t: string; b: string };
const Perks = ({ items }: { items: Perk[] }) => (
  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{items.map((p) => <Card key={p.t} className="p-6"><p.icon className="mb-3 h-7 w-7 text-brand-text" aria-hidden /><h3 className="font-bold">{p.t}</h3><p className="mt-1 text-sm text-muted">{p.b}</p></Card>)}</div>
);

export function Creators() {
  useSeo({ title: "Creator program", path: "creators", description: `Join the ${BRAND.name} creator and ambassador program.` });
  return (
    <>
      <PageHero eyebrow="Creator program" title="Create with us. Get rewarded." body="Free Pro, early access and a revenue share on the templates you publish.">
        <ButtonLink to="/signup" size="lg" variant="gradient">Join the program</ButtonLink>
      </PageHero>
      <Section><Perks items={[
        { icon: Gift, t: "Free Pro, forever", b: "Active creators get a complimentary Pro subscription." },
        { icon: Palette, t: "Publish templates", b: "Sell premium templates in our marketplace and keep 70%." },
        { icon: Users, t: "Private community", b: "Weekly office hours with our design team and fellow creators." },
        { icon: BarChart3, t: "Featured placement", b: "Get your work featured in the community gallery and newsletter." },
        { icon: BadgeDollarSign, t: "Paid campaigns", b: "Collaborate on sponsored tutorials and launches." },
        { icon: Lock, t: "Early access", b: "Test new tools months before everyone else." },
      ]} /></Section>
      <Section className="bg-surface-2/60 pt-16"><SectionHeading title="Who it's for" /><div className="mx-auto max-w-xl"><CheckList items={["You publish consistently on at least one platform", "You love sharing your process", "You care about craft and honest feedback"]} /></div></Section>
      <CtaBand />
    </>
  );
}

export function Affiliates() {
  useSeo({ title: "Affiliate program", path: "affiliates", description: `Earn 30% recurring commission by recommending ${BRAND.name}.` });
  return (
    <>
      <PageHero eyebrow="Affiliates" title="Earn 30% recurring commission" body="Recommend the tools you already use. We handle the tracking, you get paid every month." />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
          <div><h2 className="mb-4 font-display text-[clamp(28px,5vw,44px)] font-normal uppercase leading-[1.15] tracking-[-1px]">How it works</h2><ol className="space-y-4">{["Apply — we review within 3 business days.", "Share your link in videos, newsletters and posts.", "Earn 30% of every payment for 12 months. Paid monthly via your preferred method."].map((s, i) => <li key={s} className="flex gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-ref-ink bg-brand text-sm font-extrabold text-brand-fg contrast:border-line">{i + 1}</span><span className="pt-1 text-muted">{s}</span></li>)}</ol>
            <dl className="mt-8 grid grid-cols-3 gap-4 text-center"><div><dt className="text-xs text-muted">Commission</dt><dd className="font-display text-2xl font-normal tracking-[-0.5px]">30%</dd></div><div><dt className="text-xs text-muted">Cookie</dt><dd className="font-display text-2xl font-normal tracking-[-0.5px]">60d</dd></div><div><dt className="text-xs text-muted">Min. payout</dt><dd className="font-display text-2xl font-normal tracking-[-0.5px]">$50</dd></div></dl></div>
          <Card className="p-6 sm:p-8"><h2 className="mb-4 font-sans text-xl font-extrabold leading-tight">Apply now</h2><AffiliateForm /></Card>
        </div>
      </Section>
    </>
  );
}

export function Enterprise() {
  useSeo({ title: "Enterprise & teams", path: "enterprise", description: "Brand-consistent design at scale with roles, approvals and priority support." });
  return (
    <>
      <PageHero eyebrow="Enterprise" title="On-brand design, at team scale" body="Shared brand kits, locked templates, approvals and the controls your security team expects." />
      <Section><Perks items={[
        { icon: Palette, t: "Locked brand kits", b: "Only approved logos, colours and fonts for everyone." },
        { icon: Users, t: "Roles & approvals", b: "Owners, admins, editors and viewers with review workflows." },
        { icon: Lock, t: "SSO & audit logs", b: "SAML SSO, SCIM and exportable activity history (add-on)." },
        { icon: BarChart3, t: "Usage analytics", b: "See which templates and tools your team relies on." },
        { icon: Gift, t: "Onboarding & training", b: "Live workshops and a dedicated success manager." },
        { icon: BadgeDollarSign, t: "Flexible billing", b: "Annual invoicing, PO support and volume pricing." },
      ]} /></Section>
      <Section className="bg-surface-2/60"><div className="mx-auto max-w-2xl"><SectionHeading title="Book a personalised demo" body="Tell us about your team and we'll tailor a walkthrough." /><Card className="p-6 sm:p-8"><DemoForm /></Card></div></Section>
    </>
  );
}
