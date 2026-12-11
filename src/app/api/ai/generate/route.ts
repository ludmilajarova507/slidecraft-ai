import { z } from "zod";
import { getAiEnvConfig } from "@/lib/ai/config";
import { extractJsonString } from "@/lib/ai/json-extract";
import { buildStructuredDeckLocally } from "@/lib/ai/offline-fallback";
import { buildGenerateDeckPrompt } from "@/lib/ai/prompts";
import { AiRouterError, runAiJson, streamAiText } from "@/lib/ai/router";
import {
  GeneratedDeckBlueprintSchema,
  SlideBlueprintSchema,
} from "@/lib/ai/schemas";
import {
  enforceDeckOverflow,
  enforceSlideOverflow,
  type OverflowAdjustment,
} from "@/lib/layout/overflow-guard";
import { buildSlideFromBlueprint } from "@/lib/layouts/templates";
import { getThemeById } from "@/lib/styles/themes";
import type { Slide, ThemeDesignTokens } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GenerateRequestSchema = z.object({
  prompt: z.string().max(4000).optional().default(""),
  sourceText: z.string().max(50000).optional().default(""),
  slideCount: z.number().int().min(3).max(20).default(6),
  mode: z.enum(["preserve", "ai-rewrite"]).default("ai-rewrite"),
  themeId: z.string().default("swiss-editorial"),
  customTheme: z.custom<ThemeDesignTokens>().optional(),
  provider: z.enum(["auto", "gemini", "groq"]).default("auto"),
  simulateFailureProvider: z.enum(["gemini", "groq"]).optional(),
  allowOfflineDraft: z.boolean().optional().default(false),
});

