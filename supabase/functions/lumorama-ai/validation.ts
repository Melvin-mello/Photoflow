import { providers, tasks } from "./contracts.ts";
import { adjustmentFields } from "./proposals.ts";

import type {
  AIRequest,
  ConversationTurn,
  LayerContext,
  ProjectContext,
  Provider,
  Task,
} from "./contracts.ts";

export const MAX_BODY_BYTES = 700 * 1024;
export const MAX_PROMPT_CHARACTERS = 2000;
export const MAX_HISTORY_TURNS = 12;
export const MAX_HISTORY_CHARACTERS = 8000;

export class RequestValidationError extends Error {
  constructor() {
    super("The editing request is invalid.");
    this.name = "RequestValidationError";
  }
}

function invalid(): never {
  throw new RequestValidationError();
}

function record(value: unknown): Record<string, unknown> {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    invalid();
  }

  return value as Record<string, unknown>;
}

function exact(
  item: Record<string, unknown>,
  allowed: readonly string[],
): void {
  const names = Object.keys(item);

  if (
    names.length !== allowed.length ||
    names.some(name => !allowed.includes(name))
  ) {
    invalid();
  }
}

function cleanText(
  value: unknown,
  maximum: number,
): string {
  if (typeof value !== "string") invalid();

  const text = value.trim();

  if (
    !text ||
    text.length > maximum ||
    /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u.test(text)
  ) {
    invalid();
  }

  return text;
}

function dimension(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 1 ||
    value > 65536
  ) {
    invalid();
  }

  return value;
}

function parseLayer(value: unknown): LayerContext | null {
  if (value === null) return null;

  const layer = record(value);

  exact(layer, ["id", "type", "locked"]);

  const id = cleanText(layer.id, 160);

  if (!/^[a-zA-Z0-9_.:-]+$/.test(id)) invalid();

  if (
    layer.type !== "image" &&
    layer.type !== "text" &&
    layer.type !== "shape" &&
    layer.type !== "video"
  ) {
    invalid();
  }

  if (typeof layer.locked !== "boolean") invalid();

  return {
    id,
    type: layer.type,
    locked: layer.locked,
  };
}

function parseAdjustments(value: unknown): Record<string, number> {
  const out: Record<string, number> = {};

  for (const [name, raw] of Object.entries(record(value))) {
    if (
      !(adjustmentFields as readonly string[]).includes(name) ||
      typeof raw !== "number" ||
      !Number.isSafeInteger(raw) ||
      raw < -100 ||
      raw > 100
    ) {
      invalid();
    }

    out[name] = raw;
  }

  return out;
}

function parseImage(value: unknown, consent: unknown): { data: string } {
  const image = record(value);
  exact(image, ["data"]);
  const data = image.data;
  if (consent !== true || typeof data !== "string" || data.length < 4 ||
    data.length > 600000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) invalid();
  return { data };
}

function parseProject(value: unknown): ProjectContext {
  const project = record(value);

  exact(project, [
    "mode",
    "width",
    "height",
    "selectedLayer",
    ...("adjustments" in project ? ["adjustments"] : []),
  ]);

  if (project.mode !== "photo" && project.mode !== "video") {
    invalid();
  }

  return {
    mode: project.mode,
    width: dimension(project.width),
    height: dimension(project.height),
    selectedLayer: parseLayer(project.selectedLayer),
    ...("adjustments" in project
      ? { adjustments: parseAdjustments(project.adjustments) }
      : {}),
  };
}

function parseHistory(value: unknown): ConversationTurn[] {
  if (
    !Array.isArray(value) ||
    value.length > MAX_HISTORY_TURNS
  ) {
    invalid();
  }

  let total = 0;

  return value.map((raw): ConversationTurn => {
    const turn = record(raw);

    exact(turn, ["role", "text"]);

    if (turn.role !== "user" && turn.role !== "assistant") {
      invalid();
    }

    const text = cleanText(turn.text, 2000);

    total += text.length;

    if (total > MAX_HISTORY_CHARACTERS) invalid();

    return { role: turn.role, text };
  });
}

export function parseAIRequest(value: unknown): AIRequest {
  const input = record(value);

  exact(input, [
    "version",
    "requestId",
    "provider",
    "task",
    "prompt",
    "history",
    "project",
    "imageConsent",
    ...("image" in input ? ["image"] : []),
  ]);

  if (input.version !== 1) invalid();

  const requestId = cleanText(input.requestId, 36);

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      requestId,
    )
  ) {
    invalid();
  }

  if (!providers.includes(input.provider as Provider)) {
    invalid();
  }

  if (!tasks.includes(input.task as Task)) {
    invalid();
  }

  if (typeof input.imageConsent !== "boolean") invalid();

  const project = parseProject(input.project);

  if (
    input.task === "video_edit" &&
    project.mode !== "video"
  ) {
    invalid();
  }

  if (
    input.task === "photo_edit" &&
    project.mode !== "photo"
  ) {
    invalid();
  }

  return {
    version: 1,
    requestId,
    provider: input.provider as Provider,
    task: input.task as Task,
    prompt: cleanText(input.prompt, MAX_PROMPT_CHARACTERS),
    history: parseHistory(input.history),
    project,
    imageConsent: input.imageConsent,
    ...("image" in input ? { image: parseImage(input.image, input.imageConsent) } : {}),
  };
}

export async function readBoundedJSON(
  request: Request,
): Promise<unknown> {
  const contentLength = request.headers.get("content-length");

  if (
    contentLength !== null &&
    (!/^\d+$/.test(contentLength) ||
      Number(contentLength) > MAX_BODY_BYTES)
  ) {
    throw new RangeError("Request body too large.");
  }

  if (!request.body) invalid();

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];

  let length = 0;

  try {
    while (true) {
      const result = await reader.read();

      if (result.done) break;

      length += result.value.byteLength;

      if (length > MAX_BODY_BYTES) {
        void reader.cancel().catch(() => undefined);
        throw new RangeError("Request body too large.");
      }

      chunks.push(result.value);
    }
  } finally {
    reader.releaseLock();
  }

  const data = new Uint8Array(length);

  let offset = 0;

  for (const chunk of chunks) {
    data.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(data),
    );
  } catch {
    invalid();
  }
}
