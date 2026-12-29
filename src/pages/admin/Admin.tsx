import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { adapters } from "@/lib/adapters";
import type { BlogPost, Template } from "@/lib/adapters/types";
import { useAsync } from "@/hooks/useAsync";
import { useSeo } from "@/hooks/useSeo";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/form";
import { Modal, useToast } from "@/components/ui/overlay";
import { Avatar, Badge, Card } from "@/components/ui/misc";
import { createShapeLayer, createTextLayer, defaultFrame } from "@/lib/editor/defaults";
import { cn } from "@/utils/cn";

const LINKS = [["/admin/users", "Users", true], ["/admin/templates", "Templates"], ["/admin/blog", "Blog"]] as const;

export function AdminLayout() {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[220px_1fr]">
      <aside className="border-b border-line bg-surface p-4 lg:border-b-0 lg:border-r"><Logo to="/admin" /><Badge className="ml-2" tone="warning">Admin</Badge>
        <nav aria-label="Admin" className="mt-4 flex gap-1 overflow-x-auto lg:flex-col">{LINKS.map(([to, l, end]) => <NavLink key={to} to={to} end={Boolean(end)} className={({ isActive }) => cn("shrink-0 rounded-xl px-3 py-2 text-sm font-extrabold transition-colors", isActive ? "bg-brand text-brand-fg ring-2 ring-ref-ink contrast:ring-line" : "text-fg hover:bg-ref-green hover:text-ref-ink")}>{l}</NavLink>)}<Link to="/app" className="shrink-0 rounded-xl px-3 py-2 text-sm font-semibold text-muted hover:bg-surface-2">← Back to app</Link></nav></aside>
      <main id="main" className="min-w-0 p-4 sm:p-8"><Outlet /></main>
    </div>
  );
}


export function AdminUsers() {
  useSeo({ title: "Admin users", path: "admin/users", noindex: true });
  const { toast } = useToast();
  const { data, reload } = useAsync(() => adapters.users.list(), []);
  const [q, setQ] = useState("");
  const rows = (data ?? []).filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-4"><h1 className="font-display text-[clamp(28px,5vw,44px)] font-normal uppercase leading-[1.15] tracking-[-1px] [overflow-wrap:anywhere]">Users</h1><input type="search" aria-label="Search users" placeholder="Search users" value={q} onChange={(e) => setQ(e.target.value)} className="h-10 w-full max-w-sm rounded-full border-2 border-line bg-surface px-4 text-sm shadow-soft" />
      <Card className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm"><caption className="sr-only">Users</caption><thead><tr className="border-b border-line text-xs text-muted"><th scope="col" className="p-4">User</th><th scope="col" className="p-4">Status</th><th scope="col" className="p-4">Joined</th><th scope="col" className="p-4"><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{rows.map((u) => <tr key={u.id} className="border-b border-line last:border-0"><td className="p-4"><div className="flex items-center gap-3"><Avatar name={u.name} src={u.avatarUrl} /><div><p className="font-semibold">{u.name}</p><p className="text-xs text-muted">{u.email}</p></div></div></td><td className="p-4"><Badge tone={u.status === "active" ? "success" : "danger"}>{u.status}</Badge></td><td className="p-4 text-muted">{new Date(u.createdAt).toLocaleDateString()}</td><td className="p-4 text-right"><Button size="sm" variant="outline" onClick={async () => { await adapters.users.update(u.id, { status: u.status === "active" ? "suspended" : "active" }); reload(); toast(u.status === "active" ? "User suspended" : "User reactivated"); }}>{u.status === "active" ? "Suspend" : "Reactivate"}</Button></td></tr>)}</tbody></table></Card></div>
  );
}

