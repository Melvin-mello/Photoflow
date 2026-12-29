import type {
  CloudConfiguration,
  DailyLimits,
  Provider,
} from "./contracts.ts";

export function defaultCloudConfiguration(): CloudConfiguration {
  return {
    enabled: false,
    openaiReady: false,
    geminiReady: false,
    usageEnforcementReady: false,
    limits: {
      tokens: null,
      generations: null,
      imageAnalyses: null,
      requests: null,
      spendingMicros: null,
    },
  };
}

export function limitsConfigured(
  limits: DailyLimits,
): boolean {
  const values = [
    limits.tokens,
    limits.generations,
    limits.imageAnalyses,
    limits.requests,
    limits.spendingMicros,
  ];

  return values.every(value =>
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0
  );
}

export type PolicyDecision =
  | "CLOUD_DISABLED"
  | "USAGE_POLICY_REQUIRED"
  | "PROVIDER_UNAVAILABLE"
  | "READY";

export function checkCloudPolicy(
  provider: Provider,
  config: CloudConfiguration,
): PolicyDecision {
  if (!config.enabled) return "CLOUD_DISABLED";

  if (
    !config.usageEnforcementReady ||
    !limitsConfigured(config.limits)
  ) {
    return "USAGE_POLICY_REQUIRED";
  }

  if (provider === "openai" && !config.openaiReady) {
    return "PROVIDER_UNAVAILABLE";
  }

  if (provider === "gemini" && !config.geminiReady) {
    return "PROVIDER_UNAVAILABLE";
  }

  if (
    provider === "auto" &&
    !config.openaiReady &&
    !config.geminiReady
  ) {
    return "PROVIDER_UNAVAILABLE";
  }

  return "READY";
}
