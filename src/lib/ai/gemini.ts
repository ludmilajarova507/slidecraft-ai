import "server-only";
import { GoogleGenAI } from "@google/genai";
import { getAiEnvConfig } from "@/lib/ai/config";

export interface GeminiCallParams {
  systemInstruction: string;
  prompt: string;
  jsonMode?: boolean;
  maxOutputTokens?: number;
  timeoutMs?: number;
}

interface InteractionStepLike {
  type?: string;
  content?: Array<{ type?: string; text?: string }>;
}

function extractTextFromSteps(steps: unknown): string {
  if (!Array.isArray(steps)) return "";
  const parts: string[] = [];
  for (const step of steps as InteractionStepLike[]) {
    if (step?.type === "model_output" && Array.isArray(step.content)) {
      for (const item of step.content) {
        if (item?.type === "text" && typeof item.text === "string") {
          parts.push(item.text);
        }
      }
    }
  }
  return parts.join("");
}

export async function callGeminiText(
  params: GeminiCallParams
): Promise<{ text: string; model: string }> {
  const { geminiApiKey, geminiModel } = getAiEnvConfig();
  if (!geminiApiKey) {
    throw new Error("GEMINI_API_KEY не настроен");
  }

  const client = new GoogleGenAI({ apiKey: geminiApiKey });
  const controller = new AbortController();
  const timeoutMs = params.timeoutMs ?? 45000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const interaction = await client.interactions.create(
      {
        model: geminiModel,
        system_instruction: params.systemInstruction,
        input: params.prompt,
        store: false,
        generation_config: {
          max_output_tokens: params.maxOutputTokens ?? 8192,
        },
        response_format: params.jsonMode
          ? [{ type: "text", mime_type: "application/json" }]
          : undefined,
      },
      { signal: controller.signal, timeout: timeoutMs }
    );

    const text =
      (interaction.output_text ?? "").trim() ||
      extractTextFromSteps((interaction as { steps?: unknown }).steps).trim();

    if (!text) {
      throw new Error("Gemini вернул пустой ответ");
    }

    return { text, model: geminiModel };
  } finally {
    clearTimeout(timer);
  }
}

export async function* streamGeminiText(
  params: GeminiCallParams
): AsyncGenerator<string> {
  const { geminiApiKey, geminiModel } = getAiEnvConfig();
  if (!geminiApiKey) {
    throw new Error("GEMINI_API_KEY не настроен");
  }

  const client = new GoogleGenAI({ apiKey: geminiApiKey });
  const controller = new AbortController();
  const timeoutMs = params.timeoutMs ?? 60000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const stream = await client.interactions.create(
      {
        model: geminiModel,
        system_instruction: params.systemInstruction,
        input: params.prompt,
        store: false,
        stream: true,
        generation_config: {
          max_output_tokens: params.maxOutputTokens ?? 8192,
        },
        response_format: params.jsonMode
          ? [{ type: "text", mime_type: "application/json" }]
          : undefined,
      },
      { signal: controller.signal, timeout: timeoutMs }
    );

    for await (const event of stream) {
      if (event.event_type === "step.delta" && event.delta) {
        const delta = event.delta as { type?: string; text?: string };
        if (delta.type === "text" && typeof delta.text === "string") {
          yield delta.text;
        }
      }
    }
  } finally {
    clearTimeout(timer);
  }
}
