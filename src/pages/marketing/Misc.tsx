import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Apple, Globe, MonitorSmartphone, Play, Repeat2, WifiOff } from "lucide-react";
import { BRAND } from "@/config/brand";
import { adapters } from "@/lib/adapters";
import { useAsync } from "@/hooks/useAsync";
import { useSeo } from "@/hooks/useSeo";
import { DocThumb } from "@/components/editor/DocThumb";
import { Container, CtaBand, PageHero, Section } from "@/components/marketing/blocks";
import { Button, ButtonLink } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/misc";
import { LEGAL } from "@/content/company";
import { NotFound } from "@/pages/Errors";

export function Legal({ slug: forced }: { slug?: string }) {
  const params = useParams();
  const doc = LEGAL.find((l) => l.slug === (forced ?? params.slug));
  useSeo({ title: doc?.title ?? "Legal", path: `legal/${doc?.slug ?? ""}`, description: doc?.intro });
  if (!doc) return <NotFound />;
  return (
    <Container className="grid max-w-5xl gap-10 py-14 lg:grid-cols-[200px_1fr]">
      <nav aria-label="Legal" className="lg:sticky lg:top-24 lg:self-start"><ul className="space-y-1">{LEGAL.map((l) => <li key={l.slug}><Link aria-current={l.slug === doc.slug ? "page" : undefined} to={`/legal/${l.slug}`} className={`block rounded-lg px-3 py-2 text-sm ${l.slug === doc.slug ? "bg-ref-pink font-extrabold text-ref-ink ring-2 ring-ref-ink" : "text-muted hover:bg-surface-2"}`}>{l.title}</Link></li>)}</ul></nav>
      <article className="prose-lumora">
        <h1 className="font-display text-4xl font-normal uppercase tracking-[-1px]">{doc.title}</h1><p className="mb-6 text-sm text-muted">Last updated {doc.updated}</p><p>{doc.intro}</p>
        {doc.sections.map((s) => <section key={s.h}><h2>{s.h}</h2><p>{s.p}</p></section>)}
      </article>
    </Container>
  );
}

interface InstallEvent extends Event { prompt: () => Promise<void> }

export function DownloadPage() {
  useSeo({ title: "Download & install", path: "download", description: `Use ${BRAND.name} in your browser, or install it as an app on any device.` });
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    const on = (e: Event) => { e.preventDefault(); setEvt(e as InstallEvent); };
    window.addEventListener("beforeinstallprompt", on);
    window.addEventListener("appinstalled", () => setInstalled(true));
    return () => window.removeEventListener("beforeinstallprompt", on);
  }, []);
  const badge = (icon: React.ReactNode, small: string, big: string) => <span aria-disabled className="inline-flex h-14 items-center gap-3 rounded-2xl bg-[#14121f] px-5 text-white opacity-90">{icon}<span className="text-left leading-tight"><span className="block text-[10px] uppercase tracking-wider opacity-70">{small}</span><span className="block text-base font-bold">{big}</span></span></span>;
  return (
    <>
      <PageHero eyebrow="Download" title={`Take ${BRAND.name} everywhere`} body="Install the web app for a full-screen, offline-ready experience on desktop and mobile — no app store needed.">
        {evt && !installed ? <Button size="lg" variant="gradient" onClick={() => void evt.prompt()}>Install app</Button> : <ButtonLink to="/signup" size="lg" variant="gradient">{installed ? "Installed — open the app" : "Open the web app"}</ButtonLink>}
      </PageHero>
      <Section>
        <div className="grid gap-5 md:grid-cols-3">
          {[{ icon: Globe, t: "Web app", b: "Works in any modern browser. Nothing to download." }, { icon: MonitorSmartphone, t: "Install (PWA)", b: "Chrome/Edge: click Install. Safari: Share → Add to Home Screen." }, { icon: WifiOff, t: "Offline editing", b: "Local projects keep working without a connection and sync later." }].map((c) => <Card key={c.t} className="p-6"><c.icon className="mb-3 h-8 w-8 text-brand" aria-hidden /><h2 className="text-lg font-bold">{c.t}</h2><p className="mt-1 text-sm text-muted">{c.b}</p></Card>)}
        </div>
        <div className="mt-12 text-center"><Badge tone="warning">Native apps coming soon</Badge><div className="mt-5 flex flex-wrap justify-center gap-4">{badge(<Apple className="h-7 w-7" />, "Coming soon to the", "App Store")}{badge(<Play className="h-7 w-7" />, "Coming soon to", "Google Play")}</div><p className="mt-4 text-xs text-muted">Generic placeholder badges. Replace with the official artwork once your apps are published.</p></div>
      </Section>
      <CtaBand />
    </>
  );
}

/** Public share page for a design (/s/:id) with a remix button. */
export function SharePage() {
  const { id = "" } = useParams();
  const nav = useNavigate();
  const { data, loading } = useAsync(async () => {
    const p = await adapters.projects.get(id);
    if (p) return { name: p.name, doc: p.doc, template: null as string | null };
    const t = await adapters.templates.getBySlug(id);
    return t ? { name: t.name, doc: { ...t.doc }, template: t.slug } : null;
  }, [id]);
  useSeo({ title: data?.name ?? "Shared design", path: `s/${id}`, noindex: true });
  if (loading) return <Container className="py-20 text-center text-muted">Loading shared design…</Container>;
  if (!data) return <NotFound />;
  return (
    <Container className="max-w-3xl py-14 text-center">
      <Badge>Shared design</Badge><h1 className="mt-3 font-display text-3xl font-normal uppercase tracking-[-1px]">{data.name}</h1>
      <div className="mx-auto mt-8 max-w-md overflow-hidden rounded-3xl border-[3px] border-line shadow-lift"><DocThumb doc={data.doc} width={480} alt={data.name} /></div>
      <div className="mt-8 flex justify-center gap-3"><Button size="lg" variant="gradient" icon={<Repeat2 className="h-5 w-5" aria-hidden />} onClick={() => nav(data.template ? `/app/editor/new?template=${data.template}` : `/app/editor/new?remix=${id}`)}>Remix this design</Button><ButtonLink to="/templates" size="lg" variant="outline">More templates</ButtonLink></div>
    </Container>
  );
}
