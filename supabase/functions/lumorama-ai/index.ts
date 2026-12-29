import { gateway } from "./gateway.ts";
import { cloudFromEnvironment } from "./production.ts";

const allowedOrigins = (
  Deno.env.get("LUMORAMA_ALLOWED_ORIGINS") ?? ""
)
  .split(",")
  .map(origin => origin.trim())
  .filter(Boolean);

const handle = gateway({
  auth: {
    supabaseURL: Deno.env.get("SUPABASE_URL") ?? "",
    publishableKey:
      Deno.env.get("LUMORAMA_SUPABASE_PUBLISHABLE_KEY") ??
      Deno.env.get("SUPABASE_ANON_KEY") ??
      "",
  },
  allowedOrigins,
  cloud: cloudFromEnvironment(Deno.env),
});

Deno.serve(handle);
