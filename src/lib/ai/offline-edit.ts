import {
  buildSlideFromBlueprint,
  convertSlideLayout,
} from "@/lib/layouts/templates";
import type {
  AiEditScope,
  ChartElement,
  Slide,
  SlideElement,
  TableElement,
  TextElement,
  ThemeDesignTokens,
} from "@/lib/types";

function shortenTextContent(text: string): string {
  const words = text.trim().split(/\s+/);
  if (words.length <= 5) return text;
  const keepCount = Math.max(4, Math.ceil(words.length * 0.58));
  return `${words.slice(0, keepCount).join(" ").replace(/[.,;:]+$/, "")}.`;
}

function buildChartFromText(
  text: string,
  base: SlideElement,
  theme: ThemeDesignTokens
): ChartElement {
  const numbers = (text.match(/\d+(?:[.,]\d+)?/g) ?? [])
    .map((n) => Number(n.replace(",", ".")))
    .filter((n) => Number.isFinite(n));

  const values =
    numbers.length >= 2 ? numbers.slice(0, 6) : [28, 42, 56, 74];
  const labels = values.map((_, i) => `Этап ${i + 1}`);

  return {
    id: base.id,
    type: "chart",
    x: base.x,
    y: base.y,
    w: Math.max(460, base.w),
    h: Math.max(300, base.h),
    zIndex: base.zIndex,
    chartType: "bar",
    title: "Визуализация показателей",
    labels,
    series: [
      {
        name: "Значение",
        values,
        color: theme.chartPalette[0],
      },
    ],
    showLegend: true,
    showValues: true,
  };
}

function buildTableFromText(
  text: string,
  base: SlideElement,
  theme: ThemeDesignTokens
): TableElement {
  const lines = text
    .split(/\r?\n+/)
    .map((l) => l.replace(/^•\s*/, "").trim())
    .filter(Boolean)
    .slice(0, 5);

  const rows =
    lines.length > 0
      ? lines.map((line, i) => [`Пункт ${i + 1}`, line])
      : [
          ["Параметр 1", "Базовое значение"],
          ["Параметр 2", "Целевое значение"],
        ];

  return {
    id: base.id,
    type: "table",
    x: base.x,
    y: base.y,
    w: Math.max(520, base.w),
    h: Math.max(240, base.h),
    zIndex: base.zIndex,
    headers: ["Пункт", "Содержание"],
    rows,
    fontSize: 16,
    headerBg: theme.accent,
    headerColor: "#FFFFFF",
    cellBg: theme.surface,
    cellColor: theme.textPrimary,
    borderColor: theme.border,
  };
}

export function applyOfflineAiEdit(params: {
  scope: AiEditScope;
  instruction: string;
  slides: Slide[];
  slideIndex: number;
  elementId?: string;
  theme: ThemeDesignTokens;
}): { summary: string; afterSlides: Slide[] } {
  const { scope, instruction, slides, slideIndex, elementId, theme } = params;
  const lower = instruction.toLowerCase();
  const nextSlides = structuredClone(slides);

  const isShorten = /сократ|кратк|сжа|меньш|корот/i.test(lower);
  const isChart = /график|диаграмм|chart/i.test(lower);
  const isTable = /таблиц|table/i.test(lower);
  const isCompare = /сравн|comparison/i.test(lower);
  const isAddSlide = /добав.*слайд|новый слайд|итогов.*слайд/i.test(lower);

  if (scope === "element" && elementId) {
    const targetSlide = nextSlides[slideIndex];
    if (targetSlide) {
      targetSlide.elements = targetSlide.elements.map((el) => {
        if (el.id !== elementId) return el;
        if (el.type === "text") {
          if (isChart) {
            return buildChartFromText(el.content, el, theme);
          }
          if (isTable) {
            return buildTableFromText(el.content, el, theme);
          }
          if (isShorten) {
            return {
              ...el,
              content: shortenTextContent(el.content),
            };
          }
          return {
            ...el,
            content: `${el.content.trim()} (уточнено: ${instruction.slice(0, 48)})`,
          };
        }
        return el;
      });
    }
    return {
      summary: isChart
        ? "Блок преобразован в диаграмму (локальная обработка)"
        : isTable
          ? "Блок преобразован в таблицу (локальная обработка)"
          : isShorten
            ? "Текст выбранного блока сокращён (локальная обработка)"
            : "Выбранный блок обновлён по команде (локальная обработка)",
      afterSlides: nextSlides,
    };
  }

  if (scope === "slide") {
    const current = nextSlides[slideIndex];
    if (current) {
      if (isCompare) {
        nextSlides[slideIndex] = convertSlideLayout(
          current,
          "comparison-split",
          theme
        );
        return {
          summary: "Слайд перестроен в композицию сравнения (локальная обработка)",
          afterSlides: nextSlides,
        };
      }
      if (isChart) {
        nextSlides[slideIndex] = convertSlideLayout(
          current,
          "chart-insights",
          theme
        );
        return {
          summary: "Слайд преобразован в график с выводами (локальная обработка)",
          afterSlides: nextSlides,
        };
      }
      if (isTable) {
        nextSlides[slideIndex] = convertSlideLayout(
          current,
          "data-table",
          theme
        );
        return {
          summary: "Слайд преобразован в таблицу данных (локальная обработка)",
          afterSlides: nextSlides,
        };
      }
      current.elements = current.elements.map((el) => {
        if (el.type !== "text") return el;
        if (isShorten && el.role !== "title") {
          return { ...el, content: shortenTextContent(el.content) };
        }
        return el;
      });
    }
    return {
      summary: isShorten
        ? "Тексты слайда сокращены (локальная обработка)"
        : "Слайд обновлён по команде (локальная обработка)",
      afterSlides: nextSlides,
    };
  }

  // scope === "deck"
  if (isAddSlide && nextSlides.length < 20) {
    const kpiSlide = buildSlideFromBlueprint(
      {
        layoutId: "big-numbers",
        title: "Итоговые показатели и выводы",
        metrics: [
          { value: "+35%", label: "Целевой рост эффективности по итогам внедрения" },
          { value: "2.5×", label: "Ускорение подготовки отчётных материалов" },
          { value: "99%", label: "Готовность ключевых этапов к запуску" },
        ],
      },
      theme,
      nextSlides.length
    );
    nextSlides.push(kpiSlide);
    return {
      summary: "В презентацию добавлен итоговый слайд с KPI (локальная обработка)",
      afterSlides: nextSlides,
    };
  }

  const editedDeck = nextSlides.map((s) => ({
    ...s,
    elements: s.elements.map((el) => {
      if (el.type !== "text") return el;
      const t = el as TextElement;
      if (isShorten && t.role !== "title") {
        return { ...t, content: shortenTextContent(t.content) };
      }
      return t;
    }),
  }));

  return {
    summary: isShorten
      ? "Тексты всей презентации сокращены для лучшей читаемости (локальная обработка)"
      : "Презентация обновлена по команде (локальная обработка)",
    afterSlides: editedDeck,
  };
}
