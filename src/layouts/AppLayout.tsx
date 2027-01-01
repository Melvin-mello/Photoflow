import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { BookmarkCheck,FolderKanban,Home,ImageIcon,LogOut,Palette,Plus,Settings,Shield,Sparkles } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Logo } from "@/components/Logo";
import { ThemeMenu } from "@/layouts/MarketingLayout";
import { NewDesignModal } from "@/components/app/NewDesignModal";
import { CoffeeButton } from "@/components/support/CoffeeButton";
import { Guide } from "@/components/guide/Guide";
import { SkipLink } from "@/components/shell/SkipLink";
import { Button } from "@/components/ui/button";
import { Menu } from "@/components/ui/overlay";
import { Avatar,Badge } from "@/components/ui/misc";
import { cn } from "@/utils/cn";

const NAV = [{ to: "/app", label: "Home", icon: Home, end: true }, { to: "/app/projects", label: "Projects", icon: FolderKanban }, { to: "/app/templates/saved", label: "Saved templates", icon: BookmarkCheck }, { to: "/app/studio", label: "AI Studio", icon: Sparkles }, { to: "/app/assets", label: "Assets", icon: ImageIcon }, { to: "/app/brand-kit", label: "Brand kit", icon: Palette }, { to: "/app/settings/profile", label: "Settings", icon: Settings }];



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
      </aside>
      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b-2 border-[color:var(--ui-nav-line)] bg-[color:var(--ui-nav-glass)] px-4 backdrop-blur-[var(--ui-nav-blur)] shadow-[var(--ui-nav-shadow)] sm:px-6">
          <div className="lg:hidden"><Logo to="/app" /></div>
          <div className="hidden lg:block"><Badge tone="neutral">{user.plan.toUpperCase()}</Badge></div>
          <div className="flex items-center gap-1">
            <Button size="sm" className="lg:hidden" icon={<Plus className="h-4 w-4" />} onClick={() => setNewOpen(true)}>New</Button>
            <Guide />
            <CoffeeButton />
            <ThemeMenu />
            <Menu label="Account menu" trigger={<Avatar name={user.name} src={user.avatarUrl} />} items={[{ label: "Profile settings", onSelect: () => nav("/app/settings/profile") }, { label: "Your plan", onSelect: () => nav("/app/settings/billing") }, { label: "Log out", icon: <LogOut className="h-4 w-4" />, danger: true, onSelect: () => void signOut().then(() => nav("/")) }]} />
          </div>
        </header>
        <main id="app-main" tabIndex={-1} className="flex-1 px-4 py-6 pb-24 sm:px-8 lg:pb-10"><Outlet /></main>
        <nav aria-label="App navigation" className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t-[3px] border-line bg-surface px-2 py-1.5 lg:hidden">
          {NAV.filter((n) => ["/app", "/app/projects", "/app/studio", "/app/assets", "/app/brand-kit", "/app/schedule", "/app/settings/profile"].includes(n.to)).map((n) => <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => cn("flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl px-0.5 py-1.5 text-center text-[10px] font-extrabold transition-colors sm:px-3 sm:text-[11px]", isActive ? "bg-brand text-brand-fg" : "text-fg hover:bg-ref-green hover:text-ref-ink")}><n.icon className="h-5 w-5" aria-hidden />{n.label.split(" ")[0]}</NavLink>)}
        </nav>
      </div>
      <NewDesignModal open={newOpen} onClose={() => setNewOpen(false)} />
      
    </div>
  );
}