function formatSse(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

/**
 * Инкрементальный извлекатель завершённых JSON-объектов внутри массива `"slides": [ ... ]`
 * по мере поступления чанков из LLM-потока.
 */
class IncrementalSlidesExtractor {
  private buffer = "";
  private arrayStartIndex = -1;
  private cursor = 0;
  private objStart = -1;
  private depth = 0;
  private inString = false;
  private escaped = false;

  push(chunk: string): string[] {
    this.buffer += chunk;
    const completed: string[] = [];

    if (this.arrayStartIndex === -1) {
      const match = /"slides"\s*:\s*\[/.exec(this.buffer);
      if (!match) return completed;
      this.arrayStartIndex = match.index + match[0].length;
      this.cursor = this.arrayStartIndex;
    }

    for (let i = this.cursor; i < this.buffer.length; i++) {
      const ch = this.buffer[i];
      if (this.escaped) {
        this.escaped = false;
        continue;
      }
      if (ch === "\\" && this.inString) {
        this.escaped = true;
        continue;
      }
      if (ch === '"') {
        this.inString = !this.inString;
        continue;
      }
      if (this.inString) continue;

      if (ch === "{") {
        if (this.depth === 0) {
          this.objStart = i;
        }
        this.depth++;
      } else if (ch === "}") {
        this.depth--;
        if (this.depth === 0 && this.objStart !== -1) {
          completed.push(this.buffer.slice(this.objStart, i + 1));
          this.objStart = -1;
        }
      } else if (ch === "]" && this.depth === 0) {
        this.cursor = i + 1;
        return completed;
      }
    }

    this.cursor = this.buffer.length;
    return completed;
  }

  getFullText(): string {
    return this.buffer;
  }
}

export async function POST(req: Request) {
  let payload: z.infer<typeof GenerateRequestSchema>;
  try {
    const raw = await req.json();
    const parsed = GenerateRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return new Response(
        JSON.stringify({
          error: parsed.error.issues[0]?.message ?? "Некорректные параметры",
        }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }
    payload = parsed.data;
  } catch {
    return new Response(JSON.stringify({ error: "Некорректный JSON" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!payload.prompt.trim() && !payload.sourceText.trim()) {
    return new Response(
      JSON.stringify({
        error: "Укажите тему презентации или загрузите исходный текст/документ.",
      }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  const theme =
    payload.customTheme ?? getThemeById(payload.themeId, []);
  const envCfg = getAiEnvConfig();
  const hasAnyKey =
    envCfg.geminiApiKey.length > 0 || envCfg.groqApiKey.length > 0;

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const safeClose = () => {
        if (!closed) {
          closed = true;
          try {
            controller.close();
          } catch {
            // Игнорируем повторное закрытие потока
          }
        }
      };
      const send = (event: string, data: unknown) => {
        if (closed) return;
        controller.enqueue(encoder.encode(formatSse(event, data)));
      };

      try {
        send("status", {
          stage: "connecting",
          message: "Подключаем LLM-провайдер и готовим раскадровку...",
        });

        if (!hasAnyKey && payload.allowOfflineDraft) {
          send("meta", {
            providerUsed: "local",
            modelUsed: "local-structured-builder",
            fallbackTriggered: false,
            attemptedProviders: [],
          });

          const localDeck = buildStructuredDeckLocally({
            prompt: payload.prompt,
            sourceText: payload.sourceText,
            slideCount: payload.slideCount,
            mode: payload.mode,
            theme,
          });

          send("outline", {
            title: localDeck.title,
            description: localDeck.description,
            expectedSlides: localDeck.slides.length,
          });

          for (let idx = 0; idx < localDeck.slides.length; idx++) {
            send("slide", {
              index: idx,
              slide: localDeck.slides[idx],
            });
            await new Promise((r) => setTimeout(r, 90));
          }

          if (localDeck.adjustments.length > 0) {
            send("overflow_adjusted", {
              adjustments: localDeck.adjustments,
            });
          }

          send("done", {
            title: localDeck.title,
            description: localDeck.description,
            slides: localDeck.slides,
            adjustments: localDeck.adjustments,
            meta: {
              providerUsed: "local",
              modelUsed: "local-structured-builder",
              fallbackTriggered: false,
            },
          });
          return;
        }

        if (!hasAnyKey) {
          send("error", {
            code: "NO_API_KEYS",
            message:
              "Не заданы GEMINI_API_KEY или GROQ_API_KEY в .env.local. Вы можете добавить ключи или собрать локальную структуру без API.",
          });
          return;
        }

        const { systemInstruction, prompt } = buildGenerateDeckPrompt({
          prompt:
            payload.prompt.trim() ||
            "Создай структурированную презентацию по приложенному материалу",
          sourceText: payload.sourceText,
          slideCount: payload.slideCount,
          mode: payload.mode,
          themeName: theme.name,
        });

        const { stream: llmStream, meta } = await streamAiText({
          task: "generate",
          preferredProvider: payload.provider,
          simulateFailureProvider: payload.simulateFailureProvider,
          systemInstruction,
          prompt,
          jsonMode: true,
          maxOutputTokens: 12000,
          timeoutMs: 65000,
        });

        send("meta", meta);
        send("status", {
          stage: "streaming",
          message: meta.fallbackTriggered
            ? `Активирован автоматический fallback → ${meta.providerUsed} (${meta.modelUsed})`
            : `Потоковая генерация через ${meta.providerUsed} (${meta.modelUsed})`,
        });

        const extractor = new IncrementalSlidesExtractor();
        const streamedSlides: Slide[] = [];
        const streamAdjustments: OverflowAdjustment[] = [];
        let outlineTitle =
          payload.prompt.trim().slice(0, 70) || "Новая презентация";

        for await (const chunk of llmStream) {
          const rawSlideObjs = extractor.push(chunk);
          for (const rawObj of rawSlideObjs) {
            try {
              const parsedObj = JSON.parse(rawObj) as unknown;
              const validBp = SlideBlueprintSchema.safeParse(parsedObj);
              if (!validBp.success) continue;

              const builtSlide = buildSlideFromBlueprint(
                validBp.data,
                theme,
                streamedSlides.length
              );
              const checked = enforceSlideOverflow(
                builtSlide,
                theme,
                streamedSlides.length,
                streamedSlides.length < 19
              );

              for (const finalSlide of checked.slides) {
                if (streamedSlides.length >= 20) break;
                const normalizedSlide: Slide = {
                  ...finalSlide,
                  order: streamedSlides.length,
                };
                streamedSlides.push(normalizedSlide);
                send("slide", {
                  index: normalizedSlide.order,
                  slide: normalizedSlide,
                });
              }

              if (checked.adjustments.length > 0) {
                streamAdjustments.push(...checked.adjustments);
                send("overflow_adjusted", {
                  adjustments: checked.adjustments,
                });
              }
            } catch {
              // Пропускаем неполный/невалидный промежуточный фрагмент и валидируем целиком в конце
            }
          }
        }

        const fullRaw = extractor.getFullText();
        let finalTitle = outlineTitle;
        let finalDescription = "";
        let finalSlides = streamedSlides;
        let finalAdjustments = streamAdjustments;

        try {
          const fullJson = JSON.parse(extractJsonString(fullRaw)) as unknown;
          const validatedDeck =
            GeneratedDeckBlueprintSchema.safeParse(fullJson);
          if (validatedDeck.success) {
            finalTitle = validatedDeck.data.title;
            finalDescription = validatedDeck.data.description ?? "";
            outlineTitle = finalTitle;

            if (streamedSlides.length < validatedDeck.data.slides.length) {
              const allBuilt = validatedDeck.data.slides.map((bp, idx) =>
                buildSlideFromBlueprint(bp, theme, idx)
              );
              const guarded = enforceDeckOverflow(allBuilt, theme, 20);
              for (
                let i = streamedSlides.length;
                i < guarded.slides.length;
                i++
              ) {
                send("slide", { index: i, slide: guarded.slides[i] });
              }
              finalSlides = guarded.slides;
              finalAdjustments = guarded.adjustments;
            }
          }
        } catch {
          // Если полный JSON не распарсился, но потоково уже набрали слайды — дожимаем или делаем fallback JSON-запрос
        }

        if (finalSlides.length === 0) {
          const fallbackRes = await runAiJson(
            {
              task: "generate",
              preferredProvider:
                meta.providerUsed === "gemini" ? "groq" : "gemini",
              systemInstruction,
              prompt,
              maxOutputTokens: 12000,
            },
            GeneratedDeckBlueprintSchema
          );
          finalTitle = fallbackRes.data.title;
          finalDescription = fallbackRes.data.description ?? "";
          const built = fallbackRes.data.slides.map((bp, idx) =>
            buildSlideFromBlueprint(bp, theme, idx)
          );
          const guarded = enforceDeckOverflow(built, theme, 20);
          finalSlides = guarded.slides;
          finalAdjustments = guarded.adjustments;
          for (let i = 0; i < finalSlides.length; i++) {
            send("slide", { index: i, slide: finalSlides[i] });
          }
        }

        send("done", {
          title: finalTitle,
          description: finalDescription,
          slides: finalSlides,
          adjustments: finalAdjustments,
          meta,
        });
      } catch (err) {
        if (err instanceof AiRouterError) {
          send("error", {
            code: "AI_UNAVAILABLE",
            message: err.message,
            attempts: err.attempts,
          });
        } else {
          const msg = err instanceof Error ? err.message : String(err);
          send("error", {
            code: "AI_ERROR",
            message: msg,
          });
        }
      } finally {
        safeClose();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
