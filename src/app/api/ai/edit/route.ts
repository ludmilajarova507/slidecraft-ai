import { NextResponse } from "next/server";
import { z } from "zod";
import { getAiEnvConfig } from "@/lib/ai/config";
import { applyOfflineAiEdit } from "@/lib/ai/offline-edit";
import { buildAiEditPrompt } from "@/lib/ai/prompts";
import { AiRouterError, runAiJson } from "@/lib/ai/router";
import {
  AiEditBlueprintsResponseSchema,
  AiElementEditResponseSchema,
} from "@/lib/ai/schemas";
import { enforceDeckOverflow } from "@/lib/layout/overflow-guard";
import {
  buildSlideFromBlueprint,
  extractBlueprintFromSlide,
} from "@/lib/layouts/templates";
import type {
  ChartElement,
  Slide,
  SlideElement,
  TableElement,
  ThemeDesignTokens,
} from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EditRequestSchema = z.object({
  scope: z.enum(["element", "slide", "deck"]),
  instruction: z.string().min(2, "Введите AI-команду").max(2000),
  provider: z.enum(["auto", "gemini", "groq"]).default("auto"),
  simulateFailureProvider: z.enum(["gemini", "groq"]).optional(),
  theme: z.custom<ThemeDesignTokens>(),
  slides: z.array(z.custom<Slide>()).min(1).max(20),
  slideIndex: z.number().int().min(0),
  elementId: z.string().optional(),
  allowOfflineEdit: z.boolean().optional().default(false),
});

function computeChangedIndices(before: Slide[], after: Slide[]): number[] {
  const maxLen = Math.max(before.length, after.length);
  const changed: number[] = [];
  for (let i = 0; i < maxLen; i++) {
    if (JSON.stringify(before[i] ?? null) !== JSON.stringify(after[i] ?? null)) {
      changed.push(i);
    }
  }
  return changed.length > 0 ? changed : [0];
}

