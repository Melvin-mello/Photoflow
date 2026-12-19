import { Download, Heart, MapPin, Rocket, Shield, Users } from "lucide-react";
import { BRAND } from "@/config/brand";
import { img } from "@/config/media";
import { useSeo } from "@/hooks/useSeo";
import { CtaBand, PageHero, Section } from "@/components/marketing/blocks";
import { ContactForm } from "@/components/marketing/forms";
import { LogoMark } from "@/components/Logo";
import { ButtonLink } from "@/components/ui/button";
import { Badge, Card, SectionHeading } from "@/components/ui/misc";
import { JOBS, PRESS_COVERAGE, PRESS_FACTS } from "@/content/company";

export function About() {
  useSeo({ title: "About", path: "about", description: `The story, values and people behind ${BRAND.name}.` });
  const values = [
    { icon: Heart, t: "Craft over clutter", b: "We obsess over the small details so your work can shine." },
    { icon: Shield, t: "Privacy by design", b: "Edits happen on your device. Your photos are yours." },
    { icon: Users, t: "Everyone creates", b: "Accessible, affordable and delightful for first-timers and pros alike." },
    { icon: Rocket, t: "Ship, learn, repeat", b: "Small teams, fast loops, and a public roadmap." },
  ];
  return (
    <>
      <PageHero eyebrow="About us" title="We're building the friendliest creative studio on the web" body={`${BRAND.name} started in 2021 when two designers got tired of juggling five apps to post one photo.`} />
      <Section>
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <img src={img("about-team", 1000, 720)} alt="The team gathered around a table, reviewing prints" className="aspect-[25/18] w-full rounded-3xl border-[3px] border-line object-cover shadow-lift" loading="lazy" />
          <div className="space-y-4 text-lg text-muted"><p>Today, 64 of us across 14 countries ship a faster, more capable editor every month — and give most of it away for free.</p><p>We believe great design tools should be as easy as sending a text, and as deep as you want them to be.</p></div>
        </div>
      </Section>
      <Section className="bg-surface-2/60">
        <SectionHeading title="What we believe" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{values.map((v) => <Card key={v.t} className="p-6"><v.icon className="mb-3 h-7 w-7 text-brand" aria-hidden /><h3 className="font-bold">{v.t}</h3><p className="mt-1 text-sm text-muted">{v.b}</p></Card>)}</div>
      </Section>
      <CtaBand title="Come build with us" body="We're hiring across engineering, design and community." cta="See open roles" to="/careers" />
    </>
  );
}

