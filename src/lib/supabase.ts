import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabaseConfigured = Boolean(url && key);

// Placeholders keep the app loading if the env vars are missing; auth calls then fail with a clear message.
// Back from Google or an email confirmation link: open the dashboard.
if (typeof window !== "undefined") {
  try {
    const reset = Number(localStorage.getItem("lumorama-reset"));
    if (reset && Date.now() - reset < 86_400_000 && new URLSearchParams(window.location.search).has("code")) {
      localStorage.removeItem("lumorama-reset");
      localStorage.removeItem("lumorama-after-auth");
      window.history.replaceState(null, "", "/reset-password" + window.location.search);
    }
    const started = Number(localStorage.getItem("lumorama-after-auth"));
    if (started && Date.now() - started < 86_400_000 && new URLSearchParams(window.location.search).has("code")) {
      localStorage.removeItem("lumorama-after-auth");
      window.history.replaceState(null, "", "/app" + window.location.search);
    }
  } catch { /* storage unavailable */ }
}

export const supabase = createClient(url || "http://localhost:54321", key || "missing-key", {
  auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});
