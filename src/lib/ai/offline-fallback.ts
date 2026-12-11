import { buildSlideFromBlueprint } from "@/lib/layouts/templates";
import { enforceDeckOverflow } from "@/lib/layout/overflow-guard";
import type { SlideBlueprint } from "@/lib/ai/schemas";
import type {
  ProcessingMode,
  Slide,
  ThemeDesignTokens,
} from "@/lib/types";
import type { OverflowAdjustment } from "@/lib/layout/overflow-guard";

export function buildStructuredDeckLocally(input: {
  prompt: string;
  sourceText?: string;
  slideCount: number;
  mode: ProcessingMode;
  theme: ThemeDesignTokens;
}): {
  title: string;
  description: string;
  slides: Slide[];
  adjustments: OverflowAdjustment[];
} {
  const count = Math.max(3, Math.min(20, input.slideCount));
  const rawMaterial = (input.sourceText || input.prompt || "Презентация")
    .replace(/\r\n/g, "\n")
    .trim();

  const paragraphs = rawMaterial
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  const sentences = rawMaterial
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const chunks = paragraphs.length >= 2 ? paragraphs : sentences;
  const deckTitle =
    (input.prompt || chunks[0] || "Новая презентация")
      .split(/\n/)[0]
      .slice(0, 72)
      .trim() || "Новая презентация";

  const blueprints: SlideBlueprint[] = [];

  blueprints.push({
    layoutId: "title-hero",
    eyebrow:
      input.mode === "preserve"
        ? "ИСХОДНАЯ РЕДАКЦИЯ"
        : "СТРУКТУРИРОВАННЫЙ ОБЗОР",
    title: deckTitle,
    subtitle:
      chunks[0]?.slice(0, 220) ||
      "Автоматически скомпонованная презентация SlideCraft AI",
  });

  const rotatingLayouts: SlideBlueprint["layoutId"][] = [
    "two-columns",
    "big-numbers",
    "process-diagram",
    "chart-insights",
    "data-table",
    "comparison-split",
    "three-columns",
    "timeline",
    "media-split",
    "quote-spotlight",
  ];

  for (let i = 1; i < count; i++) {
    const startIdx = Math.floor(((i - 1) * chunks.length) / Math.max(1, count - 1));
    const endIdx = Math.max(
      startIdx + 1,
      Math.floor((i * chunks.length) / Math.max(1, count - 1))
    );
    const sliceChunks = chunks.slice(startIdx, endIdx);
    const chunkA =
      sliceChunks[0] ??
      chunks[i % Math.max(1, chunks.length)] ??
      `Ключевой тезис раздела ${i}: развитие продукта и измеримые цели.`;
    const chunkB =
      sliceChunks.slice(1).join("\n\n") ||
      chunks[(i + 1) % Math.max(1, chunks.length)] ||
      `Практические шаги и контроль качества выполнения на этапе ${i}.`;

    if (input.mode === "preserve") {
      blueprints.push({
        layoutId: "two-columns",
        title: `Раздел ${i}: ${deckTitle.slice(0, 40)}`,
        columns: [
          { heading: "Исходный материал", body: chunkA },
          { heading: "Продолжение раздела", body: chunkB },
        ],
      });
      continue;
    }

    if (i === count - 1) {
      blueprints.push({
        layoutId: "quote-spotlight",
        eyebrow: "ИТОГОВЫЙ ВЫВОД",
        title: "Ключевой результат",
        quote: {
          text:
            chunks[chunks.length - 1]?.slice(0, 200) ||
            "Системный подход объединяет стратегию, аналитику и чистую визуальную подачу.",
          author: deckTitle,
        },
      });
      continue;
    }

    const layout = rotatingLayouts[(i - 1) % rotatingLayouts.length];

    switch (layout) {
      case "big-numbers":
        blueprints.push({
          layoutId: "big-numbers",
          title: `Ключевые показатели · Раздел ${i}`,
          metrics: [
            { value: "+38%", label: chunkA.slice(0, 110) },
            { value: "2.4×", label: chunkB.slice(0, 110) },
            { value: "96%", label: "Готовность команды к масштабированию" },
          ],
        });
        break;
      case "chart-insights":
        blueprints.push({
          layoutId: "chart-insights",
          title: `Динамика показателей · Этап ${i}`,
          chart: {
            chartType: "bar",
            title: "Рост по кварталам",
            labels: ["Q1", "Q2", "Q3", "Q4"],
            series: [{ name: "Показатель", values: [24, 39, 54, 72] }],
          },
          bullets: [chunkA.slice(0, 130), chunkB.slice(0, 130)],
        });
        break;
      case "data-table":
        blueprints.push({
          layoutId: "data-table",
          title: `Структура параметров · Блок ${i}`,
          table: {
            headers: ["Направление", "Текущий статус", "Целевой ориентир"],
            rows: [
              ["Основные тезисы", chunkA.slice(0, 80), "Закреплено в плане"],
              ["Следующий этап", chunkB.slice(0, 80), "Запуск в текущем цикле"],
            ],
          },
        });
        break;
      case "process-diagram":
      case "timeline":
        blueprints.push({
          layoutId: layout,
          title: `Последовательность этапов · Раздел ${i}`,
          diagram: {
            variant: layout === "timeline" ? "timeline" : "process",
            nodes: [
              { title: "Подготовка", description: chunkA.slice(0, 90) },
              { title: "Реализация", description: chunkB.slice(0, 90) },
              { title: "Результат", description: "Валидация и выпуск версии" },
            ],
          },
        });
        break;
      case "three-columns":
        blueprints.push({
          layoutId: "three-columns",
          title: `Три ключевых опоры · Раздел ${i}`,
          columns: [
            { heading: "Контекст", body: chunkA.slice(0, 180) },
            { heading: "Решение", body: chunkB.slice(0, 180) },
            {
              heading: "Эффект",
              body: "Измеримое ускорение процессов и повышение качества.",
            },
          ],
        });
        break;
      case "comparison-split":
        blueprints.push({
          layoutId: "comparison-split",
          title: `Сравнение подходов · Раздел ${i}`,
          comparison: {
            leftTitle: "Базовый вариант",
            leftPoints: [chunkA.slice(0, 130)],
            rightTitle: "Целевое решение",
            rightPoints: [chunkB.slice(0, 130)],
          },
        });
        break;
      case "media-split":
        blueprints.push({
          layoutId: "media-split",
          title: `Ключевые акценты · Раздел ${i}`,
          bullets: [chunkA.slice(0, 180), chunkB.slice(0, 180)],
          mediaCaption: deckTitle,
        });
        break;
      default:
        blueprints.push({
          layoutId: "two-columns",
          title: `Раздел ${i}: ${deckTitle.slice(0, 40)}`,
          columns: [
            { heading: "Основные положения", body: chunkA.slice(0, 380) },
            { heading: "Практический фокус", body: chunkB.slice(0, 380) },
          ],
        });
        break;
    }
  }

  const rawSlides = blueprints.map((bp, idx) =>
    buildSlideFromBlueprint(bp, input.theme, idx)
  );
  const guarded = enforceDeckOverflow(rawSlides, input.theme, 20);

  return {
    title: deckTitle,
    description:
      input.mode === "preserve"
        ? "Сформировано с сохранением исходных формулировок"
        : "Локальная структурированная сборка",
    slides: guarded.slides,
    adjustments: guarded.adjustments,
  };
}
