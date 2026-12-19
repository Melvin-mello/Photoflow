import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Copy, KeyRound, Plug } from "lucide-react";
import { storageKey } from "@/config/brand";
import { adapters } from "@/lib/adapters";
import type { NotificationPrefs } from "@/lib/adapters/types";
import { useAuth } from "@/context/AuthContext";
import { useAsync } from "@/hooks/useAsync";
import { useSeo } from "@/hooks/useSeo";
import { useTheme, type Theme } from "@/components/ThemeProvider";
import { Button } from "@/components/ui/button";
import { Input, Switch } from "@/components/ui/form";
import { Modal, useToast } from "@/components/ui/overlay";
import { Badge, Card, Skeleton } from "@/components/ui/misc";
import { cn } from "@/utils/cn";

const TABS = [["profile", "Profile"], ["account", "Account"], ["billing", "Billing"], ["notifications", "Notifications"], ["integrations", "Integrations"], ["api-keys", "API keys"]];
export function SettingsLayout() {
  return (
    <div className="mx-auto max-w-5xl"><h1 className="mb-6 text-3xl font-extrabold">Settings</h1>
      <div className="grid gap-8 md:grid-cols-[200px_1fr]">
        <nav aria-label="Settings" className="flex gap-1 overflow-x-auto md:flex-col">{TABS.map(([to, l]) => <NavLink key={to} to={`/app/settings/${to}`} className={({ isActive }) => cn("shrink-0 rounded-xl px-3 py-2 text-sm font-extrabold transition-colors", isActive ? "bg-brand text-brand-fg ring-2 ring-ref-ink contrast:ring-line" : "text-fg hover:bg-ref-green hover:text-ref-ink")}>{l}</NavLink>)}</nav>
        <div className="min-w-0"><Outlet /></div>
      </div>
    </div>
  );
}

const profileSchema = z.object({ name: z.string().trim().min(2, "Enter your name").max(80).transform((s) => s.replace(/[<>]/g, "")), avatarUrl: z.string().trim().url("Enter a valid image URL").or(z.literal("")) });
export function ProfileSettings() {
  useSeo({ title: "Profile settings", path: "app/settings/profile", noindex: true });
  const { user, refresh } = useAuth();
  const { toast } = useToast();
  const { register, handleSubmit, formState: { errors, isSubmitting, isDirty } } = useForm<z.input<typeof profileSchema>, unknown, z.output<typeof profileSchema>>({ resolver: zodResolver(profileSchema), defaultValues: { name: user?.name ?? "", avatarUrl: user?.avatarUrl ?? "" } });
  if (!user) return null;
  return (
    <Card className="p-6"><h2 className="mb-4 text-lg font-bold">Profile</h2>
      <form noValidate className="max-w-md space-y-4" onSubmit={handleSubmit(async (v) => { await adapters.users.update(user.id, { name: v.name, avatarUrl: v.avatarUrl || undefined }); await refresh(); toast("Profile saved"); })}>
        <Input label="Display name" error={errors.name?.message} {...register("name")} /><Input label="Avatar URL" placeholder="https://" error={errors.avatarUrl?.message} {...register("avatarUrl")} />
        <Button type="submit" loading={isSubmitting} disabled={!isDirty}>Save changes</Button></form></Card>
  );
}

