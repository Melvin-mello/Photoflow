import {
  reservationExceeded,
  validateUsage,
} from "./usageAccounting.ts";

import type {
  UsageAmounts,
} from "./usageAccounting.ts";

import type {
  CloudProvider,
} from "./providerTypes.ts";

export interface ReservationInput {
  userId: string;
  requestId: string;
  provider: CloudProvider;
  model: string;
  maximum: UsageAmounts;
}

export interface UsageLedger {
  reserve(input: ReservationInput): Promise<
    "RESERVED" |
    "DUPLICATE" |
    "DISABLED" |
    "LIMIT_REACHED"
  >;

  settle(
    userId: string,
    requestId: string,
    actual: UsageAmounts,
  ): Promise<"SETTLED" | "OVERRUN">;
}

export interface MeteredResult<T> {
  value: T;
  actual: UsageAmounts;
}

export class UsageProtectionError extends Error {
  constructor(
    publicCode: string,
  ) {
    super(publicCode);
    this.name = "UsageProtectionError";
  }
}

export async function runMetered<T>(
  ledger: UsageLedger,
  reservation: ReservationInput,
  operation: () => Promise<MeteredResult<T>>,
): Promise<T> {
  validateUsage(reservation.maximum);

  if (
    reservation.maximum.requests !== 1 ||
    reservation.maximum.spendingMicros < 1 ||
    (
      reservation.maximum.tokens === 0 &&
      reservation.maximum.generations === 0 &&
      reservation.maximum.imageAnalyses === 0
    )
  ) {
    throw new UsageProtectionError("INVALID_RESERVATION");
  }

  const status = await ledger.reserve(reservation);

  if (status !== "RESERVED") {
    throw new UsageProtectionError(status);
  }

  // Once the provider might have received a request, an
  // uncertain failure must not automatically restore allowance.

  let result: MeteredResult<T>;

  try {
    result = await operation();
  } catch {
    throw new UsageProtectionError("PROVIDER_OUTCOME_UNKNOWN");
  }

  validateUsage(result.actual);

  if (result.actual.requests !== 1) {
    throw new UsageProtectionError("INVALID_ACTUAL_USAGE");
  }

  const overrun = reservationExceeded(
    reservation.maximum,
    result.actual,
  );

  const settled = await ledger.settle(
    reservation.userId,
    reservation.requestId,
    result.actual,
  );

  if (overrun || settled === "OVERRUN") {
    throw new UsageProtectionError("RESERVATION_EXCEEDED");
  }

  if (settled !== "SETTLED") {
    throw new UsageProtectionError("SETTLEMENT_FAILED");
  }

  return result.value;
}
