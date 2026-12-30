import type { AIRequest } from "./contracts.ts";
import { parseActions, TOOL_NAMES } from "./tools.ts";
import type { AiAction } from "./tools.ts";

export const adjustmentFields = [
  "brightness",
  "contrast",
  "saturation",
  "vibrance",
  "highlights",
  "shadows",
  "warmth",
  "sharpness",
  "clarity",
  "grain",
  "vignette",
  "fade"
] as const;

export type AdjustmentField = typeof adjustmentFields[number];

export interface EditOperation {
  field: AdjustmentField;
  value: number;
}

export interface EditingProposal {
  actions?: AiAction[];
  message: string;
  operations: EditOperation[];
}

export interface ConfirmableProposal extends EditingProposal {
  requestId: string;
  targetLayerId: string | null;
  requiresConfirmation: true;
}

export class InvalidProposalError extends Error {
  constructor() {
    super("The AI returned an unsupported editing proposal.");
    this.name = "InvalidProposalError";
  }
}

function invalid(): never {
  throw new InvalidProposalError();
}

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function exact(
  value: Record<string, unknown>,
  keys: readonly string[],
): void {
  const present = Object.keys(value);

  if (
    present.length !== keys.length ||
    present.some(key => !keys.includes(key))
  ) {
    invalid();
  }
}

export function parseProposal(
  value: unknown,
): EditingProposal {
  if (!isRecord(value)) invalid();

  exact(value, ["message", "operations", ...("actions" in value ? ["actions"] : [])]);

  if (
    typeof value.message !== "string" ||
    value.message.trim().length < 1 ||
    value.message.length > 1600 ||
    /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u.test(
      value.message,
    )
  ) {
    invalid();
  }

  if (
    !Array.isArray(value.operations) ||
    value.operations.length > adjustmentFields.length
  ) {
    invalid();
  }

  const seen = new Set<AdjustmentField>();

  const operations = value.operations.map(
    (item): EditOperation => {
      if (!isRecord(item)) invalid();

      exact(item, ["field", "value"]);

      if (
        typeof item.field !== "string" ||
        !adjustmentFields.includes(item.field as AdjustmentField)
      ) {
        invalid();
      }

      const field = item.field as AdjustmentField;

      if (seen.has(field)) invalid();

      seen.add(field);

      if (
        typeof item.value !== "number" ||
        !Number.isSafeInteger(item.value) ||
        item.value < -100 ||
        item.value > 100
      ) {
        invalid();
      }

      if (
        ["sharpness", "grain", "vignette", "fade"].includes(field) &&
        item.value < 0
      ) {
        invalid();
      }

      return {
        field,
        value: item.value,
      };
    },
  );

  return {
    message: value.message.trim(),
    actions: parseActions(value.actions),
    operations,
  };
}

export function validateProposalForRequest(
  input: AIRequest,
  proposal: EditingProposal,
): ConfirmableProposal {
  const checked = parseProposal(proposal);
  const layer = input.project.selectedLayer;

  const edits = checked.operations.length + (checked.actions?.length ?? 0);
  if (edits > 0) {
    if (
      input.task !== "photo_edit" ||
      input.project.mode !== "photo" ||
      !layer ||
      layer.type !== "image" ||
      layer.locked
    ) {
      invalid();
    }
  }

  return {
    ...checked,
    requestId: input.requestId,
    targetLayerId:
      edits > 0 && layer
        ? layer.id
        : null,
    requiresConfirmation: true,
  };
}

export function parseProposalText(
  text: string,
): EditingProposal {
  if (
    typeof text !== "string" ||
    text.length < 2 ||
    text.length > 12000
  ) {
    invalid();
  }

  let value: unknown;

  try {
    value = JSON.parse(text);
  } catch {
    invalid();
  }

  return parseProposal(value);
}

export function proposalSchema() {
  return {
    type: "object",
    additionalProperties: false,
    properties: {
      message: {
        type: "string",
      },
      actions: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: { tool: { type: "string", enum: [...TOOL_NAMES] }, value: { type: "string" }, amount: { type: "integer" } },
          required: ["tool", "value", "amount"],
        },
      },
      operations: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            field: {
              type: "string",
              enum: [...adjustmentFields],
            },
            value: {
              type: "integer",
            },
          },
          required: ["field", "value"],
        },
      },
    },
    required: ["message", "operations", "actions"],
  };
}
