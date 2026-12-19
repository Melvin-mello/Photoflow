import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChevronLeft, ChevronRight, Plus, Trash2, UserPlus } from "lucide-react";
import { adapters } from "@/lib/adapters";
import type { ScheduledPost, TeamRole } from "@/lib/adapters/types";
import { useAsync } from "@/hooks/useAsync";
import { useSeo } from "@/hooks/useSeo";
import { DocThumb } from "@/components/editor/DocThumb";
import { Button } from "@/components/ui/button";
import { Input, MiniSelect, Select } from "@/components/ui/form";
import { Modal, useToast } from "@/components/ui/overlay";
import { Avatar, Badge, Card, Skeleton, Stat, Tabs } from "@/components/ui/misc";
import { PLATFORMS } from "@/lib/editor/presets";
import { cn } from "@/utils/cn";

const iso = (d: Date) => d.toISOString().slice(0, 10);

export function Schedule() {
  useSeo({ title: "Schedule", path: "app/schedule", noindex: true });
  const { toast } = useToast();
  const [tab, setTab] = useState<"calendar" | "feed">("calendar");
  const [month, setMonth] = useState(() => { const d = new Date(); d.setDate(1); return d; });
  const [modalDay, setModalDay] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", platform: "Instagram", time: "09:00" });
  const [dragId, setDragId] = useState<string | null>(null);
  const { data: posts, reload } = useAsync(() => adapters.scheduler.list(), []);
  const { data: projects } = useAsync(() => adapters.projects.list({ sort: "recent" }), []);
  const [order, setOrder] = useState<string[]>([]);
  const ordered = (projects ?? []).slice().sort((a, b) => (order.indexOf(a.id) + 1 || 99) - (order.indexOf(b.id) + 1 || 99));

  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const days = Array.from({ length: 42 }, (_, i) => { const d = new Date(first); d.setDate(1 - first.getDay() + i); return d; });
  const byDay = (d: string): ScheduledPost[] => (posts ?? []).filter((p) => p.date === d);

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="font-display text-[clamp(28px,5vw,44px)] font-normal uppercase leading-[1.15] tracking-[-1px] [overflow-wrap:anywhere]">Schedule</h1><Tabs label="Planner view" value={tab} onChange={setTab} tabs={[{ id: "calendar", label: "Content calendar" }, { id: "feed", label: "Feed planner" }]} /></div>
      {tab === "calendar" ? (
        <>
          <div className="mb-4 flex items-center gap-2"><Button size="icon" variant="outline" aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft className="h-4 w-4" /></Button><h2 className="min-w-40 text-center text-lg font-bold">{month.toLocaleDateString("en", { month: "long", year: "numeric" })}</h2><Button size="icon" variant="outline" aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight className="h-4 w-4" /></Button><p className="ml-3 text-xs text-muted">Drag a post to another day to reschedule.</p></div>
          <div className="overflow-x-auto"><div className="grid min-w-[720px] grid-cols-7 gap-px overflow-hidden rounded-2xl border-[3px] border-line bg-line">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <div key={d} className="bg-surface-2 p-2 text-center text-xs font-bold text-muted">{d}</div>)}
            {days.map((d) => {
              const key = iso(d);
              return (
                <div key={key} onDragOver={(e) => e.preventDefault()} onDrop={async () => { if (dragId) { await adapters.scheduler.update(dragId, { date: key }); setDragId(null); reload(); toast("Post rescheduled"); } }} className={cn("min-h-28 bg-surface p-1.5", d.getMonth() !== month.getMonth() && "opacity-50")}>
                  <div className="flex items-center justify-between"><span className={cn("text-xs font-semibold", key === iso(new Date()) && "rounded-full bg-brand px-1.5 text-brand-fg")}>{d.getDate()}</span><button type="button" aria-label={`Add post on ${key}`} className="rounded p-0.5 text-muted hover:bg-surface-2" onClick={() => setModalDay(key)}><Plus className="h-3.5 w-3.5" /></button></div>
                  <ul className="mt-1 space-y-1">{byDay(key).map((p) => <li key={p.id} draggable onDragStart={() => setDragId(p.id)} className={cn("group flex cursor-grab items-center justify-between gap-1 rounded-lg px-1.5 py-1 text-[11px] font-semibold", p.status === "published" ? "bg-success/15 text-success" : p.status === "draft" ? "bg-surface-2 text-muted" : "bg-brand text-brand-fg ring-2 ring-ref-ink contrast:ring-line")}><span className="truncate">{p.time} {p.title}</span><button type="button" aria-label={`Delete ${p.title}`} className="hidden group-hover:block" onClick={async () => { await adapters.scheduler.remove(p.id); reload(); }}><Trash2 className="h-3 w-3" /></button></li>)}</ul>
                </div>
              );
            })}
          </div></div>
        </>
      ) : (
        <div className="grid gap-8 md:grid-cols-[320px_1fr]">
          <div className="mx-auto w-full max-w-xs rounded-[2rem] border-8 border-ink/90 bg-surface p-3 shadow-lift">
            <div className="mb-3 flex items-center gap-3"><Avatar name="Your profile" size={48} /><div><p className="text-sm font-bold">@yourhandle</p><p className="text-xs text-muted">{ordered.length} posts planned</p></div></div>
            <ul className="grid grid-cols-3 gap-0.5">{ordered.slice(0, 12).map((p, i) => <li key={p.id} draggable onDragStart={() => setDragId(p.id)} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (!dragId) return; const ids = ordered.map((x) => x.id).filter((x) => x !== dragId); ids.splice(i, 0, dragId); setOrder(ids); setDragId(null); }} className="aspect-square cursor-grab overflow-hidden bg-surface-2"><DocThumb doc={{ ...p.doc, width: p.doc.width, height: p.doc.width }} width={100} alt={p.name} /></li>)}</ul>
          </div>
          <div><h2 className="font-sans text-xl font-extrabold leading-tight tracking-normal">Preview your Instagram grid</h2><p className="mt-2 text-muted">Drag tiles to reorder and see how your profile will look before anything goes live. The newest post is top-left.</p><Button className="mt-4" variant="outline" onClick={() => toast("Grid order saved")}>Save order</Button></div>
        </div>
      )}
      <Modal open={modalDay !== null} onClose={() => setModalDay(null)} title="Schedule a post" description={modalDay ?? ""} size="sm" footer={<Button disabled={!form.title.trim()} onClick={async () => { await adapters.scheduler.create({ title: form.title.trim().replace(/[<>]/g, ""), platform: form.platform, time: form.time, date: modalDay ?? iso(new Date()), status: "scheduled" }); setModalDay(null); setForm({ ...form, title: "" }); reload(); toast("Post scheduled (mock publish)"); }}>Schedule</Button>}>
        <div className="space-y-4"><Input label="Title" value={form.title} maxLength={80} onChange={(e) => setForm({ ...form, title: e.target.value })} /><Select label="Platform" value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })} options={PLATFORMS.filter((p) => p !== "Print").map((p) => ({ value: p, label: p }))} /><Input label="Time" type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /></div>
      </Modal>
    </div>
  );
}

