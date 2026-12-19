import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, ChevronUp, Heart, Repeat2, TriangleAlert } from "lucide-react";
import { BRAND, storageKey } from "@/config/brand";
import { img } from "@/config/media";
import { useSeo } from "@/hooks/useSeo";
import { Container, PageHero, Section } from "@/components/marketing/blocks";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/misc";
import { CHANGELOG, COMMUNITY_WORKS, ROADMAP, STATUS_COMPONENTS, STATUS_INCIDENTS } from "@/content/company";
import { TEMPLATE_SEED } from "@/lib/adapters/mock/seed/templates";
import { cn } from "@/utils/cn";

export function Changelog() {
  useSeo({ title: "Changelog", path: "changelog", description: `What's new in ${BRAND.name}.` });
  const tone = (t: string) => (t === "New" || t === "Major" ? "brand" : t === "Fixed" ? "warning" : "success") as "brand" | "warning" | "success";
  return (
    <>
      <PageHero eyebrow="Changelog" title="What's new" body="Every improvement, in one place." />
      <Container className="max-w-3xl py-12">
        <ol className="relative space-y-10 border-l border-line pl-8">
          {CHANGELOG.map((c) => (
            <li key={c.version} className="relative">
              <span aria-hidden className="absolute -left-[41px] top-1.5 h-4 w-4 rounded-full border-4 border-bg bg-brand" />
              <p className="flex flex-wrap items-center gap-2 text-sm text-muted"><Badge tone={tone(c.tag)}>{c.tag}</Badge> v{c.version} · <time dateTime={c.date}>{new Date(c.date).toLocaleDateString("en", { year: "numeric", month: "long", day: "numeric" })}</time></p>
              <h2 className="mt-2 text-2xl font-bold">{c.title}</h2>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-muted">{c.items.map((i) => <li key={i}>{i}</li>)}</ul>
            </li>
          ))}
        </ol>
      </Container>
    </>
  );
}

