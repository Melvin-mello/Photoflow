import test from "node:test";
import assert from "node:assert/strict";
import { gateway } from "../supabase/functions/lumorama-ai/gateway.ts";
import { cloudFromEnvironment } from "../supabase/functions/lumorama-ai/production.ts";

test("image reaches provider, tools return, no default limits", async () => {
  const env = { LUMORAMA_CLOUD_ENABLED: "true", LUMORAMA_USAGE_ENFORCEMENT_READY: "true",
    SUPABASE_URL: "https://abc.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "service",
    LUMORAMA_PRICE_INPUT_MICROS_PER_MILLION: "1", LUMORAMA_PRICE_OUTPUT_MICROS_PER_MILLION: "1",
    LUMORAMA_PRICE_OTHER_MICROS_PER_MILLION: "1", LUMORAMA_OPENAI_API_KEY: "k", LUMORAMA_OPENAI_MODEL: "m" };
  const cloud = cloudFromEnvironment({ get: (n) => env[n] });
  assert.equal(cloud.limits.requests, Number.MAX_SAFE_INTEGER);
  let sent;
  cloud.ledger = { reserve: async () => "RESERVED", settle: async () => "SETTLED" };
  cloud.transport = async (request) => {
    sent = request.body;
    const text = JSON.stringify({ message: "ok", operations: [], actions: [
      { tool: "crop", value: "1:1", amount: 0 }, { tool: "crop", value: "bad", amount: 0 }] });
    return { status: "completed", output: [{ type: "message", role: "assistant", content: [{ type: "output_text", text }] }],
      usage: { input_tokens: 10, output_tokens: 10, total_tokens: 20 } };
  };
  const handle = gateway({ auth: { supabaseURL: env.SUPABASE_URL, publishableKey: "sb_publishable_x" }, allowedOrigins: [], cloud },
    async () => new Response(JSON.stringify({ id: "11111111-1111-4111-8111-111111111111" })));
  const body = { version: 1, requestId: "22222222-2222-4222-8222-222222222222", provider: "auto", task: "photo_edit",
    prompt: "crop it square", history: [], imageConsent: true, image: { data: "A".repeat(100000) },
    project: { mode: "photo", width: 100, height: 100, selectedLayer: { id: "l1", type: "image", locked: false } } };
  const call = (b) => handle(new Request("https://x.test", { method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer " + "a".repeat(30) }, body: JSON.stringify(b) }));
  const response = await call(body);
  assert.equal(response.status, 200);
  const { proposal } = await response.json();
  assert.equal(proposal.actions.length, 1);
  assert.equal(proposal.targetLayerId, "l1");
  assert.ok(sent.input[0].content[1].image_url.startsWith("data:image/jpeg;base64,"));
  assert.equal((await call({ ...body, imageConsent: false })).status, 400);
});