const COLORS = ["#7c5cff", "#ff4d9d", "#f5a800", "#a0e820", "#ff8a00"];
export function Analytics() {
  useSeo({ title: "Analytics", path: "app/analytics", noindex: true });
  const [range, setRange] = useState<7 | 30 | 90>(30);
  const { data, loading } = useAsync(() => adapters.analytics.getSummary(range), [range]);
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="font-display text-[clamp(28px,5vw,44px)] font-normal uppercase leading-[1.15] tracking-[-1px] [overflow-wrap:anywhere]">Analytics</h1><MiniSelect aria-label="Date range" value={range} onChange={(e) => setRange(Number(e.target.value) as 7 | 30 | 90)}><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option></MiniSelect></div>
      {loading || !data ? <Skeleton className="h-96" /> : (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4"><Stat label="Exports" value={String(data.totals.exports)} delta="+12%" /><Stat label="New projects" value={String(data.totals.projects)} delta="+4%" /><Stat label="Shares" value={String(data.totals.shares)} delta="-2%" /><Stat label="Storage" value={`${data.totals.storageMb} MB`} /></div>
          <Card className="p-5"><h2 className="mb-3 font-bold">Activity</h2><div className="h-72" role="img" aria-label="Line chart of exports, projects and shares over time"><ResponsiveContainer width="100%" height="100%"><LineChart data={data.series}><CartesianGrid strokeDasharray="3 3" stroke="var(--c-line)" /><XAxis dataKey="label" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} /><Tooltip /><Legend /><Line type="monotone" dataKey="exports" stroke="#7c5cff" strokeWidth={2} dot={false} /><Line type="monotone" dataKey="projects" stroke="#ff4d9d" strokeWidth={2} dot={false} /><Line type="monotone" dataKey="shares" stroke="#ff8a00" strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer></div></Card>
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="p-5"><h2 className="mb-3 font-bold">Exports by format</h2><div className="h-64" role="img" aria-label="Pie chart of exports by format"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data.byFormat} dataKey="value" nameKey="name" outerRadius={90} label>{data.byFormat.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div></Card>
            <Card className="p-5"><h2 className="mb-3 font-bold">Designs by platform</h2><div className="h-64" role="img" aria-label="Bar chart of designs by platform"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.byPlatform}><CartesianGrid strokeDasharray="3 3" stroke="var(--c-line)" /><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="value" fill="#7c5cff" radius={[8, 8, 0, 0]} /></BarChart></ResponsiveContainer></div></Card>
          </div>
        </>
      )}
    </div>
  );
}

