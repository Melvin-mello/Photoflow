import assert from "node:assert/strict";

import {
  parseAIRequest,
  RequestValidationError,
  MAX_BODY_BYTES,
} from "../supabase/functions/lumorama-ai/validation.ts";

import {
  checkCloudPolicy,
  defaultCloudConfiguration,
  limitsConfigured,
} from "../supabase/functions/lumorama-ai/policy.ts";

import {
  gateway,
} from "../supabase/functions/lumorama-ai/gateway.ts";

let checks = 0;

function check(value) {
  assert.ok(value);
  checks++;
}

function equal(actual, expected) {
  assert.equal(actual, expected);
  checks++;
}

function invalid(input) {
  assert.throws(
    () => parseAIRequest(input),
    RequestValidationError,
  );
  checks++;
}

const valid = {
  version: 1,
  requestId: "12345678-1234-4234-8234-123456789abc",
  provider: "auto",
  task: "photo_edit",
  prompt: "Make it warmer and increase contrast.",
  history: [],
  imageConsent: false,
  project: {
    mode: "photo",
    width: 1080,
    height: 1080,
    selectedLayer: {
      id: "image_test",
      type: "image",
      locked: false,
    },
  },
};

equal(parseAIRequest(valid).provider, "auto");

for (const provider of ["openai", "gemini"]) {
  equal(
    parseAIRequest({ ...valid, provider }).provider,
    provider,
  );
}

invalid(null);
invalid([]);
invalid({});
invalid({ ...valid, version: 2 });
invalid({ ...valid, provider: "unknown" });
invalid({ ...valid, task: "execute_script" });
invalid({ ...valid, prompt: "" });
invalid({ ...valid, prompt: "x".repeat(2001) });
invalid({ ...valid, prompt: "a\u0000b" });
invalid({ ...valid, requestId: "invalid" });

invalid({
  ...valid,
  userId: "another-user",
});

invalid({
  ...valid,
  apiKey: "not-allowed",
});

invalid({
  ...valid,
  endpoint: "https://example.invalid",
});

invalid({
  ...valid,
  dailyLimits: {},
});

invalid({
  ...valid,
  history: [{ role: "system", text: "not allowed" }],
});

invalid({
  ...valid,
  history: Array.from(
    { length: 13 },
    () => ({ role: "user", text: "x" }),
  ),
});

invalid({
  ...valid,
  history: Array.from(
    { length: 5 },
    () => ({ role: "user", text: "x".repeat(2000) }),
  ),
});

invalid({
  ...valid,
  project: {
    ...valid.project,
    width: -1,
  },
});

invalid({
  ...valid,
  project: {
    ...valid.project,
    height: Infinity,
  },
});

invalid({
  ...valid,
  task: "video_edit",
});

invalid({
  ...valid,
  imageConsent: "true",
});

invalid({
  ...valid,
  imageURL: "https://example.invalid/image.png",
});

const conversation = parseAIRequest({
  ...valid,
  history: [
    { role: "user", text: "Make it cinematic." },
    { role: "assistant", text: "Preview prepared." },
  ],
});

equal(conversation.history.length, 2);

const video = parseAIRequest({
  ...valid,
  task: "video_edit",
  project: {
    mode: "video",
    width: 1920,
    height: 1080,
    selectedLayer: null,
  },
});

equal(video.task, "video_edit");

const defaults = defaultCloudConfiguration();

equal(defaults.enabled, false);
equal(defaults.limits.tokens, null);
equal(defaults.limits.generations, null);
equal(limitsConfigured(defaults.limits), false);

for (const provider of ["auto", "openai", "gemini"]) {
  equal(
    checkCloudPolicy(provider, defaults),
    "CLOUD_DISABLED",
  );
}

equal(
  checkCloudPolicy("auto", {
    ...defaults,
    enabled: true,
  }),
  "USAGE_POLICY_REQUIRED",
);

