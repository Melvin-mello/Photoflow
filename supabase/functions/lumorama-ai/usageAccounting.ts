import type { TokenUsage } from "./providerTypes.ts";

export interface UsageAmounts {
  requests: number;
  tokens: number;
  generations: number;
  imageAnalyses: number;
  spendingMicros: number;
}

export interface UsageLimits {
  requests: number | null;
  tokens: number | null;
  generations: number | null;
  imageAnalyses: number | null;
  spendingMicros: number | null;
  globalSpendingMicros: number | null;
}

export interface UsageSnapshot {
  user: UsageAmounts;
  globalSpendingMicros: number;
}

export type UsageDecision =
  | "ALLOW"
  | "CONFIGURATION_REQUIRED"
  | "REQUEST_LIMIT"
  | "TOKEN_LIMIT"
  | "GENERATION_LIMIT"
  | "ANALYSIS_LIMIT"
  | "USER_SPENDING_LIMIT"
  | "PLATFORM_SPENDING_LIMIT";

export interface PricingConfiguration {
  inputMicrosPerMillion: number;
  outputMicrosPerMillion: number;
  otherMicrosPerMillion: number;
}

export function unsetUsageLimits(): UsageLimits {
  return {
    requests: null,
    tokens: null,
    generations: null,
    imageAnalyses: null,
    spendingMicros: null,
    globalSpendingMicros: null,
  };
}

export function emptyUsage(): UsageAmounts {
  return {
    requests: 0,
    tokens: 0,
    generations: 0,
    imageAnalyses: 0,
    spendingMicros: 0,
  };
}

function validCount(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0
  );
}

function assertCount(value: unknown): asserts value is number {
  if (!validCount(value)) {
    throw new RangeError("Invalid usage amount.");
  }
}

export function validateUsage(
  value: UsageAmounts,
): void {
  assertCount(value.requests);
  assertCount(value.tokens);
  assertCount(value.generations);
  assertCount(value.imageAnalyses);
  assertCount(value.spendingMicros);
}

export function utcUsageDay(now: Date): string {
  if (!Number.isFinite(now.getTime())) {
    throw new RangeError("Invalid usage date.");
  }

  return now.toISOString().slice(0, 10);
}

export function nextUTCReset(now: Date): string {
  if (!Number.isFinite(now.getTime())) {
    throw new RangeError("Invalid usage date.");
  }

  const next = new Date(now.getTime());

  next.setUTCHours(24, 0, 0, 0);

  return next.toISOString();
}

export function addUsage(
  left: UsageAmounts,
  right: UsageAmounts,
): UsageAmounts {
  validateUsage(left);
  validateUsage(right);

  const result = {
    requests: left.requests + right.requests,
    tokens: left.tokens + right.tokens,
    generations: left.generations + right.generations,
    imageAnalyses: left.imageAnalyses + right.imageAnalyses,
    spendingMicros: left.spendingMicros + right.spendingMicros,
  };

  validateUsage(result);

  return result;
}

export function checkUsage(
  snapshot: UsageSnapshot,
  reservation: UsageAmounts,
  limits: UsageLimits,
): UsageDecision {
  validateUsage(snapshot.user);
  validateUsage(reservation);
  assertCount(snapshot.globalSpendingMicros);

  if (
    reservation.requests !== 1 ||
    reservation.spendingMicros <= 0 ||
    (
      reservation.tokens === 0 &&
      reservation.generations === 0 &&
      reservation.imageAnalyses === 0
    )
  ) {
    return "CONFIGURATION_REQUIRED";
  }

  const {
    requests,
    tokens,
    generations,
    imageAnalyses,
    spendingMicros,
    globalSpendingMicros,
  } = limits;

  if (
    !validCount(requests) ||
    !validCount(tokens) ||
    !validCount(generations) ||
    !validCount(imageAnalyses) ||
    !validCount(spendingMicros) ||
    !validCount(globalSpendingMicros)
  ) {
    return "CONFIGURATION_REQUIRED";
  }

  const projected = addUsage(snapshot.user, reservation);

  if (projected.requests > requests) {
    return "REQUEST_LIMIT";
  }

  if (projected.tokens > tokens) {
    return "TOKEN_LIMIT";
  }

  if (projected.generations > generations) {
    return "GENERATION_LIMIT";
  }

  if (projected.imageAnalyses > imageAnalyses) {
    return "ANALYSIS_LIMIT";
  }

  if (projected.spendingMicros > spendingMicros) {
    return "USER_SPENDING_LIMIT";
  }

  if (
    reservation.spendingMicros >
    globalSpendingMicros - snapshot.globalSpendingMicros
  ) {
    return "PLATFORM_SPENDING_LIMIT";
  }

  return "ALLOW";
}

export function tokenCostMicros(
  usage: TokenUsage,
  pricing: PricingConfiguration,
): number {
  assertCount(usage.inputTokens);
  assertCount(usage.outputTokens);
  assertCount(usage.totalTokens);

  assertCount(pricing.inputMicrosPerMillion);
  assertCount(pricing.outputMicrosPerMillion);
  assertCount(pricing.otherMicrosPerMillion);

  if (
    pricing.inputMicrosPerMillion === 0 ||
    pricing.outputMicrosPerMillion === 0 ||
    pricing.otherMicrosPerMillion === 0
  ) {
    throw new RangeError("Token pricing is not configured.");
  }

  const extra = usage.totalTokens -
    usage.inputTokens -
    usage.outputTokens;

  assertCount(extra);

  const numerator =
    BigInt(usage.inputTokens) *
      BigInt(pricing.inputMicrosPerMillion) +
    BigInt(usage.outputTokens) *
      BigInt(pricing.outputMicrosPerMillion) +
    BigInt(extra) *
      BigInt(pricing.otherMicrosPerMillion);

  const result = Number(
    (numerator + 999999n) / 1000000n,
  );

  assertCount(result);

  return result;
}

export function reservationExceeded(
  reserved: UsageAmounts,
  actual: UsageAmounts,
): boolean {
  validateUsage(reserved);
  validateUsage(actual);

  return (
    actual.requests > reserved.requests ||
    actual.tokens > reserved.tokens ||
    actual.generations > reserved.generations ||
    actual.imageAnalyses > reserved.imageAnalyses ||
    actual.spendingMicros > reserved.spendingMicros
  );
}
