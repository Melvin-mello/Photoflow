import { useState } from "react";
import { Link } from "react-router-dom";
import { Copy, FolderInput, FolderPlus, Grid3x3, List, Plus, Search, Star, Trash2, Undo2 } from "lucide-react";
import { adapters } from "@/lib/adapters";
import { useAsync, useDebounced } from "@/hooks/useAsync";
import { useSeo } from "@/hooks/useSeo";
import { DocThumb } from "@/components/editor/DocThumb";
import { NewDesignModal } from "@/components/app/NewDesignModal";
import { Button } from "@/components/ui/button";
import { MiniSelect } from "@/components/ui/form";
import { Modal, useToast } from "@/components/ui/overlay";
import { Input } from "@/components/ui/form";
import { EmptyState, Skeleton, Tabs } from "@/components/ui/misc";
import { cn } from "@/utils/cn";

export default function Projects() {
  useSeo({ title: "Projects", path: "app/projects", noindex: true });
  const { toast } = useToast();
  const [view, setView] = useState<"grid" | "list">("grid");
  const [tab, setTab] = useState<"all" | "trash">("all");
  const [folder, setFolder] = useState<string | null | undefined>(undefined);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"recent" | "name" | "created">("recent");
  const [picked, setPicked] = useState<string[]>([]);
  const [newOpen, setNewOpen] = useState(false);
  const [folderOpen, setFolderOpen] = useState(false);
  const [folderName, setFolderName] = useState("");
  const q = useDebounced(search);
  const { data: projects, loading, error, reload } = useAsync(() => adapters.projects.list({ trashed: tab === "trash", folderId: folder, search: q, sort }), [tab, folder, q, sort]);
  const { data: folders, reload: reloadFolders } = useAsync(() => adapters.projects.listFolders(), []);

  const bulk = async (fn: (id: string) => Promise<unknown>, msg: string) => { await Promise.all(picked.map(fn)); setPicked([]); reload(); toast(msg); };
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="font-display text-[clamp(28px,5vw,44px)] font-normal uppercase leading-[1.15] tracking-[-1px] [overflow-wrap:anywhere]">Projects</h1><div className="flex gap-2"><Button variant="outline" icon={<FolderPlus className="h-4 w-4" />} onClick={() => setFolderOpen(true)}>New folder</Button><Button icon={<Plus className="h-4 w-4" />} onClick={() => setNewOpen(true)}>New design</Button></div></div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Tabs label="Project scope" value={tab} onChange={(t) => { setTab(t); setPicked([]); }} tabs={[{ id: "all", label: "All projects" }, { id: "trash", label: "Trash" }]} />
        <div className="relative min-w-48 flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden /><input type="search" aria-label="Search projects" placeholder="Search projects" value={search} onChange={(e) => setSearch(e.target.value)} className="h-10 w-full rounded-full border-2 border-line bg-surface pl-9 pr-3 text-sm shadow-soft" /></div>
        <MiniSelect aria-label="Sort projects" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}><option value="recent">Last edited</option><option value="created">Created</option><option value="name">Name</option></MiniSelect>
        <div role="group" aria-label="View" className="flex rounded-full border border-line p-0.5">{([["grid", Grid3x3], ["list", List]] as const).map(([v, I]) => <button key={v} type="button" aria-label={`${v} view`} aria-pressed={view === v} onClick={() => setView(v)} className={cn("rounded-full p-2", view === v && "bg-brand text-brand-fg ring-2 ring-ref-ink contrast:ring-line")}><I className="h-4 w-4" /></button>)}</div>
      </div>
      {tab === "all" && <div role="group" aria-label="Folders" className="mb-5 flex flex-wrap gap-2">{[{ id: undefined, name: "All" }, { id: null, name: "Unfiled" }, ...(folders ?? [])].map((f) => <button key={String(f.id)} type="button" aria-pressed={folder === f.id} onClick={() => setFolder(f.id)} className={cn("rounded-full border-2 px-4 py-1.5 text-sm font-extrabold transition-colors", folder === f.id ? "border-ref-ink bg-ref-pink text-ref-ink contrast:border-line contrast:bg-brand contrast:text-brand-fg" : "border-line bg-surface text-fg hover:bg-ref-green hover:text-ref-ink")}>{f.name}</button>)}</div>}
      {picked.length > 0 && (
        <div role="toolbar" aria-label="Bulk actions" className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl bg-brand-soft p-3 text-sm"><span className="font-semibold">{picked.length} selected</span>
          {tab === "all" ? <><Button size="sm" variant="outline" icon={<Copy className="h-4 w-4" />} onClick={() => bulk(adapters.projects.duplicate, "Duplicated")}>Duplicate</Button>
            {folders && folders[0] && <Button size="sm" variant="outline" icon={<FolderInput className="h-4 w-4" />} onClick={() => bulk((id) => adapters.projects.update(id, { folderId: folders[0].id }), `Moved to ${folders[0].name}`)}>Move to {folders[0].name}</Button>}
            <Button size="sm" variant="danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => bulk(adapters.projects.trash, "Moved to trash")}>Trash</Button></>
            : <><Button size="sm" variant="outline" icon={<Undo2 className="h-4 w-4" />} onClick={() => bulk(adapters.projects.restore, "Restored")}>Restore</Button><Button size="sm" variant="danger" onClick={() => bulk(adapters.projects.remove, "Deleted forever")}>Delete forever</Button></>}
          <Button size="sm" variant="ghost" onClick={() => setPicked([])}>Clear</Button></div>
      )}
      {error && <div role="alert" className="mb-4 rounded-2xl bg-danger/10 p-4 text-sm text-danger">{error}</div>}
      {loading ? <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="aspect-square" />)}</div>
        : !projects || projects.length === 0 ? <EmptyState icon={tab === "trash" ? Trash2 : Plus} title={tab === "trash" ? "Trash is empty" : "No projects found"} body={tab === "trash" ? "Deleted projects stay here until you delete them forever." : "Try a different search or create something new."} action={tab === "all" ? <Button onClick={() => setNewOpen(true)}>New design</Button> : undefined} />
        : view === "grid" ? (
          <ul className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">{projects.map((p) => (
            <li key={p.id} className="group relative">
              <label className="absolute left-2 top-2 z-10 rounded-md bg-surface/90 p-1 shadow-soft"><input type="checkbox" className="h-4 w-4 accent-[var(--c-brand)]" aria-label={`Select ${p.name}`} checked={picked.includes(p.id)} onChange={() => toggle(p.id)} /></label>
              <button type="button" aria-label={p.starred ? "Unstar" : "Star"} aria-pressed={p.starred} onClick={async () => { await adapters.projects.update(p.id, { starred: !p.starred }); reload(); }} className="absolute right-2 top-2 z-10 rounded-full bg-surface/90 p-1.5 shadow-soft"><Star className={cn("h-4 w-4", p.starred && "fill-amber-400 text-amber-400")} /></button>
              <Link to={tab === "all" ? `/app/editor/${p.id}` : "#"} className="block"><div className="overflow-hidden rounded-2xl border-[3px] border-line bg-surface-2 transition group-hover:shadow-lift"><DocThumb doc={p.doc} width={260} alt={p.name} /></div><p className="mt-2 truncate text-sm font-semibold">{p.name}</p><p className="text-xs text-muted">{p.doc.width}×{p.doc.height} · {new Date(p.updatedAt).toLocaleDateString()}</p></Link>
            </li>))}</ul>
        ) : (
          <ul className="divide-y divide-line rounded-2xl border-[3px] border-line bg-surface">{projects.map((p) => <li key={p.id} className="flex items-center gap-4 p-3"><input type="checkbox" className="h-4 w-4 accent-[var(--c-brand)]" aria-label={`Select ${p.name}`} checked={picked.includes(p.id)} onChange={() => toggle(p.id)} /><div className="w-14 shrink-0 overflow-hidden rounded-lg border-2 border-line"><DocThumb doc={p.doc} width={56} alt="" /></div><Link to={`/app/editor/${p.id}`} className="min-w-0 flex-1"><p className="truncate font-semibold">{p.name}</p><p className="text-xs text-muted">{p.doc.width}×{p.doc.height}</p></Link><span className="hidden text-xs text-muted sm:block">{new Date(p.updatedAt).toLocaleString()}</span></li>)}</ul>
        )}
      <NewDesignModal open={newOpen} onClose={() => setNewOpen(false)} />
      <Modal open={folderOpen} onClose={() => setFolderOpen(false)} title="New folder" size="sm" footer={<Button disabled={!folderName.trim()} onClick={async () => { await adapters.projects.createFolder(folderName.trim().replace(/[<>]/g, "")); setFolderName(""); setFolderOpen(false); reloadFolders(); }}>Create</Button>}><Input label="Folder name" value={folderName} maxLength={40} onChange={(e) => setFolderName(e.target.value)} /></Modal>
    </div>
  );
}
