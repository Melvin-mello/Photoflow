import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Contrast, Globe, Menu as MenuIcon, Moon, Sun, X } from "lucide-react";
import { BRAND } from "@/config/brand";
import { useI18n, LOCALES } from "@/i18n";
import { useAuth } from "@/context/AuthContext";
import { useTheme, type Theme } from "@/components/ThemeProvider";
import { Logo } from "@/components/Logo";
import { ButtonLink } from "@/components/ui/button";
import { Menu } from "@/components/ui/overlay";
import { SkipLink } from "@/components/shell/SkipLink";
import { CookieBanner } from "@/components/shell/CookieBanner";
import { FeedbackWidget } from "@/components/shell/FeedbackWidget";
import { FEATURES } from "@/content/features";
import { cn } from "@/utils/cn";

export function ThemeMenu() {
  const { theme, setTheme } = useTheme();
  const Icon = theme === "dark" ? Moon : theme === "contrast" ? Contrast : Sun;
  const items = (["light", "dark", "contrast", "system"] as Theme[]).map((t) => ({
    label: t === "contrast" ? "High contrast" : t[0].toUpperCase() + t.slice(1),
    onSelect: () => setTheme(t),
  }));
  return <Menu label="Change theme" trigger={<span className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-surface-2"><Icon className="h-5 w-5" /></span>} items={items} />;
}

export function LocaleMenu() {
  const { setLocale } = useI18n();
  return (
    <Menu label="Change language" trigger={<span className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-surface-2"><Globe className="h-5 w-5" /></span>}
      items={LOCALES.map((l) => ({ label: l.label, onSelect: () => setLocale(l.id) }))} />
  );
}

const linkCls = ({ isActive }: { isActive: boolean }) => cn("rounded-full px-3.5 py-2 text-sm font-semibold transition hover:bg-surface-2", isActive ? "text-brand" : "text-fg");

function Header() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [mega, setMega] = useState(false);
  const loc = useLocation();
  useEffect(() => {
    setOpen(false);
    setMega(false);
  }, [loc.pathname]);

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-bg/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          <div className="relative" onMouseLeave={() => setMega(false)}>
            <button type="button" aria-expanded={mega} aria-haspopup="true" onMouseEnter={() => setMega(true)} onClick={() => setMega((v) => !v)} className="rounded-full px-3.5 py-2 text-sm font-semibold hover:bg-surface-2">
              {t("nav.features")}
            </button>
            {mega && (
              <div className="absolute left-0 top-full w-[560px] pt-2">
                <div className="grid grid-cols-2 gap-1 rounded-3xl border border-line bg-surface p-3 shadow-lift">
                  {FEATURES.map((f) => (
                    <Link key={f.slug} to={`/features/${f.slug}`} className="flex items-start gap-3 rounded-2xl p-3 hover:bg-surface-2">
                      <span className={cn("mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white", f.hue)}><f.icon className="h-5 w-5" aria-hidden /></span>
                      <span><span className="block text-sm font-bold">{f.title}</span><span className="block text-xs text-muted">{f.short}</span></span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
          <NavLink to="/templates" className={linkCls}>{t("nav.templates")}</NavLink>
          <NavLink to="/pricing" className={linkCls}>{t("nav.pricing")}</NavLink>
          <NavLink to="/blog" className={linkCls}>{t("nav.blog")}</NavLink>
          <NavLink to="/help" className={linkCls}>{t("nav.help")}</NavLink>
        </nav>
        <div className="flex items-center gap-1">
          <div className="hidden sm:flex"><LocaleMenu /><ThemeMenu /></div>
          {user ? (
            <ButtonLink to="/app" size="sm" className="hidden sm:inline-flex">{t("nav.openApp")}</ButtonLink>
          ) : (
            <>
              <ButtonLink to="/login" variant="ghost" size="sm" className="hidden sm:inline-flex">{t("nav.login")}</ButtonLink>
              <ButtonLink to="/signup" size="sm" variant="gradient">{t("nav.start")}</ButtonLink>
            </>
          )}
          <button type="button" className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-surface-2 lg:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            {open ? <X className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {open && (
        <nav aria-label="Mobile" className="border-t border-line bg-bg px-4 py-4 lg:hidden">
          <ul className="grid gap-1">
            {[["/features", t("nav.features")], ["/templates", t("nav.templates")], ["/pricing", t("nav.pricing")], ["/blog", t("nav.blog")], ["/help", t("nav.help")], ["/login", t("nav.login")]].map(([to, label]) => (
              <li key={to}><NavLink to={to} className={({ isActive }) => cn("block rounded-xl px-3 py-3 text-base font-semibold hover:bg-surface-2", isActive && "text-brand")}>{label}</NavLink></li>
            ))}
          </ul>
          <div className="mt-3 flex gap-2 border-t border-line pt-3"><LocaleMenu /><ThemeMenu /></div>
        </nav>
      )}
    </header>
  );
}

const COLS: { title: string; links: [string, string][] }[] = [
  { title: "Product", links: [["Photo editor", "/features/photo-editor"], ["Collage maker", "/features/collage-maker"], ["Video editor", "/features/video-editor"], ["Resize", "/features/resize"], ["Filters", "/features/filters"], ["AI tools", "/features/ai-tools"], ["Templates", "/templates"], ["Download", "/download"]] },
  { title: "Company", links: [["About", "/about"], ["Careers", "/careers"], ["Press", "/press"], ["Contact", "/contact"], ["Status", "/status"], ["Enterprise", "/enterprise"]] },
  { title: "Resources", links: [["Blog", "/blog"], ["Help center", "/help"], ["FAQ", "/faq"], ["Changelog", "/changelog"], ["Roadmap", "/roadmap"], ["Community", "/community"]] },
  { title: "Programs", links: [["Creators", "/creators"], ["Affiliates", "/affiliates"], ["Pricing", "/pricing"]] },
  { title: "Legal", links: [["Privacy", "/legal/privacy"], ["Terms", "/legal/terms"], ["Cookies", "/legal/cookies"], ["DMCA", "/legal/dmca"], ["Accessibility", "/legal/accessibility"]] },
];

function Footer() {
  const { t } = useI18n();
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.4fr_repeat(5,1fr)]">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-muted">{t("footer.tagline")}</p>
          <div className="mt-4 flex gap-1"><LocaleMenu /><ThemeMenu /></div>
        </div>
        {COLS.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h2 className="mb-3 font-sans text-sm font-bold">{c.title}</h2>
            <ul className="space-y-2">
              {c.links.map(([label, to]) => <li key={to}><Link className="text-sm text-muted hover:text-fg hover:underline" to={to}>{label}</Link></li>)}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-line py-5 text-center text-xs text-muted">© {new Date().getFullYear()} {BRAND.company} {t("footer.rights")}</div>
    </footer>
  );
}

export function MarketingLayout() {
  return (
    <>
      <SkipLink target="main" label="Skip to content" />
      <Header />
      <main id="main" tabIndex={-1}><Outlet /></main>
      <Footer />
      <CookieBanner />
      <FeedbackWidget className="bottom-20" />
    </>
  );
}
