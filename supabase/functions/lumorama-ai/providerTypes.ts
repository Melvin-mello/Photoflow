import type {
  AIRequest,
  Provider,
} from "./contracts.ts";

import type {
  ConfirmableProposal,
  EditingProposal,
} from "./proposals.ts";

export type CloudProvider = Exclude<Provider, "auto">;

export interface ProviderSettings {
  provider: CloudProvider;
  model: string;
  outputTokenBudget: number;
}

export interface ProviderAvailability {
  openai: boolean;
  gemini: boolean;
  preferred: CloudProvider;
}

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
}

export interface PreparedProviderRequest {
  provider: CloudProvider;
  endpoint: string;
  body: Record<string, unknown>;
}

export interface ParsedProviderOutput {
  proposal: EditingProposal;
  usage: TokenUsage;
}

export interface ProviderResult {
  provider: CloudProvider;
  model: string;
  proposal: ConfirmableProposal;
  usage: TokenUsage;
}

export type ProviderTransport = (
  request: PreparedProviderRequest,
  signal: AbortSignal,
) => Promise<unknown>;

export interface ProviderAdapter {
  prepare(
    input: AIRequest,
    settings: ProviderSettings,
  ): PreparedProviderRequest;

  parse(raw: unknown): ParsedProviderOutput;
}

export class ProviderResponseError extends Error {
  constructor() {
    super("The provider returned an invalid response.");
    this.name = "ProviderResponseError";
  }
}

export class ProviderConfigurationError extends Error {
  constructor() {
    super("The selected AI provider is not configured.");
    this.name = "ProviderConfigurationError";
  }
}

export class UnsupportedCapabilityError extends Error {
  constructor() {
    super("This AI capability is not enabled.");
    this.name = "UnsupportedCapabilityError";
  }
}

export function objectValue(
  value: unknown,
): Record<string, unknown> {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    throw new ProviderResponseError();
  }

  return value as Record<string, unknown>;
}

export function tokenCount(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    throw new ProviderResponseError();
  }

  return value;
}

export function usageRecord(
  input: unknown,
  output: unknown,
  total: unknown,
): TokenUsage {
  const inputTokens = tokenCount(input);
  const outputTokens = tokenCount(output);
  const totalTokens = tokenCount(total);

  if (
    totalTokens < inputTokens + outputTokens ||
    totalTokens === 0
  ) {
    throw new ProviderResponseError();
  }

  return {
    inputTokens,
    outputTokens,
    totalTokens,
  };
}

export function validateSettings(
  settings: ProviderSettings,
): void {
  if (
    !["openai", "gemini"].includes(settings.provider) ||
    typeof settings.model !== "string" ||
    !/^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/.test(
      settings.model,
    ) ||
    !Number.isSafeInteger(settings.outputTokenBudget) ||
    settings.outputTokenBudget < 1
  ) {
    throw new ProviderConfigurationError();
  }
}

export function validateCapability(input: AIRequest): void {
  if (
    input.task !== "chat" &&
    input.task !== "photo_edit"
  ) {
    throw new UnsupportedCapabilityError();
  }
}