export async function POST(req: Request) {
  try {
    const raw = await req.json();
    const parsed = EditRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Некорректный запрос" },
        { status: 400 }
      );
    }

    const {
      scope,
      instruction,
      provider,
      simulateFailureProvider,
      theme,
      slides,
      slideIndex,
      elementId,
      allowOfflineEdit,
    } = parsed.data;

    const safeIndex = Math.max(0, Math.min(slides.length - 1, slideIndex));
    const beforeSlides = structuredClone(slides);

    const envCfg = getAiEnvConfig();
    const hasAnyKey =
      envCfg.geminiApiKey.length > 0 || envCfg.groqApiKey.length > 0;

    if (!hasAnyKey) {
      if (!allowOfflineEdit) {
        return NextResponse.json(
          {
            code: "NO_API_KEYS",
            error:
              "Не настроены GROQ_API_KEY или GEMINI_API_KEY в .env.local. Вы можете добавить ключи или выполнить локальную обработку без API.",
          },
          { status: 503 }
        );
      }

      const offline = applyOfflineAiEdit({
        scope,
        instruction,
        slides: beforeSlides,
        slideIndex: safeIndex,
        elementId,
        theme,
      });

      const guarded = enforceDeckOverflow(offline.afterSlides, theme, 20);
      return NextResponse.json({
        scope,
        instruction,
        summary: offline.summary,
        beforeSlides,
        afterSlides: guarded.slides,
        changedSlideIndices: computeChangedIndices(
          beforeSlides,
          guarded.slides
        ),
        overflowAdjustments: guarded.adjustments,
        meta: {
          providerUsed: "local",
          modelUsed: "local-edit-engine",
          fallbackTriggered: false,
          attemptedProviders: [],
        },
      });
    }

    if (scope === "element" && elementId) {
      const targetSlide = beforeSlides[safeIndex];
      const targetEl = targetSlide?.elements.find((el) => el.id === elementId);
      if (!targetSlide || !targetEl) {
        return NextResponse.json(
          { error: "Выбранный элемент не найден на слайде." },
          { status: 404 }
        );
      }

      const systemInstruction = `Ты — AI-редактор слайдов. Отредактируй ОДИН элемент слайда по инструкции пользователя.
Верни СТРОГО JSON вида:
{
  "summary": "Краткое описание правки на русском",
  "updatedText": "Новый текст (если блок остаётся текстовым)",
  "convertToChart": { "chartType": "bar"|"line"|"pie"|"donut", "title": "...", "labels": [...], "series": [{"name": "...", "values": [...]}] },
  "convertToTable": { "headers": [...], "rows": [[...]] }
}
Указывай ровно один из вариантов (updatedText, convertToChart или convertToTable).`;

      const { data, meta } = await runAiJson(
        {
          task: "edit",
          preferredProvider: provider,
          simulateFailureProvider,
          systemInstruction,
          prompt: `Команда: ${instruction}\n\nТекущий элемент:\n${JSON.stringify(targetEl)}`,
          maxOutputTokens: 3000,
        },
        AiElementEditResponseSchema
      );

      const nextSlides = structuredClone(beforeSlides);
      nextSlides[safeIndex].elements = nextSlides[safeIndex].elements.map(
        (el): SlideElement => {
          if (el.id !== elementId) return el;

          if (data.convertToChart) {
            const chartEl: ChartElement = {
              id: el.id,
              type: "chart",
              x: el.x,
              y: el.y,
              w: Math.max(480, el.w),
              h: Math.max(300, el.h),
              zIndex: el.zIndex,
              chartType: data.convertToChart.chartType,
              title: data.convertToChart.title,
              labels: data.convertToChart.labels,
              series: data.convertToChart.series.map((s, idx) => ({
                name: s.name,
                values: s.values,
                color: theme.chartPalette[idx % theme.chartPalette.length],
              })),
              showLegend: true,
              showValues: true,
            };
            return chartEl;
          }

          if (data.convertToTable) {
            const tableEl: TableElement = {
              id: el.id,
              type: "table",
              x: el.x,
              y: el.y,
              w: Math.max(520, el.w),
              h: Math.max(240, el.h),
              zIndex: el.zIndex,
              headers: data.convertToTable.headers,
              rows: data.convertToTable.rows,
              fontSize: 16,
              headerBg: theme.accent,
              headerColor: "#FFFFFF",
              cellBg: theme.surface,
              cellColor: theme.textPrimary,
              borderColor: theme.border,
            };
            return tableEl;
          }

          if (el.type === "text" && typeof data.updatedText === "string") {
            return {
              ...el,
              content: data.updatedText,
            };
          }

          return el;
        }
      );

      const guarded = enforceDeckOverflow(nextSlides, theme, 20);
      return NextResponse.json({
        scope,
        instruction,
        summary: data.summary,
        beforeSlides,
        afterSlides: guarded.slides,
        changedSlideIndices: computeChangedIndices(
          beforeSlides,
          guarded.slides
        ),
        overflowAdjustments: guarded.adjustments,
        meta,
      });
    }

    if (scope === "slide") {
      const targetBlueprint = extractBlueprintFromSlide(beforeSlides[safeIndex]);
      const { systemInstruction, prompt } = buildAiEditPrompt({
        scope: "slide",
        instruction,
        targetContextJson: JSON.stringify(targetBlueprint),
      });

      const { data, meta } = await runAiJson(
        {
          task: "edit",
          preferredProvider: provider,
          simulateFailureProvider,
          systemInstruction,
          prompt,
          maxOutputTokens: 6000,
        },
        AiEditBlueprintsResponseSchema
      );

      const replacementSlides = data.slides.map((bp, i) =>
        buildSlideFromBlueprint(bp, theme, safeIndex + i)
      );
      if (replacementSlides[0]) {
        replacementSlides[0].id = beforeSlides[safeIndex].id;
      }

      const merged = [
        ...beforeSlides.slice(0, safeIndex),
        ...replacementSlides,
        ...beforeSlides.slice(safeIndex + 1),
      ];

      const guarded = enforceDeckOverflow(merged, theme, 20);
      return NextResponse.json({
        scope,
        instruction,
        summary: data.summary,
        beforeSlides,
        afterSlides: guarded.slides,
        changedSlideIndices: computeChangedIndices(
          beforeSlides,
          guarded.slides
        ),
        overflowAdjustments: guarded.adjustments,
        meta,
      });
    }

    // scope === "deck"
    const deckBlueprints = beforeSlides.map((s) =>
      extractBlueprintFromSlide(s)
    );
    const { systemInstruction, prompt } = buildAiEditPrompt({
      scope: "deck",
      instruction,
      targetContextJson: JSON.stringify(deckBlueprints),
    });

    const { data, meta } = await runAiJson(
      {
        task: "edit",
        preferredProvider: provider,
        simulateFailureProvider,
        systemInstruction,
        prompt,
        maxOutputTokens: 12000,
      },
      AiEditBlueprintsResponseSchema
    );

    const rebuiltSlides = data.slides.map((bp, i) => {
      const built = buildSlideFromBlueprint(bp, theme, i);
      if (beforeSlides[i]) {
        built.id = beforeSlides[i].id;
      }
      return built;
    });

    const guarded = enforceDeckOverflow(rebuiltSlides, theme, 20);
    return NextResponse.json({
      scope,
      instruction,
      summary: data.summary,
      beforeSlides,
      afterSlides: guarded.slides,
      changedSlideIndices: computeChangedIndices(
        beforeSlides,
        guarded.slides
      ),
      overflowAdjustments: guarded.adjustments,
      meta,
    });
  } catch (err) {
    if (err instanceof AiRouterError) {
      return NextResponse.json(
        {
          code: "AI_UNAVAILABLE",
          error: err.message,
          attempts: err.attempts,
        },
        { status: 503 }
      );
    }
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
