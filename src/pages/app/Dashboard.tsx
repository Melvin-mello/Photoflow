import { VideoAiIcon, VideoStudio, openVideoStudio } from "@/components/create/VideoStudio";
import { CreateIcon, CreateWithAI, openCreateWithAi } from "@/components/create/CreateWithAI";
import { useEffect, useState } from "react";
import { Guide } from "@/components/guide/Guide";
import { hasShared } from "@/lib/share";
import { Link,useNavigate } from "react-router-dom";
import { CheckCircle2, Circle, Film, LayoutGrid, Plus, Upload } from "lucide-react";
import { adapters } from "@/lib/adapters";
import { useAuth } from "@/context/AuthContext";
import { useAsync } from "@/hooks/useAsync";
import { useSeo } from "@/hooks/useSeo";
import { DocThumb } from "@/components/editor/DocThumb";
import { CoffeeButton } from "@/components/support/CoffeeButton";
import { NewDesignModal } from "@/components/app/NewDesignModal";
import { TemplateCard } from "@/components/marketing/TemplateCard";
import { ButtonLink,Button } from "@/components/ui/button";
import { Card,EmptyState,Progress,Skeleton } from "@/components/ui/misc";


export default function Dashboard() {
  useSeo({ title: "Home", path: "app", noindex: true });
  const { user } = useAuth();
  const nav = useNavigate();
  const [modal, setModal] = useState<"image" | "collage" | "video" | null>(null);
  const { data: projects, loading } = useAsync(() => adapters.projects.list({ sort: "recent" }), []);
  const { data: tpl } = useAsync(() => adapters.templates.list({ search: (user?.onboarding.platforms[0] ?? "") + " " + (user?.onboarding.styles[0] ?? ""), limit: 6 }), [user?.id]);
  
  const [brandSeen] = useState(() => localStorage.getItem("lumora.brand-visited") === "1");
  const [exported] = useState(() => localStorage.getItem("lumora.exported") === "1");
  useEffect(() => { void hasShared().then((y) => { if (y) nav("/app/editor/new"); }); }, [nav]);
  if (!user) return null;
  const startSteps = [
    { label: "Create your account", done: true, go: () => nav("/app/profile") },
    { label: "Open a design in the editor", done: !!projects?.length, go: () => nav("/app/editor/new?import=1") },
    { label: "Export your first image or video", done: exported, go: () => nav(projects?.[0] ? `/app/editor/${projects[0].id}` : "/app/editor/new?import=1") },
    { label: "Set up your brand kit", done: brandSeen, go: () => { localStorage.setItem("lumora.brand-visited", "1"); nav("/app/brand-kit"); } },
  ];
  const completed = startSteps.filter((s) => s.done).length;
  const actions = [
    { label: "Create with AI", icon: CreateIcon, run: openCreateWithAi }, { label: "AI video", icon: VideoAiIcon, run: openVideoStudio }, { label: "Collage", icon: LayoutGrid, run: () => setModal("collage") },
    { label: "Video", icon: Film, run: () => setModal("video") }, { label: "Edit a photo", icon: Upload, run: () => nav("/app/editor/new?import=1") },
  ];
  return (
    <div className="mx-auto max-w-6xl space-y-10">
      <div><h1 className="font-display text-[clamp(28px,5vw,44px)] font-normal uppercase leading-[1.15] tracking-[-1px] [overflow-wrap:anywhere]">Hi {user.name.split(" ")[0]} 👋</h1><p className="text-muted">What will you make today?</p></div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{actions.map((a) => <button key={a.label} type="button" onClick={a.run} className="group flex min-w-0 flex-col items-start gap-3 rounded-2xl border-[3px] border-line bg-surface p-4 text-left text-fg shadow-soft transition duration-[180ms] hover:bg-ref-green hover:text-ref-ink motion-safe:hover:translate-x-[2px] motion-safe:hover:translate-y-[2px] hover:shadow-[var(--ui-shadow-xs)] motion-safe:active:translate-x-[3px] motion-safe:active:translate-y-[4px] active:shadow-none sm:p-5"><span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border-2 border-ref-ink bg-ref-yellow text-ref-ink shadow-[var(--ui-shadow-xs)]"><a.icon className="h-5 w-5" aria-hidden /></span><span className="font-bold">{a.label}</span></button>)}</div>

      <Guide card />
        <VideoStudio onEdit={() => setModal("video")} />
        <CreateWithAI onBlank={() => setModal("image")} />
      <section aria-labelledby="recent"><div className="mb-4 flex items-center justify-between"><h2 id="recent" className="font-display text-[clamp(20px,3vw,28px)] font-normal uppercase leading-[1.15] tracking-[-0.5px] [overflow-wrap:anywhere]">Recent projects</h2><Link className="text-sm font-extrabold text-brand-text underline decoration-ref-purple decoration-[3px] underline-offset-[5px] dark:decoration-ref-green contrast:decoration-current" to="/app/projects">View all</Link></div>
        {loading ? <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="aspect-square" />)}</div>
          : projects && projects.length > 0 ? <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">{projects.slice(0, 4).map((p) => <li key={p.id}><Link to={`/app/editor/${p.id}`} className="group block"><div className="overflow-hidden rounded-2xl border-[3px] border-line bg-surface-2 shadow-soft transition duration-[180ms] group-hover:shadow-lift"><DocThumb doc={p.doc} width={260} alt={p.name} /></div><p className="mt-2 truncate text-sm font-semibold">{p.name}</p><p className="text-xs text-muted">Edited {new Date(p.updatedAt).toLocaleDateString()}</p></Link></li>)}</ul>
          : <EmptyState icon={Plus} title="No projects yet" body="Create your first design to see it here." action={<Button onClick={() => setModal("image")}>New design</Button>} />}
      </section>

      <div className="grid gap-6">
        <Card className="p-6"><h2 className="font-sans text-lg font-extrabold leading-tight tracking-normal">Getting started</h2><p className="mb-3 text-sm text-muted">{completed === startSteps.length ? "All done. Nice work!" : `${completed} of ${startSteps.length} complete. Tap a step to do it.`}</p><Progress value={(completed / startSteps.length) * 100} label="Checklist progress" />
          <ul className="mt-4 space-y-2">{startSteps.map((s) => <li key={s.label}><button type="button" onClick={s.go} className="flex w-full items-center gap-2 rounded-xl border-2 border-line p-3 text-left text-sm">{s.done ? <CheckCircle2 className="h-5 w-5 text-success" aria-hidden /> : <Circle className="h-5 w-5 text-muted" aria-hidden />}<span className={s.done ? "text-muted line-through" : "font-bold"}>{s.label}</span><span className="ml-auto" aria-hidden>→</span></button></li>)}</ul></Card>
      </div>

      <section aria-labelledby="foryou"><div className="mb-4 flex items-center justify-between"><h2 id="foryou" className="font-display text-[clamp(20px,3vw,28px)] font-normal uppercase leading-[1.15] tracking-[-0.5px] [overflow-wrap:anywhere]">Templates for you</h2><Link className="text-sm font-extrabold text-brand-text underline decoration-ref-purple decoration-[3px] underline-offset-[5px] dark:decoration-ref-green contrast:decoration-current" to="/templates">Browse all</Link></div>
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">{tpl?.items.map((t) => <li key={t.slug}><TemplateCard t={t} width={180} /></li>)}</ul></section>

      <p className="text-center text-xs text-muted"><ButtonLink to="/templates" variant="ghost" size="sm">Need inspiration? Explore templates</ButtonLink></p>
      <CoffeeButton variant="card" />
      {modal && <NewDesignModal open onClose={() => setModal(null)} mode={modal} />}
    </div>
  );
}
