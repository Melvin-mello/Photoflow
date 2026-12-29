import type {
  AIRequest,
  Provider,
} from "./contracts.ts";

import type {
  CloudProvider,
  ProviderAvailability,
  ProviderResult,
  ProviderSettings,
  ProviderTransport,
} from "./providerTypes.ts";

import {
  ProviderConfigurationError,
  ProviderResponseError,
  validateCapability,
  validateSettings,
} from "./providerTypes.ts";

import { openaiAdapter } from "./openai.ts";
import { geminiAdapter } from "./gemini.ts";

import {
  validateProposalForRequest,
} from "./proposals.ts";

import { parseAIRequest } from "./validation.ts";

export function chooseProvider(
  requested: Provider,
  available: ProviderAvailability,
): CloudProvider {
  if (
    available.preferred !== "openai" &&
    available.preferred !== "gemini"
  ) {
    throw new ProviderConfigurationError();
  }

  if (requested === "openai" || requested === "gemini") {
    if (available[requested] !== true) {
      throw new ProviderConfigurationError();
    }

    return requested;
  }

  if (requested !== "auto") {
    throw new ProviderConfigurationError();
  }

  const preferred = available.preferred;
  const secondary = preferred === "openai"
    ? "gemini"
    : "openai";

  if (available[preferred] === true) return preferred;
  if (available[secondary] === true) return secondary;

  throw new ProviderConfigurationError();
}

export async function runAdapter(
  request: AIRequest,
  settings: ProviderSettings,
  transport: ProviderTransport,
  signal: AbortSignal,
): Promise<ProviderResult> {
  const input = parseAIRequest(request);

  validateSettings(settings);
  validateCapability(input);

  if (
    input.provider !== "auto" &&
    input.provider !== settings.provider
  ) {
    throw new ProviderConfigurationError();
  }

  if (signal.aborted) {
    throw new ProviderResponseError();
  }

  const adapter = settings.provider === "openai"
    ? openaiAdapter
    : geminiAdapter;

  const prepared = adapter.prepare(input, settings);

  let raw: unknown;

  try {
    raw = await transport(prepared, signal);
  } catch {
    throw new ProviderResponseError();
  }

  if (signal.aborted) {
    throw new ProviderResponseError();
  }

  const parsed = adapter.parse(raw);

  return {
    provider: settings.provider,
    model: settings.model,
    proposal: validateProposalForRequest(
      input,
      parsed.proposal,
    ),
    usage: parsed.usage,
  };
}
