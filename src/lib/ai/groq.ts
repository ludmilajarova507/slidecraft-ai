import "server-only";
import { getAiEnvConfig } from "@/lib/ai/config";

export interface GroqCallParams {
  systemInstruction: string;
  prompt: string;
  jsonMode?: boolean;
  maxOutputTokens?: number;
  temperature?: number;
  timeoutMs?: number;
}

interface GroqChatResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
  error?: {
    message?: string;
    code?: string;
  };
}

export async function callGroqText(
  params: GroqCallParams
): Promise<{ text: string; model: string }> {
  const { groqApiKey, groqBaseUrl, groqModel } = getAiEnvConfig();
  if (!groqApiKey) {
    throw new Error("GROQ_API_KEY не настроен");
  }

  const controller = new AbortController();
  const timeoutMs = params.timeoutMs ?? 45000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${groqBaseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${groqApiKey}`,
      },
      body: JSON.stringify({
        model: groqModel,
        messages: [
          { role: "system", content: params.systemInstruction },
          { role: "user", content: params.prompt },
        ],
        temperature: params.temperature ?? 0.35,
        max_completion_tokens: params.maxOutputTokens ?? 8192,
        ...(params.jsonMode
          ? { response_format: { type: "json_object" } }
          : {}),
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      throw new Error(
        `Groq API HTTP ${response.status}: ${errorText.slice(0, 260) || response.statusText}`
      );
    }

    const payload = (await response.json()) as GroqChatResponse;
    const text = (payload.choices?.[0]?.message?.content ?? "").trim();

    if (!text) {
      throw new Error(
        payload.error?.message ?? "Groq вернул пустой ответ"
      );
    }

    return { text, model: groqModel };
  } finally {
    clearTimeout(timer);
  }
}

export async function* streamGroqText(
  params: GroqCallParams
): AsyncGenerator<string> {
  const { groqApiKey, groqBaseUrl, groqModel } = getAiEnvConfig();
  if (!groqApiKey) {
    throw new Error("GROQ_API_KEY не настроен");
  }

  const controller = new AbortController();
  const timeoutMs = params.timeoutMs ?? 60000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${groqBaseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${groqApiKey}`,
      },
      body: JSON.stringify({
        model: groqModel,
        messages: [
          { role: "system", content: params.systemInstruction },
          { role: "user", content: params.prompt },
        ],
        temperature: params.temperature ?? 0.35,
        max_completion_tokens: params.maxOutputTokens ?? 8192,
        stream: true,
        ...(params.jsonMode
          ? { response_format: { type: "json_object" } }
          : {}),
      }),
      signal: controller.signal,
    });

    if (!response.ok || !response.body) {
      const errorText = await response.text().catch(() => "");
      throw new Error(
        `Groq Stream HTTP ${response.status}: ${errorText.slice(0, 260) || response.statusText}`
      );
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? "";

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith("data:")) continue;
        const dataStr = line.slice(5).trim();
        if (!dataStr || dataStr === "[DONE]") continue;

        try {
          const parsed = JSON.parse(dataStr) as {
            choices?: Array<{ delta?: { content?: string } }>;
          };
          const chunk = parsed.choices?.[0]?.delta?.content;
          if (typeof chunk === "string" && chunk.length > 0) {
            yield chunk;
          }
        } catch {
          // Игнорируем неполные/служебные SSE-события
        }
      }
    }
  } finally {
    clearTimeout(timer);
  }
}
