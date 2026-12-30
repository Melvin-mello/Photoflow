import type { Adjustments } from "./types";
import { parseActions, type AiAction } from "./aiTools";
import { fields, type Field, type Operation } from "./lumoramaCommands";
import type { ConversationTurn } from "./lumoramaConversation";

export type CloudEngine = "auto" | "openai" | "gemini";
export type EngineId = "local" | CloudEngine;

export const CLOUD_FAILED = "Cloud AI could not be reached. Nothing was changed.";

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, Math.round(value) || 0));

export function buildCloudRequest(o: {
  requestId: string;
  engine: CloudEngine;
  prompt: string;
  turns: ConversationTurn[];
  width: number;
  height: number;
  layerId: string;
  adjustments: Adjustments;
  image: string;
}) {
  return {
    version: 1 as const,
    requestId: o.requestId,
    provider: o.engine,
    task: "photo_edit" as const,
    prompt: o.prompt.trim().slice(0, 2000),
    history: o.turns.slice(-12).map(({ role, text }) => ({ role, text })),
    project: {
      mode: "photo" as const,
      width: clamp(o.width, 1, 65536),
      height: clamp(o.height, 1, 65536),
      selectedLayer: { id: o.layerId, type: "image" as const, locked: false },
      adjustments: Object.fromEntries(
        fields.map(key => [key, clamp(o.adjustments[key], -100, 100)]),
      ),
    },
    imageConsent: true,
    image: { data: o.image },
  };
}

export type CloudRequest = ReturnType<typeof buildCloudRequest>;

export type CloudResult =
  | {
    ok: true;
    message: string;
    plan: { next: Adjustments; operations: Operation[]; errors: string[] };
      actions: AiAction[];
  }
  | { ok: false; message: string };

export function toCloudPlan(
  proposal: any,
  request: CloudRequest,
  base: Adjustments,
): CloudResult {
  const bad: CloudResult = {
    ok: false,
    message: "The AI returned an unsupported edit. Nothing was changed.",
  };

  if (
    !proposal || proposal.requiresConfirmation !== true ||
    proposal.requestId !== request.requestId ||
    typeof proposal.message !== "string" || !proposal.message.trim() ||
    !Array.isArray(proposal.operations) || proposal.operations.length > fields.length ||
    ((proposal.operations.length > 0 || parseActions(proposal.actions).length > 0) &&
      proposal.targetLayerId !== request.project.selectedLayer.id)
  ) {
    return bad;
  }

  const next = { ...base };
  const operations: Operation[] = [];
  const seen = new Set<string>();

  for (const item of proposal.operations) {
    const key = item?.field as Field;
    const value = item?.value;
    const min = ["sharpness", "grain", "vignette", "fade"].includes(key) ? 0 : -100;

    if (
      !fields.includes(key) || seen.has(key) ||
      !Number.isInteger(value) || value < min || value > 100
    ) {
      return bad;
    }

    seen.add(key);

    if (value !== base[key]) {
      next[key] = value;
      operations.push({ key, before: base[key], after: value });
    }
  }

  return { ok: true, message: proposal.message, plan: { next, operations, errors: [] }, actions: parseActions(proposal.actions) };
}

export async function requestCloud(
  request: CloudRequest,
  session: { url: string; key: string; token: string },
  base: Adjustments,
  send: typeof fetch = fetch,
): Promise<CloudResult> {
  if (!session.token) return { ok: false, message: "Sign in to use cloud AI." };

  try {
    const response = await send(`${session.url}/functions/v1/lumorama-ai`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${session.token}`,
        apikey: session.key,
      },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(65000),
    });
    const data = await response.json();

    if (response.ok && data?.ok === true) {
      return toCloudPlan(data.proposal, request, base);
    }

    const message = data?.error?.message;

    return { ok: false, message: typeof message === "string" ? message : CLOUD_FAILED };
  } catch {
    return { ok: false, message: CLOUD_FAILED };
  }
}