const ROLES: TeamRole[] = ["owner", "admin", "editor", "viewer"];
export function Team() {
  useSeo({ title: "Team", path: "app/team", noindex: true });
  const { toast } = useToast();
  const { data: members, reload } = useAsync(() => adapters.team.listMembers(), []);
  const { data: invites, reload: reloadInv } = useAsync(() => adapters.team.listInvites(), []);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<TeamRole>("editor");
  const valid = /^\S+@\S+\.\S+$/.test(email);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <h1 className="font-display text-[clamp(28px,5vw,44px)] font-normal uppercase leading-[1.15] tracking-[-1px] [overflow-wrap:anywhere]">Team</h1>
      <Card className="p-5"><h2 className="mb-3 font-bold">Invite a teammate</h2><div className="flex flex-wrap items-end gap-3"><div className="min-w-56 flex-1"><Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div><Select label="Role" value={role} onChange={(e) => setRole(e.target.value as TeamRole)} options={ROLES.filter((r) => r !== "owner").map((r) => ({ value: r, label: r }))} /><Button disabled={!valid} icon={<UserPlus className="h-4 w-4" />} onClick={async () => { await adapters.team.invite(email, role); setEmail(""); reloadInv(); toast("Invite sent"); }}>Invite</Button></div></Card>
      <Card className="overflow-x-auto"><table className="w-full min-w-[520px] text-left text-sm"><caption className="sr-only">Team members</caption><thead><tr className="border-b border-line text-xs text-muted"><th scope="col" className="p-4">Member</th><th scope="col" className="p-4">Role</th><th scope="col" className="p-4">Joined</th><th scope="col" className="p-4"><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{members?.map((m) => <tr key={m.id} className="border-b border-line last:border-0"><td className="p-4"><div className="flex items-center gap-3"><Avatar name={m.name} /><div><p className="font-semibold">{m.name}</p><p className="text-xs text-muted">{m.email}</p></div></div></td><td className="p-4">{m.role === "owner" ? <Badge>Owner</Badge> : <MiniSelect aria-label={`Role for ${m.name}`} value={m.role} onChange={async (e) => { await adapters.team.setRole(m.id, e.target.value as TeamRole); reload(); }}>{ROLES.filter((r) => r !== "owner").map((r) => <option key={r}>{r}</option>)}</MiniSelect>}</td><td className="p-4 text-muted">{new Date(m.joinedAt).toLocaleDateString()}</td><td className="p-4 text-right">{m.role !== "owner" && <Button size="sm" variant="ghost" className="!text-danger" onClick={async () => { await adapters.team.removeMember(m.id); reload(); }}>Remove</Button>}</td></tr>)}</tbody></table></Card>
      {invites && invites.length > 0 && <Card className="p-5"><h2 className="mb-3 font-bold">Pending invites</h2><ul className="divide-y divide-line">{invites.map((i) => <li key={i.id} className="flex items-center justify-between py-2 text-sm"><span>{i.email} <Badge tone="neutral">{i.role}</Badge></span><Button size="sm" variant="ghost" onClick={async () => { await adapters.team.revokeInvite(i.id); reloadInv(); }}>Revoke</Button></li>)}</ul></Card>}
    </div>
  );
}
