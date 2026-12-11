import "server-only";
import type { z } from "zod";
import type { AiProviderId } from "@/lib/types";
import { getAiEnvConfig } from "@/lib/ai/config";
import { callGeminiText, streamGeminiText } from "@/lib/ai/gemini";
import { callGroqText, streamGroqText } from "@/lib/ai/groq";
import { parseWithSchema } from "@/lib/ai/json-extract";

export type ConcreteAiProvider = "gemini" | "groq";
export type AiTaskType = "generate" | "edit" | "style";

export interface ProviderAttempt {
  provider: ConcreteAiProvider;
  model: string;
  ok: boolean;
  error?: string;
  durationMs: number;
}

export interface AiExecutionMeta {
  providerUsed: ConcreteAiProvider;
  modelUsed: string;
  fallbackTriggered: boolean;
  fallbackReason?: string;
  attemptedProviders: ProviderAttempt[];
}

export class AiRouterError extends Error {
  readonly attempts: ProviderAttempt[];

  constructor(message: string, attempts: ProviderAttempt[]) {
    super(message);
    this.name = "AiRouterError";
    this.attempts = attempts;
  }
}

export interface AiRequestOptions {
  task: AiTaskType;
  preferredProvider?: AiProviderId;
  systemInstruction: string;
  prompt: string;
  jsonMode?: boolean;
  maxOutputTokens?: number;
  temperature?: number;
  timeoutMs?: number;
  simulateFailureProvider?: ConcreteAiProvider;
}

export function resolveProviderOrder(
  task: AiTaskType,
  preferred: AiProviderId = "auto"
): ConcreteAiProvider[] {
  if (preferred === "gemini") return ["gemini", "groq"];
  if (preferred === "groq") return ["groq", "gemini"];
  if (task === "edit") return ["groq", "gemini"];
  return ["gemini", "groq"];
}

function getModelName(provider: ConcreteAiProvider): string {
  const cfg = getAiEnvConfig();
  return provider === "gemini" ? cfg.geminiModel : cfg.groqModel;
}

async function invokeSingleProvider(
  provider: ConcreteAiProvider,
  options: AiRequestOptions
): Promise<{ text: string; model: string }> {
  if (options.simulateFailureProvider === provider) {
    throw new Error(
      `429 Simulated rate limit / outage for provider ${provider}`
    );
  }

  if (provider === "gemini") {
    return callGeminiText({
      systemInstruction: options.systemInstruction,
      prompt: options.prompt,
      jsonMode: options.jsonMode,
      maxOutputTokens: options.maxOutputTokens,
      timeoutMs: options.timeoutMs,
    });
  }

  return callGroqText({
    systemInstruction: options.systemInstruction,
    prompt: options.prompt,
    jsonMode: options.jsonMode,
    maxOutputTokens: options.maxOutputTokens,
    temperature: options.temperature,
    timeoutMs: options.timeoutMs,
  });
}

