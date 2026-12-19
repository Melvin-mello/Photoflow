import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { Bell, BookmarkCheck, CalendarDays, FolderKanban, Home, ImageIcon, LineChart, LogOut, Palette, Plus, Settings, Shield, Users } from "lucide-react";
import { adapters } from "@/lib/adapters";
import { useAuth } from "@/context/AuthContext";
import { useAsync } from "@/hooks/useAsync";
import { Logo } from "@/components/Logo";
import { ThemeMenu } from "@/layouts/MarketingLayout";
import { NewDesignModal } from "@/components/app/NewDesignModal";
import { SkipLink } from "@/components/shell/SkipLink";
import { FeedbackWidget } from "@/components/shell/FeedbackWidget";
import { Button } from "@/components/ui/button";
import { Menu } from "@/components/ui/overlay";
import { Avatar, Badge } from "@/components/ui/misc";
import { cn } from "@/utils/cn";

const NAV = [
  { to: "/app", label: "Home", icon: Home, end: true }, { to: "/app/projects", label: "Projects", icon: FolderKanban }, { to: "/app/templates/saved", label: "Saved templates", icon: BookmarkCheck },
  { to: "/app/assets", label: "Assets", icon: ImageIcon }, { to: "/app/brand-kit", label: "Brand kit", icon: Palette }, { to: "/app/schedule", label: "Schedule", icon: CalendarDays },
  { to: "/app/analytics", label: "Analytics", icon: LineChart }, { to: "/app/team", label: "Team", icon: Users }, { to: "/app/settings/profile", label: "Settings", icon: Settings },
];

function Notifications() {
  const { data, reload } = useAsync(() => adapters.notifications.list(), []);
  const unread = data?.filter((n) => !n.read).length ?? 0;
  return (
    <Menu label={`Notifications, ${unread} unread`} trigger={<span className="relative inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-ref-green hover:text-ref-ink"><Bell className="h-5 w-5" />{unread > 0 && <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-accent" />}</span>}
      items={[...(data ?? []).map((n) => ({ label: `${n.read ? "" : "● "}${n.title}`, onSelect: () => void adapters.notifications.markRead(n.id).then(reload) })), { label: "Mark all as read", onSelect: () => void adapters.notifications.markRead("all").then(reload) }]} />
  );
}

export function AppLayout() {
  const { user, signOut } = useAuth();
  const nav = useNavigate();
  const [newOpen, setNewOpen] = useState(false);
  if (!user) return null;
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[250px_1fr]">
      <SkipLink target="app-main" label="Skip to content" />
      <aside className="hidden border-r-[3px] border-line bg-surface lg:flex lg:flex-col" aria-label="App navigation">
        <div className="flex h-16 items-center px-5"><Logo to="/app" /></div>
        <div className="px-4"><Button className="w-full" variant="gradient" icon={<Plus className="h-4 w-4" />} onClick={() => setNewOpen(true)}>New design</Button></div>
        <nav className="mt-5 flex-1 space-y-0.5 px-3">
          {NAV.map((n) => <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-extrabold transition-colors", isActive ? "bg-brand text-brand-fg ring-2 ring-ref-ink" : "text-fg hover:bg-ref-green hover:text-ref-ink")}><n.icon className="h-5 w-5" aria-hidden />{n.label}</NavLink>)}
          {user.role === "admin" && <NavLink to="/admin" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-extrabold text-fg transition-colors hover:bg-ref-green hover:text-ref-ink"><Shield className="h-5 w-5" aria-hidden />Admin</NavLink>}
        </nav>
        <div className="m-4 rounded-2xl border-[3px] border-ref-ink bg-ref-yellow p-4 text-sm text-ref-ink shadow-soft"><p className="font-extrabold">{user.plan === "free" ? "Upgrade to Pro" : `${user.plan[0].toUpperCase()}${user.plan.slice(1)} plan`}</p><p className="mt-1 text-xs font-medium text-ref-ink">{user.plan === "free" ? "Unlock retouch, background remover & 4× export." : "Thanks for supporting us!"}</p>{user.plan === "free" && <Link to="/app/settings/billing" className="mt-2 inline-block text-xs font-extrabold text-ref-ink underline underline-offset-4">See plans</Link>}</div>
      </aside>
      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b-2 border-[color:var(--ui-nav-line)] bg-[color:var(--ui-nav-glass)] px-4 backdrop-blur-[var(--ui-nav-blur)] shadow-[var(--ui-nav-shadow)] sm:px-6">
          <div className="lg:hidden"><Logo to="/app" /></div>
          <div className="hidden lg:block"><Badge tone="neutral">{user.plan.toUpperCase()}</Badge></div>
          <div className="flex items-center gap-1">
            <Button size="sm" className="lg:hidden" icon={<Plus className="h-4 w-4" />} onClick={() => setNewOpen(true)}>New</Button>
            <ThemeMenu /><Notifications />
            <Menu label="Account menu" trigger={<Avatar name={user.name} src={user.avatarUrl} />} items={[{ label: "Profile settings", onSelect: () => nav("/app/settings/profile") }, { label: "Billing", onSelect: () => nav("/app/settings/billing") }, { label: "Log out", icon: <LogOut className="h-4 w-4" />, danger: true, onSelect: () => void signOut().then(() => nav("/")) }]} />
          </div>
        </header>
        <main id="app-main" tabIndex={-1} className="flex-1 px-4 py-6 pb-24 sm:px-8 lg:pb-10"><Outlet /></main>
        <nav aria-label="App navigation" className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t-[3px] border-line bg-surface px-2 py-1.5 lg:hidden">
          {NAV.filter((n) => ["/app", "/app/projects", "/app/assets", "/app/brand-kit", "/app/schedule", "/app/settings/profile"].includes(n.to)).map((n) => <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => cn("flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl px-0.5 py-1.5 text-center text-[10px] font-extrabold transition-colors sm:px-3 sm:text-[11px]", isActive ? "bg-brand text-brand-fg" : "text-fg hover:bg-ref-green hover:text-ref-ink")}><n.icon className="h-5 w-5" aria-hidden />{n.label.split(" ")[0]}</NavLink>)}
        </nav>
      </div>
      <NewDesignModal open={newOpen} onClose={() => setNewOpen(false)} />
      <FeedbackWidget className="bottom-20 lg:bottom-4" />
    </div>
  );
}
