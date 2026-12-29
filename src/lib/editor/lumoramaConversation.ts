export type ConversationRole = "user" | "assistant";

export type ConversationTurn = {
  role: ConversationRole;
  text: string;
  source?: "cloud";
};

export type ConversationState = {
  scope: string;
  turns: ConversationTurn[];
};

export const localEngine = "local" as const;

export const conversationEngines = [
  { id: "local", label: "Local", available: true },
  { id: "auto", label: "Auto", available: false },
  { id: "openai", label: "OpenAI", available: false },
  { id: "gemini", label: "Gemini", available: false },
] as const;

export function conversationScope(
  documentId: string,
  imageId: string | null,
): string {
  return JSON.stringify([documentId, imageId]);
}

export function appendExchange(
  previous: ConversationState,
  scope: string,
  prompt: string,
  response: string,
  source?: "cloud",
): ConversationState {
  const userText = prompt.trim().slice(0, 2000);
  const replyText = response.trim().slice(0, 2000);
  const turns = previous.scope === scope
    ? previous.turns.slice()
    : [];

  if (!userText || !replyText) return { scope, turns };

  turns.push(
    { role: "user", text: userText },
    { role: "assistant", text: replyText, ...(source ? { source } : {}) },
  );

  while (
    turns.length > 12 ||
    turns.reduce((n, turn) => n + turn.text.length, 0) > 8000
  ) {
    turns.splice(0, 2);
  }

  return { scope, turns };
}

export type FollowUp =
  | { kind: "intensity"; value: number }
  | { kind: "extend"; prompt: string }
  | { kind: "edit"; prompt: string };

export function interpretFollowUp(
  input: string,
  currentStrength: number,
): FollowUp {
  const text = input.trim();
  const normalized = text.toLowerCase()
    .replace(/[.!?]+$/, "")
    .trim();

  const strength = Number.isFinite(currentStrength)
    ? Math.max(0, Math.min(100, Math.round(currentStrength)))
    : 100;

  const percent = normalized.match(
    /^(?:set (?:the )?(?:intensity|strength) to |(?:intensity|strength) |make it |use )(\d{1,3})\s*%$/,
  );

  if (percent && Number(percent[1]) <= 100) {
    return { kind: "intensity", value: Number(percent[1]) };
  }

  if (/^(?:make (?:it|that) (?:softer|more subtle|less intense)|tone it down|reduce (?:the )?intensity|less intense)$/.test(normalized)) {
    return { kind: "intensity", value: Math.max(0, strength - 25) };
  }

  if (/^(?:make (?:it|that) (?:stronger|more intense)|increase (?:the )?intensity|more intense)$/.test(normalized)) {
    return { kind: "intensity", value: Math.min(100, strength + 25) };
  }

  if (/^(?:full intensity|full strength|maximum intensity)$/.test(normalized)) {
    return { kind: "intensity", value: 100 };
  }

  const extension = text.match(
    /^(?:also|and also|on top of that|in addition)[,\s]+(.+)$/i,
  );

  if (extension && extension[1].trim()) {
    return { kind: "extend", prompt: extension[1].trim() };
  }

  return { kind: "edit", prompt: text };
}

export function localPreviewResponse(
  count: number,
  strength: number,
  errors: readonly string[],
  extended: boolean,
): string {
  if (errors.length) {
    return "I couldn't prepare that local edit. " +
      errors.slice(0, 2).join(" ");
  }

  if (!count) {
    return "No adjustment changes were needed. Try a different look or amount.";
  }

  return (extended
    ? "I've updated your preview with "
    : "I've prepared ") +
    count + (count === 1 ? " adjustment" : " adjustments") +
    " at " + strength +
    "% intensity. Compare the result before applying.";
}