export async function runAiText(
  options: AiRequestOptions
): Promise<{ text: string; meta: AiExecutionMeta }> {
  const order = resolveProviderOrder(options.task, options.preferredProvider);
  const attempts: ProviderAttempt[] = [];
  let fallbackReason: string | undefined;

  for (let i = 0; i < order.length; i++) {
    const provider = order[i];
    const model = getModelName(provider);
    const started = Date.now();

    try {
      const result = await invokeSingleProvider(provider, options);
      attempts.push({
        provider,
        model: result.model,
        ok: true,
        durationMs: Date.now() - started,
      });

      return {
        text: result.text,
        meta: {
          providerUsed: provider,
          modelUsed: result.model,
          fallbackTriggered: i > 0,
          fallbackReason,
          attemptedProviders: attempts,
        },
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      attempts.push({
        provider,
        model,
        ok: false,
        error: msg,
        durationMs: Date.now() - started,
      });
      if (!fallbackReason) {
        fallbackReason = `${provider}: ${msg}`;
      }
    }
  }

  throw new AiRouterError(
    `Все AI-провайдеры недоступны: ${attempts
      .map((a) => `${a.provider} (${a.error})`)
      .join(" | ")}`,
    attempts
  );
}

export async function runAiJson<T>(
  options: AiRequestOptions,
  schema: z.ZodType<T>
): Promise<{ data: T; meta: AiExecutionMeta }> {
  const order = resolveProviderOrder(options.task, options.preferredProvider);
  const attempts: ProviderAttempt[] = [];
  let fallbackReason: string | undefined;

  for (let i = 0; i < order.length; i++) {
    const provider = order[i];
    const model = getModelName(provider);
    const started = Date.now();

    try {
      const result = await invokeSingleProvider(provider, {
        ...options,
        jsonMode: true,
      });
      const parsed = parseWithSchema(result.text, schema);
      attempts.push({
        provider,
        model: result.model,
        ok: true,
        durationMs: Date.now() - started,
      });

      return {
        data: parsed,
        meta: {
          providerUsed: provider,
          modelUsed: result.model,
          fallbackTriggered: i > 0,
          fallbackReason,
          attemptedProviders: attempts,
        },
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      attempts.push({
        provider,
        model,
        ok: false,
        error: msg,
        durationMs: Date.now() - started,
      });
      if (!fallbackReason) {
        fallbackReason = `${provider}: ${msg}`;
      }
    }
  }

  throw new AiRouterError(
    `Не удалось получить валидный JSON ни от одного AI-провайдера: ${attempts
      .map((a) => `${a.provider} (${a.error})`)
      .join(" | ")}`,
    attempts
  );
}

export async function streamAiText(options: AiRequestOptions): Promise<{
  stream: AsyncGenerator<string>;
  meta: AiExecutionMeta;
}> {
  const order = resolveProviderOrder(options.task, options.preferredProvider);
  const attempts: ProviderAttempt[] = [];
  let fallbackReason: string | undefined;

  for (let i = 0; i < order.length; i++) {
    const provider = order[i];
    const model = getModelName(provider);
    const started = Date.now();

    try {
      if (options.simulateFailureProvider === provider) {
        throw new Error(
          `429 Simulated rate limit / outage for provider ${provider}`
        );
      }

      const rawGen =
        provider === "gemini"
          ? streamGeminiText({
              systemInstruction: options.systemInstruction,
              prompt: options.prompt,
              jsonMode: options.jsonMode,
              maxOutputTokens: options.maxOutputTokens,
              timeoutMs: options.timeoutMs,
            })
          : streamGroqText({
              systemInstruction: options.systemInstruction,
              prompt: options.prompt,
              jsonMode: options.jsonMode,
              maxOutputTokens: options.maxOutputTokens,
              temperature: options.temperature,
              timeoutMs: options.timeoutMs,
            });

      const first = await rawGen.next();
      if (first.done && !first.value) {
        throw new Error(`Провайдер ${provider} завершил стрим без данных`);
      }

      attempts.push({
        provider,
        model,
        ok: true,
        durationMs: Date.now() - started,
      });

      async function* combinedStream(): AsyncGenerator<string> {
        if (!first.done && typeof first.value === "string") {
          yield first.value;
        }
        for await (const chunk of rawGen) {
          yield chunk;
        }
      }

      return {
        stream: combinedStream(),
        meta: {
          providerUsed: provider,
          modelUsed: model,
          fallbackTriggered: i > 0,
          fallbackReason,
          attemptedProviders: attempts,
        },
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      attempts.push({
        provider,
        model,
        ok: false,
        error: msg,
        durationMs: Date.now() - started,
      });
      if (!fallbackReason) {
        fallbackReason = `${provider}: ${msg}`;
      }
    }
  }

  throw new AiRouterError(
    `Все стриминговые AI-провайдеры недоступны: ${attempts
      .map((a) => `${a.provider} (${a.error})`)
      .join(" | ")}`,
    attempts
  );
}
