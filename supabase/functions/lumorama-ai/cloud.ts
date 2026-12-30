import type {
  AIRequest, AuthenticatedUser, DailyLimits, ErrorCode,
} from "./contracts.ts";
import type {
  CloudProvider, ProviderAvailability, ProviderResult,
  ProviderTransport, TokenUsage,
} from "./providerTypes.ts";
import {
  ProviderConfigurationError, UnsupportedCapabilityError,
  validateCapability, validateSettings,
} from "./providerTypes.ts";
import type { ConfirmableProposal } from "./proposals.ts";
import { checkCloudPolicy } from "./policy.ts";
import { chooseProvider, runAdapter } from "./routing.ts";
import { tokenCostMicros } from "./usageAccounting.ts";
import type { PricingConfiguration } from "./usageAccounting.ts";
import { runMetered, UsageProtectionError } from "./usageLifecycle.ts";
import type { UsageLedger } from "./usageLifecycle.ts";

export const INPUT_TOKEN_RESERVE = 200000;
export const OUTPUT_TOKEN_BUDGET = 4096;

export interface CloudDependencies {
  ledger: UsageLedger;
  transport: ProviderTransport;
  availability: ProviderAvailability;
  models: Partial<Record<CloudProvider, string>>;
  outputTokenBudget: number;
  pricing: PricingConfiguration;
  limits: DailyLimits;
}

export type CloudOutcome =
  | { ok: true; provider: CloudProvider; model: string; proposal: ConfirmableProposal }
  | { ok: false; code: ErrorCode; status: number };

function failure(code: ErrorCode, status: number): CloudOutcome {
  return { ok: false, code, status };
}

function spending(usage: TokenUsage, pricing: PricingConfiguration): number {
  return Math.max(1, Math.ceil(tokenCostMicros(usage, pricing)));
}

export async function runCloud(
  deps: CloudDependencies,
  user: AuthenticatedUser,
  input: AIRequest,
): Promise<CloudOutcome> {
  try {
    const policy = checkCloudPolicy(input.provider, {
      enabled: true,
      openaiReady: deps.availability.openai,
      geminiReady: deps.availability.gemini,
      usageEnforcementReady: true,
      limits: deps.limits,
    });

    if (policy !== "READY") return failure(policy, 503);

    validateCapability(input);

    const provider = chooseProvider(input.provider, deps.availability);
    const model = deps.models[provider];

    if (model === undefined) throw new ProviderConfigurationError();

    const settings = { provider, model, outputTokenBudget: deps.outputTokenBudget };
    validateSettings(settings);

    const tokens = INPUT_TOKEN_RESERVE + settings.outputTokenBudget;

    const result = await runMetered<ProviderResult>(
      deps.ledger,
      {
        userId: user.id,
        requestId: input.requestId,
        provider,
        model,
        maximum: {
          requests: 1,
          tokens,
          generations: 0,
          imageAnalyses: 0,
          spendingMicros: spending({
            inputTokens: INPUT_TOKEN_RESERVE,
            outputTokens: settings.outputTokenBudget,
            totalTokens: tokens,
          }, deps.pricing),
        },
      },
      async () => {
        const value = await runAdapter(
          input, settings, deps.transport, AbortSignal.timeout(50000),
        );

        return {
          value,
          actual: {
            requests: 1,
            tokens: value.usage.totalTokens,
            generations: 0,
            imageAnalyses: 0,
            spendingMicros: spending(value.usage, deps.pricing),
          },
        };
      },
    );

    return {
      ok: true,
      provider: result.provider,
      model: result.model,
      proposal: result.proposal,
    };
  } catch (cause) {
    if (cause instanceof UsageProtectionError) {
      if (cause.message === "DISABLED") return failure("CLOUD_DISABLED", 503);
      if (cause.message === "LIMIT_REACHED") return failure("USAGE_LIMIT_REACHED", 429);
      if (cause.message === "DUPLICATE") return failure("DUPLICATE_REQUEST", 409);
      return failure("PROVIDER_UNAVAILABLE", 503);
    }

    if (cause instanceof UnsupportedCapabilityError) return failure("INVALID_REQUEST", 400);
    if (cause instanceof ProviderConfigurationError) return failure("PROVIDER_UNAVAILABLE", 503);

    return failure("INTERNAL_ERROR", 500);
  }
}
