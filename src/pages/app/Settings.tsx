import { useState } from "react";
import { NavLink,Outlet,useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { storageKey } from "@/config/brand";
import { adapters } from "@/lib/adapters";
import { useAuth } from "@/context/AuthContext";
import { useSeo } from "@/hooks/useSeo";
import { useTheme,type Theme } from "@/components/ThemeProvider";
import { Button } from "@/components/ui/button";
import { Input,Switch } from "@/components/ui/form";
import { Modal,useToast } from "@/components/ui/overlay";
import { Badge, Card } from "@/components/ui/misc";
import { cn } from "@/utils/cn";

const TABS = [["profile", "Profile"], ["account", "Account"], ["billing", "Your plan"]];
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
  const [delError, setDelError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<z.infer<typeof pwSchema>>({ resolver: zodResolver(pwSchema) });
  if (!user) return null;
  return (
    <div className="space-y-6">
      <Card className="p-6"><h2 className="mb-4 text-lg font-bold">Email & password</h2><p className="mb-4 text-sm text-muted">Signed in as <strong>{user.email}</strong> {user.emailVerified ? <Badge tone="success">Verified</Badge> : <Badge tone="warning">Unverified</Badge>}</p>
        <form noValidate className="max-w-md space-y-4" onSubmit={handleSubmit(async (v) => { try { await adapters.auth.changePassword(v.current, v.next); reset(); toast("Password updated"); } catch (e) { toast(e instanceof Error ? e.message : "Could not update password", "error"); } })}><Input label="Current password" type="password" autoComplete="current-password" error={errors.current?.message} {...register("current")} /><Input label="New password" type="password" autoComplete="new-password" error={errors.next?.message} {...register("next")} /><Button type="submit" loading={isSubmitting}>Update password</Button></form></Card>
      <Card className="p-6"><h2 className="mb-4 text-lg font-bold">Appearance & editor</h2>
        <div role="radiogroup" aria-label="Theme" className="mb-5 flex flex-wrap gap-2">{(["light", "dark", "contrast", "system"] as Theme[]).map((t) => <button key={t} role="radio" aria-checked={theme === t} type="button" onClick={() => setTheme(t)} className={cn("rounded-full border-2 px-4 py-2 text-sm font-extrabold capitalize transition-colors", theme === t ? "border-ref-ink bg-ref-pink text-ref-ink contrast:border-line contrast:bg-brand contrast:text-brand-fg" : "border-line")}>{t === "contrast" ? "High contrast" : t}</button>)}</div>
        <Switch checked={power} onChange={(v) => { setPower(v); localStorage.setItem(storageKey("power"), v ? "1" : "0"); }} label="Keyboard-first power mode" description="Hides tool labels and enables single-key tool shortcuts in the editor." /></Card>
      <Card className="border-danger/40 p-6"><h2 className="text-lg font-bold text-danger">Danger zone</h2><p className="mb-4 text-sm text-muted">Deleting your account permanently removes your projects and assets.</p><Button variant="danger" onClick={() => setDel(true)}>Delete account</Button></Card>
      <Modal open={del} onClose={() => setDel(false)} title="Delete your account?" description="This cannot be undone." size="sm" footer={<><Button variant="ghost" onClick={() => setDel(false)}>Cancel</Button><Button variant="danger" disabled={deleting} onClick={async () => { setDeleting(true); setDelError(""); try { await adapters.users.deleteAccount(user.id); await signOut(); nav("/"); } catch (e) { setDelError(e instanceof Error ? e.message : "Could not delete your account."); setDeleting(false); } }}>{deleting ? "Deleting…" : "Yes, delete"}</Button></>}><p className="text-sm text-muted">All your projects and uploaded files will be removed.</p>{delError && <p role="alert" className="mt-3 text-sm font-bold text-danger">{delError}</p>}</Modal>
    </div>
  );
}

export function BillingSettings() {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-black tracking-tight">
          Your plan
        </h2>
        <p className="mt-2 text-sm text-muted">
          Your Lumorama creative tools and access.
        </p>
      </div>

      <div className="rounded-3xl border-2 border-line bg-surface p-5 shadow-lift sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="rounded-full border-2 border-[#111] bg-[#a0e820] px-4 py-2 text-xs font-black uppercase text-[#111]">
            Free plan · Active
          </span>
          <span className="font-display text-4xl">$0</span>
        </div>

        <h3 className="mt-6 text-xl font-black">
          Lumorama Free
        </h3>

        <p className="mt-3 text-sm leading-relaxed text-muted">
          Enjoy photo editing, video editing, design tools
          and local editing commands without a subscription.
        </p>

        <div className="mt-5 rounded-2xl border-2 border-[#111] bg-[#e7e0ff] p-4 text-[#111]">
          <h4 className="text-sm font-black">AI usage</h4>
          <p className="mt-2 text-xs leading-relaxed">
            Local editing commands are free to use.
            Cloud-powered editing is not connected yet.
          </p>
        </div>

        <p className="mt-6 text-xs font-semibold text-muted">
          No payment method or subscription is required.
        </p>
      </div>
    </div>
  );
}