const pwSchema = z.object({ current: z.string().min(1, "Required"), next: z.string().min(8, "Use at least 8 characters") });
export function AccountSettings() {
  useSeo({ title: "Account settings", path: "app/settings/account", noindex: true });
  const { user, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const nav = useNavigate();
  const [del, setDel] = useState(false);
  const [power, setPower] = useState(() => localStorage.getItem(storageKey("power")) === "1");
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<z.infer<typeof pwSchema>>({ resolver: zodResolver(pwSchema) });
  if (!user) return null;
  return (
    <div className="space-y-6">
      <Card className="p-6"><h2 className="mb-4 text-lg font-bold">Email & password</h2><p className="mb-4 text-sm text-muted">Signed in as <strong>{user.email}</strong> {user.emailVerified ? <Badge tone="success">Verified</Badge> : <Badge tone="warning">Unverified</Badge>}</p>
        <form noValidate className="max-w-md space-y-4" onSubmit={handleSubmit(async () => { await new Promise((r) => setTimeout(r, 300)); reset(); toast("Password updated (mock)"); })}><Input label="Current password" type="password" autoComplete="current-password" error={errors.current?.message} {...register("current")} /><Input label="New password" type="password" autoComplete="new-password" error={errors.next?.message} {...register("next")} /><Button type="submit" loading={isSubmitting}>Update password</Button></form></Card>
      <Card className="p-6"><h2 className="mb-4 text-lg font-bold">Appearance & editor</h2>
        <div role="radiogroup" aria-label="Theme" className="mb-5 flex flex-wrap gap-2">{(["light", "dark", "contrast", "system"] as Theme[]).map((t) => <button key={t} role="radio" aria-checked={theme === t} type="button" onClick={() => setTheme(t)} className={cn("rounded-full border-2 px-4 py-2 text-sm font-extrabold capitalize transition-colors", theme === t ? "border-ref-ink bg-ref-pink text-ref-ink contrast:border-line contrast:bg-brand contrast:text-brand-fg" : "border-line")}>{t === "contrast" ? "High contrast" : t}</button>)}</div>
        <Switch checked={power} onChange={(v) => { setPower(v); localStorage.setItem(storageKey("power"), v ? "1" : "0"); }} label="Keyboard-first power mode" description="Hides tool labels and enables single-key tool shortcuts in the editor." /></Card>
      <Card className="border-danger/40 p-6"><h2 className="text-lg font-bold text-danger">Danger zone</h2><p className="mb-4 text-sm text-muted">Deleting your account permanently removes your projects and assets.</p><Button variant="danger" onClick={() => setDel(true)}>Delete account</Button></Card>
      <Modal open={del} onClose={() => setDel(false)} title="Delete your account?" description="This cannot be undone." size="sm" footer={<><Button variant="ghost" onClick={() => setDel(false)}>Cancel</Button><Button variant="danger" onClick={async () => { await adapters.users.deleteAccount(user.id); await signOut(); nav("/"); }}>Yes, delete</Button></>}><p className="text-sm text-muted">All projects, assets and team memberships will be removed.</p></Modal>
    </div>
  );
}

export function BillingSettings() {
  useSeo({ title: "Billing", path: "app/settings/billing", noindex: true });
  const { user, refresh } = useAuth();
  const { toast } = useToast();
  const { data: plans } = useAsync(() => adapters.billing.listPlans(), []);
  const { data: sub, reload, setData } = useAsync(() => adapters.billing.getSubscription(), []);
  const { data: invoices } = useAsync(() => adapters.billing.listInvoices(), []);
  const { data: pm } = useAsync(() => adapters.billing.getPaymentMethod(), []);
  const [pmOpen, setPmOpen] = useState(false);
  if (!sub || !plans || !user) return <Skeleton className="h-96" />;
  const cur = plans.find((p) => p.id === sub.planId);
  return (
    <div className="space-y-6">
      <Card className="p-6"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-sm text-muted">Current plan</p><h2 className="font-display text-3xl font-extrabold">{cur?.name} <span className="text-base font-medium text-muted">· {sub.interval === "year" ? "yearly" : "monthly"}</span></h2><p className="mt-1 text-sm text-muted">{sub.cancelAtPeriodEnd ? `Cancels on ${new Date(sub.renewsAt ?? "").toLocaleDateString()}` : sub.renewsAt ? `Renews on ${new Date(sub.renewsAt).toLocaleDateString()}` : "Free forever"}</p></div>
        {sub.planId !== "free" && (sub.cancelAtPeriodEnd ? <Button variant="outline" onClick={async () => { setData(await adapters.billing.resume()); toast("Subscription resumed"); }}>Resume</Button> : <Button variant="outline" onClick={async () => { setData(await adapters.billing.cancel()); toast("Subscription will cancel at period end", "info"); }}>Cancel subscription</Button>)}</div></Card>
      <div className="grid gap-4 md:grid-cols-3">{plans.map((p) => <Card key={p.id} className={cn("p-5", p.id === sub.planId && "border-brand")}><h3 className="font-bold">{p.name}</h3><p className="font-display text-2xl font-extrabold">${p.monthly}<span className="text-sm font-medium text-muted">/mo</span></p><Button className="mt-3 w-full" size="sm" variant={p.id === sub.planId ? "secondary" : "outline"} disabled={p.id === sub.planId} onClick={async () => { const r = await adapters.billing.createCheckoutSession(p.id, "year"); if (r.completed) { await adapters.users.update(user.id, { plan: p.id }); await refresh(); reload(); toast(`Switched to ${p.name} (mock checkout)`); } }}>{p.id === sub.planId ? "Current" : "Switch"}</Button></Card>)}</div>
      <Card className="flex flex-wrap items-center justify-between gap-3 p-6"><div><h2 className="font-bold">Payment method</h2><p className="text-sm text-muted">{pm ? `${pm.brand} •••• ${pm.last4} · exp ${pm.expMonth}/${pm.expYear}` : "No card on file"}</p></div><Button variant="outline" onClick={() => setPmOpen(true)}>Update</Button></Card>
      <Card className="overflow-x-auto"><h2 className="p-6 pb-0 font-bold">Invoices</h2><table className="w-full min-w-[480px] text-left text-sm"><thead><tr className="text-xs text-muted"><th scope="col" className="p-4">Invoice</th><th scope="col" className="p-4">Date</th><th scope="col" className="p-4">Amount</th><th scope="col" className="p-4">Status</th><th scope="col" className="p-4"><span className="sr-only">Download</span></th></tr></thead><tbody>{invoices?.map((i) => <tr key={i.id} className="border-t border-line"><td className="p-4 font-semibold">{i.id}<span className="block text-xs font-normal text-muted">{i.description}</span></td><td className="p-4">{new Date(i.date).toLocaleDateString()}</td><td className="p-4">${i.amount}</td><td className="p-4"><Badge tone={i.status === "paid" ? "success" : "neutral"}>{i.status}</Badge></td><td className="p-4 text-right"><Button size="sm" variant="ghost" onClick={() => toast("PDF download is mocked", "info")}>Download</Button></td></tr>)}</tbody></table></Card>
      <Modal open={pmOpen} onClose={() => setPmOpen(false)} title="Update payment method" description="Mock form — connect your payment provider's hosted fields here." size="sm" footer={<Button onClick={async () => { await adapters.billing.updatePaymentMethod({ brand: "Mastercard", last4: "4444", expMonth: 12, expYear: 2029 }); setPmOpen(false); toast("Card updated (mock)"); }}>Save card</Button>}><div className="space-y-3"><Input label="Card number" placeholder="4242 4242 4242 4242" inputMode="numeric" /><div className="grid grid-cols-2 gap-3"><Input label="Expiry" placeholder="MM / YY" /><Input label="CVC" placeholder="123" /></div></div></Modal>
    </div>
  );
}

const NOTE_LABELS: Record<string, string> = { comments: "Comments & mentions", exports: "Export finished", product: "Product updates", weekly: "Weekly digest" };
export function NotificationSettings() {
  useSeo({ title: "Notification settings", path: "app/settings/notifications", noindex: true });
  const { toast } = useToast();
  const { data, setData } = useAsync(() => adapters.notifications.getPreferences(), []);
  if (!data) return <Skeleton className="h-64" />;
  const set = (ch: keyof NotificationPrefs, k: string, v: boolean) => { const n = { ...data, [ch]: { ...data[ch], [k]: v } }; setData(n); void adapters.notifications.setPreferences(n).then(() => toast("Preferences saved")); };
  return (
    <div className="grid gap-6 md:grid-cols-2">{(["email", "push"] as const).map((ch) => <Card key={ch} className="space-y-5 p-6"><h2 className="text-lg font-bold capitalize">{ch}</h2>{Object.keys(NOTE_LABELS).map((k) => <Switch key={k} label={NOTE_LABELS[k]} checked={data[ch][k] ?? false} onChange={(v) => set(ch, k, v)} />)}</Card>)}</div>
  );
}

const INTEGRATIONS = [{ id: "drive", name: "Cloud Drive", text: "Import photos and save exports to your drive." }, { id: "social", name: "Social Publisher", text: "Publish scheduled posts directly to your accounts." }, { id: "stock", name: "Stock Library", text: "Search millions of royalty-free photos inside the editor." }];
export function IntegrationSettings() {
  useSeo({ title: "Integrations", path: "app/settings/integrations", noindex: true });
  const { toast } = useToast();
  const KEY = storageKey("integrations");
  const [on, setOn] = useState<string[]>(() => JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[]);
  const toggle = (id: string) => { const n = on.includes(id) ? on.filter((x) => x !== id) : [...on, id]; setOn(n); localStorage.setItem(KEY, JSON.stringify(n)); toast(on.includes(id) ? "Disconnected" : "Connected (mock)"); };
  return <div className="grid gap-4 md:grid-cols-3">{INTEGRATIONS.map((i) => <Card key={i.id} className="flex flex-col p-6"><Plug className="mb-3 h-7 w-7 text-brand" aria-hidden /><h2 className="font-bold">{i.name}</h2><p className="mt-1 flex-1 text-sm text-muted">{i.text}</p><Button className="mt-4" variant={on.includes(i.id) ? "secondary" : "outline"} onClick={() => toggle(i.id)}>{on.includes(i.id) ? "Disconnect" : "Connect"}</Button></Card>)}</div>;
}

interface ApiKey { id: string; name: string; key: string; created: string }
export function ApiKeySettings() {
  useSeo({ title: "API keys", path: "app/settings/api-keys", noindex: true });
  const { toast } = useToast();
  const KEY = storageKey("apikeys");
  const [keys, setKeys] = useState<ApiKey[]>(() => JSON.parse(localStorage.getItem(KEY) ?? "[]") as ApiKey[]);
  const [name, setName] = useState("");
  const persist = (k: ApiKey[]) => { setKeys(k); localStorage.setItem(KEY, JSON.stringify(k)); };
  return (
    <div className="space-y-6"><Card className="p-6"><h2 className="mb-1 text-lg font-bold">Create API key</h2><p className="mb-4 text-sm text-muted">Keys are generated locally for this demo. Your real adapter should create and hash keys on the server.</p><div className="flex flex-wrap items-end gap-3"><div className="min-w-56 flex-1"><Input label="Key name" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} /></div><Button icon={<KeyRound className="h-4 w-4" />} disabled={!name.trim()} onClick={() => { persist([{ id: `k_${Date.now()}`, name: name.trim().replace(/[<>]/g, ""), key: `lum_live_${crypto.randomUUID().replace(/-/g, "")}`, created: new Date().toISOString() }, ...keys]); setName(""); }}>Generate</Button></div></Card>
      <Card><ul className="divide-y divide-line">{keys.length === 0 && <li className="p-6 text-sm text-muted">No keys yet.</li>}{keys.map((k) => <li key={k.id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div><p className="font-semibold">{k.name}</p><p className="font-mono text-xs text-muted">{k.key.slice(0, 14)}…{k.key.slice(-4)}</p></div><div className="flex gap-2"><Button size="sm" variant="outline" icon={<Copy className="h-4 w-4" />} onClick={() => void navigator.clipboard.writeText(k.key).then(() => toast("Key copied"))}>Copy</Button><Button size="sm" variant="ghost" className="!text-danger" onClick={() => persist(keys.filter((x) => x.id !== k.id))}>Revoke</Button></div></li>)}</ul></Card></div>
  );
}