export function AdminTemplates() {
  useSeo({ title: "Admin templates", path: "admin/templates", noindex: true });
  const { toast } = useToast();
  const { data, reload } = useAsync(() => adapters.templates.list({ limit: 200, sort: "new" }), []);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: "", category: "Quotes", headline: "Your headline", color: "#ffd6e0", w: 1080, h: 1080 });
  const create = async () => {
    const layers = [createTextLayer(f.headline, f.w, f.h, { color: "#14121f", font: "Playfair Display", name: "Headline" }), createShapeLayer("rect", f.w, 12, { x: f.w * 0.1, y: f.h * 0.2, w: f.w * 0.2, h: 12, fill: "#ff4f8b", name: "Accent" })];
    const t: Template = { slug: `${f.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}`, name: f.name, category: f.category, tags: [f.category.toLowerCase(), "custom"], platform: "Instagram", width: f.w, height: f.h, palette: [f.color, "#ff4f8b", "#14121f"], premium: false, popularity: 0, createdAt: new Date().toISOString(), doc: { width: f.w, height: f.h, background: { kind: "color", color: f.color }, layers, frame: defaultFrame() } };
    await adapters.templates.upsert(t); setOpen(false); reload(); toast("Template created");
  };
  return (
    <div className="space-y-4"><div className="flex items-center justify-between"><h1 className="font-display text-[clamp(28px,5vw,44px)] font-normal uppercase leading-[1.15] tracking-[-1px] [overflow-wrap:anywhere]">Templates <span className="text-base font-medium text-muted">({data?.total ?? 0})</span></h1><Button onClick={() => setOpen(true)}>New template</Button></div>
      <Card className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><caption className="sr-only">Templates</caption><thead><tr className="border-b border-line text-xs text-muted"><th scope="col" className="p-4">Name</th><th scope="col" className="p-4">Category</th><th scope="col" className="p-4">Size</th><th scope="col" className="p-4">Tier</th><th scope="col" className="p-4"><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{data?.items.slice(0, 60).map((t) => <tr key={t.slug} className="border-b border-line last:border-0"><td className="p-4 font-semibold">{t.name}</td><td className="p-4">{t.category}</td><td className="p-4 text-muted">{t.width}×{t.height}</td><td className="p-4"><Badge tone={t.premium ? "brand" : "neutral"}>{t.premium ? "Pro" : "Free"}</Badge></td><td className="p-4 text-right"><Button size="sm" variant="ghost" className="!text-danger" onClick={async () => { await adapters.templates.remove(t.slug); reload(); }}>Delete</Button></td></tr>)}</tbody></table></Card><p className="text-xs text-muted">Showing the first 60 templates.</p>
      <Modal open={open} onClose={() => setOpen(false)} title="New template" description="Creates a simple template. Open it in the editor to refine." footer={<Button disabled={!f.name.trim()} onClick={create}>Create</Button>}>
        <div className="space-y-4"><Input label="Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value.replace(/[<>]/g, "") })} /><Input label="Headline text" value={f.headline} onChange={(e) => setF({ ...f, headline: e.target.value })} /><div className="grid grid-cols-2 gap-4"><Select label="Category" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} options={["Quotes", "Sale & Promo", "Travel", "Celebrations", "YouTube", "Business", "Food", "Fitness"].map((c) => ({ value: c, label: c }))} /><label className="text-sm font-semibold">Background<input type="color" value={f.color} onChange={(e) => setF({ ...f, color: e.target.value })} className="mt-1.5 block h-11 w-full rounded-xl border-2 border-line" /></label><Input label="Width" type="number" value={f.w} onChange={(e) => setF({ ...f, w: Number(e.target.value) })} /><Input label="Height" type="number" value={f.h} onChange={(e) => setF({ ...f, h: Number(e.target.value) })} /></div></div></Modal></div>
  );
}

export function AdminBlog() {
  useSeo({ title: "Admin blog", path: "admin/blog", noindex: true });
  const { toast } = useToast();
  const { data, reload } = useAsync(() => adapters.blog.list({ includeDrafts: true, pageSize: 50 }), []);
  const [open, setOpen] = useState(false);
  const [p, setP] = useState({ title: "", excerpt: "", body: "" });
  return (
    <div className="space-y-4"><div className="flex items-center justify-between"><h1 className="font-display text-[clamp(28px,5vw,44px)] font-normal uppercase leading-[1.15] tracking-[-1px] [overflow-wrap:anywhere]">Blog posts</h1><Button onClick={() => setOpen(true)}>New post</Button></div>
      <Card className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><caption className="sr-only">Blog posts</caption><thead><tr className="border-b border-line text-xs text-muted"><th scope="col" className="p-4">Title</th><th scope="col" className="p-4">Category</th><th scope="col" className="p-4">Date</th><th scope="col" className="p-4">Status</th><th scope="col" className="p-4"><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{data?.items.map((b: BlogPost) => <tr key={b.slug} className="border-b border-line last:border-0"><td className="p-4 font-semibold">{b.title}</td><td className="p-4">{b.category}</td><td className="p-4 text-muted">{b.date}</td><td className="p-4"><button type="button" onClick={async () => { await adapters.blog.upsert({ ...b, published: !b.published }); reload(); }}><Badge tone={b.published ? "success" : "neutral"}>{b.published ? "Published" : "Draft"}</Badge></button></td><td className="p-4 text-right"><Button size="sm" variant="ghost" className="!text-danger" onClick={async () => { await adapters.blog.remove(b.slug); reload(); }}>Delete</Button></td></tr>)}</tbody></table></Card>
      <Modal open={open} onClose={() => setOpen(false)} title="New blog post" footer={<Button disabled={!p.title.trim() || !p.body.trim()} onClick={async () => { await adapters.blog.upsert({ slug: p.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), title: p.title.replace(/[<>]/g, ""), excerpt: p.excerpt.replace(/[<>]/g, ""), category: "Product", author: "Lumorama", authorRole: "Admin", date: new Date().toISOString().slice(0, 10), readMinutes: Math.max(1, Math.round(p.body.split(/\s+/).length / 200)), cover: "", body: p.body.split(/\n\n+/).map((t) => ({ type: "p" as const, text: t.replace(/[<>]/g, "") })), published: false }); setOpen(false); setP({ title: "", excerpt: "", body: "" }); reload(); toast("Draft saved"); }}>Save draft</Button>}>
        <div className="space-y-4"><Input label="Title" value={p.title} onChange={(e) => setP({ ...p, title: e.target.value })} /><Input label="Excerpt" value={p.excerpt} onChange={(e) => setP({ ...p, excerpt: e.target.value })} /><Textarea label="Body (separate paragraphs with a blank line)" value={p.body} onChange={(e) => setP({ ...p, body: e.target.value })} /></div></Modal></div>
  );
}