const testLimits = {
  tokens: 1,
  generations: 1,
  imageAnalyses: 1,
  requests: 1,
  spendingMicros: 1,
};

equal(limitsConfigured(testLimits), true);

equal(
  limitsConfigured({
    ...testLimits,
    tokens: -1,
  }),
  false,
);

equal(
  limitsConfigured({
    ...testLimits,
    generations: Infinity,
  }),
  false,
);

const configured = {
  ...defaults,
  enabled: true,
  usageEnforcementReady: true,
  limits: testLimits,
};

equal(
  checkCloudPolicy("auto", configured),
  "PROVIDER_UNAVAILABLE",
);

equal(
  checkCloudPolicy("openai", {
    ...configured,
    geminiReady: true,
  }),
  "PROVIDER_UNAVAILABLE",
);

equal(
  checkCloudPolicy("gemini", {
    ...configured,
    geminiReady: true,
  }),
  "READY",
);

const origin = "https://example.invalid";
const endpoint = "https://functions.example.invalid/";

const config = {
  auth: {
    supabaseURL: "https://testproject.supabase.co",
    publishableKey: "local-test-placeholder",
  },
  allowedOrigins: [origin],
};

let authCalls = 0;

const mockAuth = async (input, options) => {
  authCalls++;

  equal(
    String(input),
    "https://testproject.supabase.co/auth/v1/user",
  );

  equal(options.redirect, "error");

  return new Response(JSON.stringify({
    id: "11111111-1111-4111-8111-111111111111",
    is_anonymous: false,
  }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
};

const handle = gateway(config, mockAuth);

function request(body, overrides = {}) {
  return new Request(endpoint, {
    method: "POST",
    headers: {
      origin,
      "content-type": "application/json",
      authorization: "Bearer local_test_session_placeholder",
      ...overrides,
    },
    body: typeof body === "string"
      ? body
      : JSON.stringify(body),
  });
}

let response = await handle(new Request(endpoint, {
  method: "OPTIONS",
  headers: { origin },
}));

equal(response.status, 204);

equal(
  response.headers.get("access-control-allow-origin"),
  origin,
);

response = await handle(new Request(endpoint, {
  method: "GET",
  headers: { origin },
}));

equal(response.status, 405);

response = await handle(request(valid, {
  origin: "https://unapproved.invalid",
}));

equal(response.status, 403);
equal(authCalls, 0);

response = await handle(request(valid, {
  authorization: "",
}));

equal(response.status, 401);

response = await handle(request(valid, {
  "content-type": "text/plain",
}));

equal(response.status, 415);

response = await handle(request("{bad-json"));
equal(response.status, 400);

response = await handle(request(
  "x".repeat(MAX_BODY_BYTES + 1),
));

equal(response.status, 413);

response = await handle(request({
  ...valid,
  provider: "unapproved",
}));

equal(response.status, 400);

response = await handle(request(valid));

equal(response.status, 503);

const disabled = await response.json();

equal(disabled.error.code, "CLOUD_DISABLED");

check(
  !JSON.stringify(disabled).includes(
    "local_test_session_placeholder",
  ),
);

equal(response.headers.get("cache-control"), "no-store");

const rejectAuth = gateway(config, async () =>
  new Response(null, { status: 401 })
);

response = await rejectAuth(request(valid));
equal(response.status, 401);

const brokenAuth = gateway(config, async () => {
  throw new Error("Private upstream diagnostic");
});

response = await brokenAuth(request(valid));

equal(response.status, 503);

const safeError = await response.text();

check(!safeError.includes("Private upstream diagnostic"));

const anonymous = gateway(config, async () =>
  new Response(JSON.stringify({
    id: "11111111-1111-4111-8111-111111111111",
    is_anonymous: true,
  }), { status: 200 })
);

response = await anonymous(request(valid));

equal(response.status, 401);

console.log("Backend assertions passed:", checks);
console.log("External network calls: 0");
