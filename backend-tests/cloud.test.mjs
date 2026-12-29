import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { gateway } from "../supabase/functions/lumorama-ai/gateway.ts";
import { parseAIRequest } from "../supabase/functions/lumorama-ai/validation.ts";
import { editorContext } from "../supabase/functions/lumorama-ai/intelligence.ts";
import { cloudFromEnvironment, providerTransport, supabaseLedger } from "../supabase/functions/lumorama-ai/production.ts";

let checks = 0;
const eq = (a, b, m) => { checks++; assert.deepEqual(a, b, m); };
const no = async fn => { checks++; await assert.rejects(fn); };
const origin = "https://example.invalid";
const userId = "11111111-1111-4111-8111-111111111111";
const json = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { "content-type": "application/json" } });
const limits = { tokens: 1e6, generations: 100, imageAnalyses: 100, requests: 100, spendingMicros: 1e7 };
const pricing = { inputMicrosPerMillion: 2e6, outputMicrosPerMillion: 8e6, otherMicrosPerMillion: 2e6 };
const operations = [{ field: "warmth", value: 18 }, { field: "contrast", value: 12 }];
const proposal = { message: "Warmer.", operations };
const body = (extra = {}) => ({
  version: 1, requestId: randomUUID(), provider: "auto", task: "photo_edit", prompt: "Warmer",
  history: [], imageConsent: false,
  project: { mode: "photo", width: 1080, height: 1080, selectedLayer: { id: "l_1", type: "image", locked: false }, adjustments: { warmth: 40 } },
  ...extra,
});
const openai = { status: "completed", output: [{ type: "message", role: "assistant", content: [{ type: "output_text", text: JSON.stringify(proposal) }] }], usage: { input_tokens: 150, output_tokens: 60, total_tokens: 210 } };
const gemini = { candidates: [{ finishReason: "STOP", content: { role: "model", parts: [{ text: JSON.stringify(proposal) }] } }], usageMetadata: { promptTokenCount: 140, candidatesTokenCount: 50, totalTokenCount: 205 } };

async function go(o = {}) {
  const calls = { reserve: [], settle: [], send: 0 };
  const cloud = {
    ledger: {
      async reserve(i) { calls.reserve.push(i); if (o.reserveThrows) throw new RangeError("secret-detail"); return o.reserve ?? "RESERVED"; },
      async settle(u, r, actual) { calls.settle.push(actual); return o.settle ?? "SETTLED"; },
    },
    transport: async p => { calls.send++; if (o.sendThrows) throw new RangeError("secret-detail"); return p.provider === "openai" ? openai : gemini; },
    availability: o.availability ?? { openai: true, gemini: false, preferred: "openai" },
    models: { openai: "offline-model", gemini: "offline-model" },
    outputTokenBudget: 512, pricing: o.pricing ?? pricing, limits: o.limits ?? limits,
  };
  const handle = gateway(
    { auth: { supabaseURL: "https://testproject.supabase.co", publishableKey: "placeholder" }, allowedOrigins: [origin], ...(o.off ? {} : { cloud }) },
    async () => json({ id: userId, is_anonymous: false }),
  );
  const input = o.input ?? body();
  const res = await handle(new Request("https://functions.example.invalid/", {
    method: "POST",
    headers: { origin, "content-type": "application/json", authorization: "Bearer local_test_session_placeholder" },
    body: typeof input === "string" ? input : JSON.stringify(input),
  }));
  const data = await res.json();
  return { status: res.status, data, calls, input };
}

async function fails(o, status, code, reserved) {
  const r = await go(o);
  eq([r.status, r.data.error?.code], [status, code], JSON.stringify(r.data));
  eq(r.calls.reserve.length, reserved);
  eq(JSON.stringify(r.data).includes("secret-detail"), false);
  return r;
}

const ok = await go();
eq(ok.status, 200, JSON.stringify(ok.data));
eq(ok.data.proposal.operations, operations);
eq(ok.data.proposal.targetLayerId, "l_1");
eq(ok.calls.reserve[0].maximum, { requests: 1, tokens: 40512, generations: 0, imageAnalyses: 0, spendingMicros: 84096 });
eq(ok.calls.settle[0], { requests: 1, tokens: 210, generations: 0, imageAnalyses: 0, spendingMicros: 780 });

