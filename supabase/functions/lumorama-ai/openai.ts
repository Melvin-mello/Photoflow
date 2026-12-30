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

export const openaiAdapter: ProviderAdapter = {
  prepare(input, settings) {
    validateSettings(settings);
    validateCapability(input);

    if (settings.provider !== "openai") {
      throw new ProviderConfigurationError();
    }

    return {
      provider: "openai",
      endpoint: "https://api.openai.com/v1/responses",
      body: {
        model: settings.model,
        store: false,
        instructions: editorInstructions(),
        input: input.image ? [{ role: "user", content: [
          { type: "input_text", text: editorContext(input) },
          { type: "input_image", image_url: "data:image/jpeg;base64," + input.image.data },
        ] }] : editorContext(input),
        max_output_tokens: settings.outputTokenBudget,
        text: {
          format: {
            type: "json_schema",
            name: "lumorama_editing_proposal",
            strict: true,
            schema: proposalSchema(),
          },
        },
      },
    };
  },

  parse(raw) {
    const response = objectValue(raw);

    if (
      response.status !== "completed" ||
      response.error ||
      !Array.isArray(response.output)
    ) {
      throw new ProviderResponseError();
    }

    const texts: string[] = [];

    for (const rawItem of response.output) {
      const item = objectValue(rawItem);

      if (item.type === "reasoning") continue;

      if (
        item.type !== "message" ||
        item.role !== "assistant" ||
        !Array.isArray(item.content)
      ) {
        throw new ProviderResponseError();
      }

      for (const rawPart of item.content) {
        const part = objectValue(rawPart);

        if (
          part.type !== "output_text" ||
          typeof part.text !== "string"
        ) {
          throw new ProviderResponseError();
        }

        texts.push(part.text);
      }
    }

    if (texts.length !== 1) {
      throw new ProviderResponseError();
    }

    const usage = objectValue(response.usage);

    return {
      proposal: parseProposalText(texts[0]),
      usage: usageRecord(
        usage.input_tokens,
        usage.output_tokens,
        usage.total_tokens,
      ),
    };
  },
};
