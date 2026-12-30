import type { CloudDependencies } from "./cloud.ts";
import { OUTPUT_TOKEN_BUDGET } from "./cloud.ts";
import type { CloudProvider, ProviderTransport } from "./providerTypes.ts";
import type { UsageLedger } from "./usageLifecycle.ts";

const hosts: Record<CloudProvider, string> = {
  openai: "api.openai.com",
  gemini: "generativelanguage.googleapis.com",
};

export function supabaseLedger(
  supabaseURL: string,
  serviceKey: string,
  send: typeof fetch = fetch,
): UsageLedger {
  const base = supabaseURL.replace(/\/+$/, "");

  async function call(name: string, body: Record<string, unknown>): Promise<unknown> {
    try {
      const response = await send(`${base}/rest/v1/rpc/${name}`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          apikey: serviceKey,
          authorization: `Bearer ${serviceKey}`,
        },
        body: JSON.stringify(body),
        redirect: "error",
        signal: AbortSignal.timeout(8000),
      });

      return response.ok ? await response.json() : null;
    } catch {
      return null;
    }
  }

  return {
    async reserve(input) {
      const result = await call("lumorama_ai_reserve", {
        p_user: input.userId,
        p_request: input.requestId,
        p_provider: input.provider,
        p_model: input.model,
        p_tokens: input.maximum.tokens,
        p_generations: input.maximum.generations,
        p_analyses: input.maximum.imageAnalyses,
        p_spend: input.maximum.spendingMicros,
      });

      if (result === "RESERVED" || result === "DUPLICATE" || result === "LIMIT_REACHED") {
        return result;
      }

      return "DISABLED";
    },

    async settle(userId, requestId, actual) {
      const result = await call("lumorama_ai_settle", {
        p_user: userId,
        p_request: requestId,
        p_tokens: actual.tokens,
        p_generations: actual.generations,
        p_analyses: actual.imageAnalyses,
        p_spend: actual.spendingMicros,
      });

      return result === "SETTLED" ? "SETTLED" : "OVERRUN";
    },
  };
}

export function providerTransport(
  keys: Partial<Record<CloudProvider, string>>,
  send: typeof fetch = fetch,
): ProviderTransport {
  return async (request, signal) => {
    const url = new URL(request.endpoint);
    const key = keys[request.provider];

    if (
      url.protocol !== "https:" || url.hostname !== hosts[request.provider] ||
      url.port !== "" || url.username !== "" || url.password !== "" || !key
    ) {
      throw new Error("Provider request is not allowed.");
    }

    const headers: Record<string, string> = { "content-type": "application/json" };

    if (request.provider === "openai") headers.authorization = `Bearer ${key}`;
    else headers["x-goog-api-key"] = key;

    const response = await send(url.href, {
      method: "POST",
      headers,
      body: JSON.stringify(request.body),
      redirect: "error",
      signal,
    });

    if (!response.ok) throw new Error("Provider request failed.");

    return await response.json();
  };
}

export function cloudFromEnvironment(
  env: { get(name: string): string | undefined },
): CloudDependencies | undefined {
  const text = (name: string) => env.get(name)?.trim() || undefined;
  const count = (name: string) => {
    const value = text(name);
    if (!value || !/^[1-9][0-9]{0,15}$/.test(value)) return undefined;
    return Number.isSafeInteger(Number(value)) ? Number(value) : undefined;
  };

  const url = text("SUPABASE_URL");
  const serviceKey = text("SUPABASE_SERVICE_ROLE_KEY");

  if (
    text("LUMORAMA_CLOUD_ENABLED") !== "true" ||
    text("LUMORAMA_USAGE_ENFORCEMENT_READY") !== "true" ||
    !url || !url.startsWith("https://") || !serviceKey
  ) {
    return undefined;
  }

  const tokens = count("LUMORAMA_LIMIT_TOKENS") ?? Number.MAX_SAFE_INTEGER;
  const generations = count("LUMORAMA_LIMIT_GENERATIONS") ?? Number.MAX_SAFE_INTEGER;
  const imageAnalyses = count("LUMORAMA_LIMIT_IMAGE_ANALYSES") ?? Number.MAX_SAFE_INTEGER;
  const requests = count("LUMORAMA_LIMIT_REQUESTS") ?? Number.MAX_SAFE_INTEGER;
  const spendingMicros = count("LUMORAMA_LIMIT_SPENDING_MICROS") ?? Number.MAX_SAFE_INTEGER;
  const inputMicrosPerMillion = count("LUMORAMA_PRICE_INPUT_MICROS_PER_MILLION");
  const outputMicrosPerMillion = count("LUMORAMA_PRICE_OUTPUT_MICROS_PER_MILLION");
  const otherMicrosPerMillion = count("LUMORAMA_PRICE_OTHER_MICROS_PER_MILLION");

  if (
    !tokens || !generations || !imageAnalyses || !requests || !spendingMicros ||
    !inputMicrosPerMillion || !outputMicrosPerMillion || !otherMicrosPerMillion
  ) {
    return undefined;
  }

  const keys: Partial<Record<CloudProvider, string>> = {};
  const models: Partial<Record<CloudProvider, string>> = {};

  for (const provider of ["openai", "gemini"] as const) {
    const prefix = `LUMORAMA_${provider.toUpperCase()}`;
    const key = text(`${prefix}_API_KEY`);
    const model = text(`${prefix}_MODEL`);

    if (key && model) {
      keys[provider] = key;
      models[provider] = model;
    }
  }

  if (!keys.openai && !keys.gemini) return undefined;

  return {
    ledger: supabaseLedger(url, serviceKey),
    transport: providerTransport(keys),
    availability: {
      openai: !!keys.openai,
      gemini: !!keys.gemini,
      preferred: keys.openai ? "openai" : "gemini",
    },
    models,
    outputTokenBudget: OUTPUT_TOKEN_BUDGET,
    pricing: { inputMicrosPerMillion, outputMicrosPerMillion, otherMicrosPerMillion },
    limits: { tokens, generations, imageAnalyses, requests, spendingMicros },
  };
}
