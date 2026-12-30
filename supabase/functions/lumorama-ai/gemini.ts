import type { ProviderAdapter } from "./providerTypes.ts";

import {
  objectValue,
  ProviderConfigurationError,
  ProviderResponseError,
  usageRecord,
  validateCapability,
  validateSettings,
} from "./providerTypes.ts";

import {
  parseProposalText,
  proposalSchema,
} from "./proposals.ts";

import {
  editorContext,
  editorInstructions,
} from "./intelligence.ts";

export const geminiAdapter: ProviderAdapter = {
  prepare(input, settings) {
    validateSettings(settings);
    validateCapability(input);

    if (settings.provider !== "gemini") {
      throw new ProviderConfigurationError();
    }

    return {
      provider: "gemini",
      endpoint:
        "https://generativelanguage.googleapis.com/v1beta/models/" +
        encodeURIComponent(settings.model) +
        ":generateContent",
      body: {
        systemInstruction: {
          parts: [
            { text: editorInstructions() },
          ],
        },
        contents: [
          {
            role: "user",
            parts: [
              { text: editorContext(input) },
              ...(input.image ? [{ inlineData: { mimeType: "image/jpeg", data: input.image.data } }] : []),
            ],
          },
        ],
        generationConfig: {
          candidateCount: 1,
          maxOutputTokens: settings.outputTokenBudget,
          responseMimeType: "application/json",
          responseJsonSchema: proposalSchema(),
        },
      },
    };
  },

  parse(raw) {
    const response = objectValue(raw);

    if (
      response.error ||
      !Array.isArray(response.candidates) ||
      response.candidates.length !== 1
    ) {
      throw new ProviderResponseError();
    }

    const candidate = objectValue(response.candidates[0]);

    if (candidate.finishReason !== "STOP") {
      throw new ProviderResponseError();
    }

    const content = objectValue(candidate.content);

    if (
      content.role !== "model" ||
      !Array.isArray(content.parts)
    ) {
      throw new ProviderResponseError();
    }

    const texts: string[] = [];

    for (const rawPart of content.parts) {
      const part = objectValue(rawPart);

      if (part.thought === true) continue;

      if (
        typeof part.text !== "string" ||
        "functionCall" in part ||
        "inlineData" in part ||
        "executableCode" in part
      ) {
        throw new ProviderResponseError();
      }

      texts.push(part.text);
    }

    if (texts.length !== 1) {
      throw new ProviderResponseError();
    }

    const usage = objectValue(response.usageMetadata);

    return {
      proposal: parseProposalText(texts[0]),
      usage: usageRecord(
        usage.promptTokenCount,
        usage.candidatesTokenCount,
        usage.totalTokenCount,
      ),
    };
  },
};