export function Careers() {
  useSeo({ title: "Careers", path: "careers", description: `Open roles at ${BRAND.name}.` });
  return (
    <>
      <PageHero eyebrow="Careers" title="Make creative tools people love" body="Remote-first, calm schedules, and a team that cares about craft." />
      <Section>
        <ul className="mx-auto max-w-3xl space-y-4">
          {JOBS.map((j) => (
            <li key={j.id}>
              <Card className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
                <div><h2 className="text-lg font-bold">{j.title}</h2><p className="mt-1 text-sm text-muted">{j.blurb}</p><p className="mt-3 flex flex-wrap gap-2"><Badge>{j.team}</Badge><Badge tone="neutral"><MapPin className="h-3 w-3" aria-hidden /> {j.location}</Badge><Badge tone="neutral">{j.type}</Badge></p></div>
                <ButtonLink to={`/contact`} variant="outline" external={false}>Apply</ButtonLink>
              </Card>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-center text-sm text-muted">Don't see your role? Email <a className="font-semibold text-brand underline" href={`mailto:jobs@${BRAND.domain}`}>jobs@{BRAND.domain}</a>.</p>
      </Section>
    </>
  );
}

export function Press() {
  useSeo({ title: "Press kit", path: "press", description: `Logos, brand colours and company facts for ${BRAND.name}.` });
  const colors = [["Violet", "#5b3df5"], ["Orchid", "#b13fe0"], ["Coral", "#ff4f8b"], ["Ink", "#14121f"], ["Paper", "#fbfaf8"]];
  const saveSvg = (dark: boolean) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="80" viewBox="0 0 320 80"><rect width="80" height="80" rx="22" fill="#5b3df5"/><circle cx="40" cy="40" r="15" fill="none" stroke="#fff" stroke-width="7"/><text x="100" y="54" font-family="Arial,sans-serif" font-weight="800" font-size="42" fill="${dark ? "#fff" : "#14121f"}">${BRAND.name}</text></svg>`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    a.download = `${BRAND.name.toLowerCase()}-logo-${dark ? "dark" : "light"}.svg`;
    a.click();
  };
  return (
    <>
      <PageHero eyebrow="Press" title="Press kit" body="Everything you need to write about us.">
        <ButtonLink to="/contact" variant="outline" size="lg">Contact press team</ButtonLink>
      </PageHero>
      <Section>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-8"><h2 className="mb-4 text-xl font-bold">Logo</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex h-28 items-center justify-center rounded-2xl bg-white"><span className="flex items-center gap-2 font-display text-2xl font-extrabold text-[#14121f]"><LogoMark />{BRAND.name}</span></div>
              <div className="flex h-28 items-center justify-center rounded-2xl bg-[#14121f]"><span className="flex items-center gap-2 font-display text-2xl font-extrabold text-white"><LogoMark />{BRAND.name}</span></div>
            </div>
            <div className="mt-4 flex gap-2"><ButtonLink to="#" variant="outline" size="sm" icon={<Download className="h-4 w-4" />} onClick={(e) => { e.preventDefault(); saveSvg(false); }}>Light SVG</ButtonLink><ButtonLink to="#" variant="outline" size="sm" icon={<Download className="h-4 w-4" />} onClick={(e) => { e.preventDefault(); saveSvg(true); }}>Dark SVG</ButtonLink></div>
          </Card>
          <Card className="p-8"><h2 className="mb-4 text-xl font-bold">Brand colours</h2><ul className="grid grid-cols-5 gap-3">{colors.map(([n, c]) => <li key={c}><div className="h-16 rounded-xl border border-line" style={{ background: c }} /><p className="mt-1 text-xs font-semibold">{n}</p><p className="text-xs text-muted">{c}</p></li>)}</ul></Card>
          <Card className="p-8"><h2 className="mb-4 text-xl font-bold">Company facts</h2><dl className="space-y-2">{PRESS_FACTS.map(([k, v]) => <div key={k} className="flex justify-between border-b border-line pb-2 text-sm"><dt className="text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl></Card>
          <Card className="p-8"><h2 className="mb-4 text-xl font-bold">In the news (samples)</h2><ul className="space-y-3">{PRESS_COVERAGE.map((c) => <li key={c.title}><p className="text-sm font-semibold">{c.title}</p><p className="text-xs text-muted">{c.outlet} · {c.date}</p></li>)}</ul></Card>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">{[1, 2, 3, 4].map((i) => <img key={i} src={img(`press-shot-${i}`, 600, 450)} alt={`Product screenshot ${i}`} className="aspect-[4/3] w-full rounded-2xl border border-line object-cover" loading="lazy" />)}</div>
      </Section>
    </>
  );
}

export function Contact() {
  useSeo({ title: "Contact", path: "contact", description: "Talk to the team: support, billing, press and partnerships." });
  return (
    <>
      <PageHero eyebrow="Contact" title="We'd love to hear from you" body="Questions, bugs, or big ideas — send a note and a human will reply." />
      <Section>
        <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-[1.4fr_1fr]">
          <Card className="p-6 sm:p-8"><ContactForm /></Card>
          <div className="space-y-4 text-sm">
            <Card className="p-5"><h2 className="font-bold">Support</h2><p className="text-muted">{BRAND.supportEmail}</p><p className="text-muted">Replies within one business day.</p></Card>
            <Card className="p-5"><h2 className="font-bold">Press</h2><p className="text-muted">{BRAND.pressEmail}</p></Card>
            <Card className="p-5"><h2 className="font-bold">Office</h2><p className="text-muted">{BRAND.address}</p></Card>
          </div>
        </div>
      </Section>
    </>
  );
}
