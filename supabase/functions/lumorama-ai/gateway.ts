import { authenticate, AuthUnavailableError } from "./auth.ts";

import type {
  AuthConfiguration,
} from "./auth.ts";

import type {
  AIError,
  ErrorCode,
} from "./contracts.ts";

import {
  parseAIRequest,
  readBoundedJSON,
  RequestValidationError,
} from "./validation.ts";

import {
  checkCloudPolicy,
  defaultCloudConfiguration,
} from "./policy.ts";

import { runCloud } from "./cloud.ts";
import type { CloudDependencies } from "./cloud.ts";

export interface GatewayConfiguration {
  auth: AuthConfiguration;
  allowedOrigins: readonly string[];
  cloud?: CloudDependencies;
}

const messages: Record<ErrorCode, string> = {
  INVALID_REQUEST:
    "Check your editing request and try again.",
  REQUEST_TOO_LARGE:
    "The editing request is too large.",
  UNAUTHORIZED:
    "Sign in to use cloud AI.",
  ORIGIN_DENIED:
    "This application origin is not authorized.",
  METHOD_NOT_ALLOWED:
    "This request method is not supported.",
  UNSUPPORTED_MEDIA_TYPE:
    "A JSON request is required.",
  AUTH_UNAVAILABLE:
    "Sign-in verification is temporarily unavailable.",
  CLOUD_DISABLED:
    "Cloud AI is not enabled. Local editing remains available.",
  USAGE_POLICY_REQUIRED:
    "Cloud AI usage protection is not configured.",
  PROVIDER_UNAVAILABLE:
    "The selected AI provider is unavailable.",
  INTERNAL_ERROR:
    "The editing request could not be completed.",
  USAGE_LIMIT_REACHED:
    "The daily AI usage limit has been reached. Local editing remains available.",
  DUPLICATE_REQUEST:
    "This request was already submitted.",
};

export function gateway(
  config: GatewayConfiguration,
  transport: typeof fetch = fetch,
) {
  const allowed = new Set(
    config.allowedOrigins.filter(origin => {
      try {
        const url = new URL(origin);

        const local =
          url.hostname === "127.0.0.1" ||
          url.hostname === "localhost";

        return (
          origin === url.origin &&
          (url.protocol === "https:" ||
            (local && url.protocol === "http:"))
        );
      } catch {
        return false;
      }
    }),
  );

  return async (request: Request): Promise<Response> => {
    const origin = request.headers.get("origin");

    const headers = new Headers({
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Vary": "Origin",
    });

    function error(
      code: ErrorCode,
      status: number,
    ): Response {
      const body: AIError = {
        ok: false,
        error: {
          code,
          message: messages[code],
        },
      };

      return new Response(JSON.stringify(body), {
        status,
        headers,
      });
    }

    if (origin && !allowed.has(origin)) {
      return error("ORIGIN_DENIED", 403);
    }

    if (origin) {
      headers.set("Access-Control-Allow-Origin", origin);
      headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
      headers.set(
        "Access-Control-Allow-Headers",
        "authorization, apikey, content-type, x-client-info",
      );
      headers.set("Access-Control-Max-Age", "600");
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    if (request.method !== "POST") {
      headers.set("Allow", "POST, OPTIONS");
      return error("METHOD_NOT_ALLOWED", 405);
    }

    const contentType = request.headers
      .get("content-type")
      ?.split(";")[0]
      ?.trim()
      .toLowerCase();

    if (contentType !== "application/json") {
      return error("UNSUPPORTED_MEDIA_TYPE", 415);
    }

    try {
      const user = await authenticate(
        request,
        config.auth,
        transport,
      );

      if (!user) return error("UNAUTHORIZED", 401);

      const input = parseAIRequest(
        await readBoundedJSON(request),
      );

      if (!config.cloud) {
        const policy = checkCloudPolicy(
          input.provider,
          defaultCloudConfiguration(),
        );

        return error(
          policy !== "READY" ? policy : "PROVIDER_UNAVAILABLE",
          503,
        );
      }

      const outcome = await runCloud(config.cloud, user, input);

      if (!outcome.ok) return error(outcome.code, outcome.status);

      return new Response(JSON.stringify({
        ok: true,
        provider: outcome.provider,
        model: outcome.model,
        proposal: outcome.proposal,
      }), { status: 200, headers });
    } catch (cause) {
      if (cause instanceof AuthUnavailableError) {
        return error("AUTH_UNAVAILABLE", 503);
      }

      if (cause instanceof RangeError) {
        return error("REQUEST_TOO_LARGE", 413);
      }

      if (cause instanceof RequestValidationError) {
        return error("INVALID_REQUEST", 400);
      }

      return error("INTERNAL_ERROR", 500);
    }
  };
}