const VOTE_KEY = storageKey("votes");
export function Roadmap() {
  useSeo({ title: "Roadmap", path: "roadmap", description: "See what we're building and vote on what's next." });
  const [voted, setVoted] = useState<string[]>(() => JSON.parse(localStorage.getItem(VOTE_KEY) ?? "[]") as string[]);
  const toggle = (id: string) => setVoted((v) => { const n = v.includes(id) ? v.filter((x) => x !== id) : [...v, id]; localStorage.setItem(VOTE_KEY, JSON.stringify(n)); return n; });
  return (
    <>
      <PageHero eyebrow="Public roadmap" title="Help shape what we build next" body="Votes decide our priorities. Add yours." />
      <Section>
        <div className="grid gap-6 lg:grid-cols-3">
          {(["Planned", "In progress", "Shipped"] as const).map((stage) => (
            <section key={stage} aria-labelledby={`r-${stage}`}>
              <h2 id={`r-${stage}`} className="mb-4 flex items-center gap-2 text-lg font-bold"><span className={cn("h-2.5 w-2.5 rounded-full", stage === "Planned" ? "bg-muted" : stage === "In progress" ? "bg-warning" : "bg-success")} aria-hidden />{stage}</h2>
              <ul className="space-y-3">
                {ROADMAP.filter((r) => r.stage === stage).map((r) => {
                  const on = voted.includes(r.id);
                  return (
                    <li key={r.id}><Card className="flex gap-4 p-4">
                      <button type="button" aria-pressed={on} aria-label={`${on ? "Remove vote for" : "Vote for"} ${r.title}`} onClick={() => toggle(r.id)} className={cn("flex h-14 w-12 shrink-0 flex-col items-center justify-center rounded-xl border text-sm font-bold", on ? "border-ref-ink bg-ref-pink text-ref-ink contrast:border-line contrast:bg-brand contrast:text-brand-fg" : "border-line hover:bg-surface-2")}><ChevronUp className="h-4 w-4" aria-hidden />{r.votes + (on ? 1 : 0)}</button>
                      <div><h3 className="font-bold">{r.title}</h3><p className="mt-1 text-sm text-muted">{r.body}</p></div>
                    </Card></li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </Section>
    </>
  );
}

export function Status() {
  useSeo({ title: "System status", path: "status" });
  const degraded = STATUS_COMPONENTS.some((c) => c.status !== "Operational");
  return (
    <>
      <PageHero eyebrow="Status" title={degraded ? "Some systems are degraded" : "All systems operational"} body="Mock data for demonstration. Connect your status provider to go live." />
      <Container className="max-w-3xl pb-16">
        <div role="status" className={cn("mb-8 flex items-center gap-3 rounded-2xl p-5 font-semibold", degraded ? "bg-warning/15 text-warning" : "bg-success/15 text-success")}>{degraded ? <TriangleAlert className="h-5 w-5" aria-hidden /> : <CheckCircle2 className="h-5 w-5" aria-hidden />}{degraded ? "We're investigating degraded performance in one service." : "Everything is running smoothly."}</div>
        <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">{STATUS_COMPONENTS.map((c) => <li key={c.name} className="flex items-center justify-between p-4"><span className="font-medium">{c.name}</span><Badge tone={c.status === "Operational" ? "success" : "warning"}>{c.status}</Badge></li>)}</ul>
        <h2 className="mb-4 mt-12 text-2xl font-bold">Past incidents</h2>
        <ul className="space-y-4">{STATUS_INCIDENTS.map((i) => <li key={i.title}><Card className="p-5"><p className="flex items-center gap-2 text-xs text-muted"><time>{i.date}</time><Badge tone={i.resolved ? "success" : "warning"}>{i.resolved ? "Resolved" : "Monitoring"}</Badge></p><h3 className="mt-1 font-bold">{i.title}</h3><p className="text-sm text-muted">{i.body}</p></Card></li>)}</ul>
      </Container>
    </>
  );
}

export function Community() {
  useSeo({ title: "Community", path: "community", description: "Designs made by our community. Like them, remix them, make them yours." });
  const [liked, setLiked] = useState<string[]>([]);
  return (
    <>
      <PageHero eyebrow="Community" title="Made by creators like you" body="Browse, like and remix designs from our community.">
        <Button variant="gradient" size="lg" onClick={() => (window.location.hash = "#/signup")}>Share your work</Button>
      </PageHero>
      <Section className="pt-10">
        <ul className="columns-2 gap-4 md:columns-3 lg:columns-4 [&>li]:mb-4">
          {COMMUNITY_WORKS.map((w, i) => {
            const on = liked.includes(w.id);
            const tpl = TEMPLATE_SEED[(i * 9) % TEMPLATE_SEED.length];
            return (
              <li key={w.id} className="break-inside-avoid">
                <Card className="overflow-hidden">
                  <img src={img(w.seed, 400, Math.round(400 * w.ratio))} alt={`${w.title} by ${w.author}`} className="w-full object-cover" loading="lazy" />
                  <div className="p-3"><p className="truncate text-sm font-bold">{w.title}</p><p className="text-xs text-muted">by {w.author}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <button type="button" aria-pressed={on} onClick={() => setLiked(on ? liked.filter((x) => x !== w.id) : [...liked, w.id])} className="inline-flex items-center gap-1 text-xs font-semibold"><Heart className={cn("h-4 w-4", on && "fill-accent text-accent")} aria-hidden />{w.likes + (on ? 1 : 0)}<span className="sr-only"> likes</span></button>
                      <Link to={`/app/editor/new?template=${tpl.slug}`} className="inline-flex items-center gap-1 text-xs font-semibold text-brand-text font-bold underline decoration-ref-purple decoration-2 underline-offset-4 hover:opacity-80"><Repeat2 className="h-4 w-4" aria-hidden />Remix · {w.remixes}</Link>
                    </div>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
        <p className="mt-6 text-center text-xs text-muted">Sample gallery with placeholder imagery.</p>
      </Section>
    </>
  );
}