const gem = await go({ availability: { openai: false, gemini: true, preferred: "gemini" } });
eq([gem.status, gem.data.provider], [200, "gemini"], JSON.stringify(gem.data));
eq(gem.calls.settle[0].spendingMicros, 710);

await fails({ reserve: "LIMIT_REACHED" }, 429, "USAGE_LIMIT_REACHED", 1);
await fails({ reserve: "DUPLICATE" }, 409, "DUPLICATE_REQUEST", 1);
await fails({ reserve: "DISABLED" }, 503, "CLOUD_DISABLED", 1);
eq((await fails({ sendThrows: true }, 503, "PROVIDER_UNAVAILABLE", 1)).calls.settle.length, 0);
await fails({ settle: "OVERRUN" }, 503, "PROVIDER_UNAVAILABLE", 1);
await fails({ reserveThrows: true }, 500, "INTERNAL_ERROR", 1);
await fails({ pricing: { inputMicrosPerMillion: 0, outputMicrosPerMillion: 0, otherMicrosPerMillion: 0 } }, 500, "INTERNAL_ERROR", 0);
await fails({ limits: { ...limits, tokens: null } }, 503, "USAGE_POLICY_REQUIRED", 0);
await fails({ input: body({ provider: "gemini" }) }, 503, "PROVIDER_UNAVAILABLE", 0);
await fails({ input: body({ task: "image_generation" }) }, 400, "INVALID_REQUEST", 0);
await fails({ off: true }, 503, "CLOUD_DISABLED", 0);
await fails({ input: "x".repeat(33000) }, 413, "REQUEST_TOO_LARGE", 0);

eq(JSON.parse(editorContext(parseAIRequest(body()))).currentAdjustments, { warmth: 40 });
for (const bad of [{ warmth: 101 }, { warmth: 1.5 }, { hue: 1 }, null]) {
  const b = body();
  b.project.adjustments = bad;
  checks++; assert.throws(() => parseAIRequest(b));
}

const ENV = {
  LUMORAMA_CLOUD_ENABLED: "true", LUMORAMA_USAGE_ENFORCEMENT_READY: "true",
  SUPABASE_URL: "https://testproject.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "placeholder",
  LUMORAMA_OPENAI_API_KEY: "placeholder", LUMORAMA_OPENAI_MODEL: "offline-model",
};
for (const n of ["TOKENS", "GENERATIONS", "IMAGE_ANALYSES", "REQUESTS", "SPENDING_MICROS"]) ENV["LUMORAMA_LIMIT_" + n] = "1000";
for (const n of ["INPUT", "OUTPUT", "OTHER"]) ENV[`LUMORAMA_PRICE_${n}_MICROS_PER_MILLION`] = "1000";
const read = v => cloudFromEnvironment({ get: n => v[n] });
eq(!!read(ENV), true);
for (const name of Object.keys(ENV)) { const c = { ...ENV }; delete c[name]; eq(read(c), undefined, name); }

const max = { requests: 1, tokens: 5, generations: 0, imageAnalyses: 0, spendingMicros: 5 };
const ledger = v => supabaseLedger("https://testproject.supabase.co", "k", async () => v);
const reservation = { userId, requestId: randomUUID(), provider: "openai", model: "m", maximum: max };
eq(await ledger(json("RESERVED")).reserve(reservation), "RESERVED");
eq(await ledger(json("junk")).reserve(reservation), "DISABLED");
eq(await ledger(json("RESERVED", 500)).reserve(reservation), "DISABLED");
eq(await ledger(json("SETTLED")).settle(userId, "r", max), "SETTLED");
eq(await ledger(json("CONFLICT")).settle(userId, "r", max), "OVERRUN");

const send = providerTransport({ openai: "k" }, async () => json({ a: 1 }));
const signal = new AbortController().signal;
eq(await send({ provider: "openai", endpoint: "https://api.openai.com/v1/responses", body: {} }, signal), { a: 1 });
for (const endpoint of ["http://api.openai.com/x", "https://api.openai.com.evil.invalid/x", "https://a:b@api.openai.com/x"]) {
  await no(() => send({ provider: "openai", endpoint, body: {} }, signal));
}
console.log("cloud checks passed:", checks);
