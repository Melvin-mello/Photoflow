// @vitest-environment jsdom
import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import App from "@/App";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ToastProvider } from "@/components/ui/overlay";
import { I18nProvider } from "@/i18n";
import { adapters } from "@/lib/adapters";

/** Render-every-route smoke test: no route may crash or hit the error boundary. */
beforeAll(async () => {
  window.scrollTo = vi.fn();
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined, onchange: null, dispatchEvent: () => false })) as typeof window.matchMedia;
  class IO { observe() { /* noop */ } unobserve() { /* noop */ } disconnect() { /* noop */ } }
  (globalThis as unknown as { IntersectionObserver: typeof IO }).IntersectionObserver = IO;
  (globalThis as unknown as { ResizeObserver: typeof IO }).ResizeObserver = IO;
  Element.prototype.scrollIntoView = vi.fn();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  await adapters.auth.signIn({ email: "demo@lumora.example", password: "demo" });
});
afterEach(cleanup);

const ROUTES = [
  "/", "/features", "/features/photo-editor", "/features/collage-maker", "/features/video-editor", "/features/resize", "/features/filters", "/features/retouch", "/features/background-remover", "/features/ai-tools",
  "/templates", "/templates/quote-post-blush", "/pricing", "/download", "/blog", "/blog/color-theory-for-everyday-creators", "/about", "/careers", "/press", "/contact",
  "/help", "/help/editing", "/help/editing/use-filters", "/faq", "/changelog", "/roadmap", "/community", "/creators", "/affiliates", "/enterprise", "/status",
  "/legal/privacy", "/legal/terms", "/legal/cookies", "/legal/dmca", "/legal/accessibility", "/design-system", "/s/quote-post-blush", "/500", "/maintenance", "/nope",
  "/login", "/signup", "/forgot-password", "/reset-password", "/verify-email", "/onboarding",
  "/app", "/app/projects", "/app/assets", "/app/brand-kit", "/app/templates/saved", "/app/schedule", "/app/analytics", "/app/team",
  "/app/settings/profile", "/app/settings/account", "/app/settings/billing", "/app/settings/notifications", "/app/settings/integrations", "/app/settings/api-keys",
  "/app/editor/p_1", "/admin", "/admin/users", "/admin/templates", "/admin/blog", "/admin/support",
];

describe("every route renders", () => {
  for (const route of ROUTES) {
    it(route, async () => {
      window.location.hash = `#${route}`;
      const { container } = render(<ThemeProvider><I18nProvider><ToastProvider><AuthProvider><App /></AuthProvider></ToastProvider></I18nProvider></ThemeProvider>);
      await waitFor(() => expect(container.querySelector("h1, h2, [aria-label='Editor tools'], [role='status'][aria-label='Loading editor']")).not.toBeNull(), { timeout: 4000 });
      // /500 is itself an error page whose heading uses this phrase; everything else must not hit the boundary.
      if (route !== "/500") expect(container.textContent ?? "").not.toContain("Something went wrong");
    }, 8000);
  }
});
