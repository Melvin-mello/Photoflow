export const cloudAdjustmentFields = [
  "brightness", "contrast", "saturation", "vibrance",
  "highlights", "shadows", "warmth", "sharpness",
  "clarity", "grain", "vignette", "fade",
] as const;

export type CloudAdjustment =
  typeof cloudAdjustmentFields[number];

export type ValidatedCloudProposal = {
  requestId: string;
  targetLayerId: string | null;
  message: string;
  requiresConfirmation: true;
  operations: { field: CloudAdjustment; value: number }[];
};

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" &&
    value !== null && !Array.isArray(value);
}

function exact(
  value: Record<string, unknown>,
  names: readonly string[],
): boolean {
  const keys = Object.keys(value);
  return keys.length === names.length &&
    names.every(name =>
      Object.prototype.hasOwnProperty.call(value, name),
    );
}

export function validateCloudPreview(
  raw: unknown,
  expectedRequestId: string,
  selectedLayerId: string | null,
  locked: boolean,
): ValidatedCloudProposal | null {
  if (
    !record(raw) ||
    !exact(raw, [
      "requestId", "targetLayerId", "message",
      "requiresConfirmation", "operations",
    ]) ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(expectedRequestId) ||
    raw.requestId !== expectedRequestId ||
    raw.requiresConfirmation !== true ||
    typeof raw.message !== "string" ||
    !raw.message.trim() ||
    raw.message.length > 1600 ||
    !Array.isArray(raw.operations) ||
    raw.operations.length > cloudAdjustmentFields.length
  ) return null;

  if (raw.operations.length) {
    if (
      locked ||
      !selectedLayerId ||
      !/^[a-zA-Z0-9_.:-]{1,160}$/.test(selectedLayerId) ||
      raw.targetLayerId !== selectedLayerId
    ) return null;
  } else if (raw.targetLayerId !== null) {
    return null;
  }

  const seen = new Set<string>();
  const operations: ValidatedCloudProposal["operations"] = [];

  for (const operation of raw.operations) {
    if (
      !record(operation) ||
      !exact(operation, ["field", "value"]) ||
      typeof operation.field !== "string" ||
      !cloudAdjustmentFields.some(field =>
        field === operation.field,
      ) ||
      seen.has(operation.field) ||
      typeof operation.value !== "number" ||
      !Number.isSafeInteger(operation.value)
    ) return null;

    const minimum = [
      "sharpness", "grain", "vignette", "fade",
    ].includes(operation.field) ? 0 : -100;

    if (operation.value < minimum || operation.value > 100) {
      return null;
    }

    seen.add(operation.field);
    operations.push({
      field: operation.field as CloudAdjustment,
      value: operation.value,
    });
  }

  return {
    requestId: expectedRequestId,
    targetLayerId: operations.length ? selectedLayerId : null,
    message: raw.message.trim(),
    requiresConfirmation: true,
    operations,
  };
}

export function cloudErrorMessage(code: string): string {
  switch (code) {
    case "UNAUTHORIZED":
      return "Sign in again to use cloud AI.";
    case "TOKEN_LIMIT":
      return "Your daily AI token limit has been reached.";
    case "GENERATION_LIMIT":
      return "Your daily generation limit has been reached.";
    case "ANALYSIS_LIMIT":
      return "Your daily image analysis limit has been reached.";
    case "REQUEST_LIMIT":
    case "LIMIT_REACHED":
    case "USER_SPENDING_LIMIT":
      return "Your daily cloud AI allowance has been reached.";
    case "PLATFORM_SPENDING_LIMIT":
      return "Cloud AI is temporarily unavailable. Local editing is still available.";
    case "CLOUD_DISABLED":
    case "USAGE_POLICY_REQUIRED":
    case "CONFIGURATION_REQUIRED":
    case "PROVIDER_UNAVAILABLE":
      return "Cloud AI is not available yet. You can continue with Local.";
    case "REQUEST_TOO_LARGE":
      return "Please shorten your request.";
    case "PROVIDER_OUTCOME_UNKNOWN":
      return "The request outcome is uncertain. Check your usage before retrying.";
    default:
      return "Cloud AI could not complete this request. No edit was applied.";
  }
}
