import type { SlideBlueprint } from "@/lib/ai/schemas";
import type {
  DiagramNode,
  Slide,
  SlideElement,
  SlideLayoutId,
  TextElement,
  ThemeDesignTokens,
} from "@/lib/types";

export interface LayoutMeta {
  id: SlideLayoutId;
  name: string;
  category: "Структура" | "Текст" | "Данные" | "Сравнение" | "Процессы";
  description: string;
  maxCharsPerBlock: number;
}

export const LAYOUT_GALLERY: LayoutMeta[] = [
  {
    id: "title-hero",
    name: "Титульный слайд",
    category: "Структура",
    description: "Крупный заголовок, надзаголовок и вводный подзаголовок",
    maxCharsPerBlock: 220,
  },
  {
    id: "section-divider",
    name: "Разделитель главы",
    category: "Структура",
    description: "Акцентная пауза перед новым смысловым разделом",
    maxCharsPerBlock: 180,
  },
  {
    id: "two-columns",
    name: "Две колонки",
    category: "Текст",
    description: "Сбалансированная подача двух тезисов или блоков текста",
    maxCharsPerBlock: 480,
  },
  {
    id: "three-columns",
    name: "Три колонки",
    category: "Текст",
    description: "Три равнозначных направления, аргумента или функции",
    maxCharsPerBlock: 280,
  },
  {
    id: "quote-spotlight",
    name: "Цитата / Манифест",
    category: "Текст",
    description: "Выделенная цитата крупной типографикой с указанием автора",
    maxCharsPerBlock: 280,
  },
  {
    id: "big-numbers",
    name: "Крупные цифры (KPI)",
    category: "Данные",
    description: "До 3 ключевых метрик с крупными значениями и пояснениями",
    maxCharsPerBlock: 180,
  },
  {
    id: "comparison-split",
    name: "Сравнение «До / После»",
    category: "Сравнение",
    description: "Контрастное сопоставление двух вариантов или подходов",
    maxCharsPerBlock: 380,
  },
  {
    id: "timeline",
    name: "Таймлайн",
    category: "Процессы",
    description: "Хронология этапов, релизов или дорожная карта по шагам",
    maxCharsPerBlock: 180,
  },
  {
    id: "chart-insights",
    name: "График и выводы",
    category: "Данные",
    description: "Интерактивная диаграмма слева и аналитические выводы справа",
    maxCharsPerBlock: 380,
  },
  {
    id: "data-table",
    name: "Таблица данных",
    category: "Данные",
    description: "Структурированная таблица с заголовками и строками",
    maxCharsPerBlock: 520,
  },
  {
    id: "media-split",
    name: "Визуал + тезисы",
    category: "Структура",
    description: "Текстовый блок с ключевыми пунктами и векторная медиа-область",
    maxCharsPerBlock: 420,
  },
  {
    id: "process-diagram",
    name: "Схема процесса",
    category: "Процессы",
    description: "Последовательность шагов или иерархическая схема со связями",
    maxCharsPerBlock: 180,
  },
];

function nextId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `el-${Math.random().toString(36).slice(2, 10)}`;
}

function makeMediaPlaceholderDataUrl(
  caption: string,
  theme: ThemeDesignTokens
): string {
  const safeCaption = (caption || "Визуальный блок").replace(/[<>&"]/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="460" viewBox="0 0 600 460">
  <rect width="600" height="460" fill="${theme.surfaceAlt}"/>
  <rect x="36" y="36" width="528" height="388" rx="${theme.borderRadius}" fill="${theme.surface}" stroke="${theme.border}" stroke-width="2"/>
  <circle cx="150" cy="180" r="64" fill="${theme.accentMuted}"/>
  <circle cx="150" cy="180" r="28" fill="${theme.accent}"/>
  <rect x="250" y="135" width="250" height="16" rx="4" fill="${theme.border}"/>
  <rect x="250" y="169" width="190" height="12" rx="4" fill="${theme.border}"/>
  <rect x="250" y="199" width="220" height="12" rx="4" fill="${theme.border}"/>
  <text x="300" y="340" text-anchor="middle" font-family="sans-serif" font-size="18" font-weight="600" fill="${theme.textSecondary}">${safeCaption}</text>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function makeTitleElement(
  title: string,
  theme: ThemeDesignTokens,
  x = 84,
  y = 64,
  w = 1112,
  h = 74,
  fontSize = 36
): TextElement {
  return {
    id: nextId(),
    type: "text",
    role: "title",
    x,
    y,
    w,
    h,
    zIndex: 2,
    content: title,
    fontSize,
    fontFamily: theme.typography.headingFont,
    fontWeight: theme.typography.headingWeight,
    color: theme.textPrimary,
    align: "left",
    lineHeight: 1.18,
  };
}

export function buildSlideFromBlueprint(
  bp: SlideBlueprint,
  theme: ThemeDesignTokens,
  order: number
): Slide {
  const elements: SlideElement[] = [];

  switch (bp.layoutId) {
    case "title-hero": {
      if (bp.eyebrow) {
        elements.push({
          id: nextId(),
          type: "text",
          role: "caption",
          x: 84,
          y: 145,
          w: 640,
          h: 34,
          zIndex: 2,
          content: bp.eyebrow.toUpperCase(),
          fontSize: 15,
          fontFamily: theme.typography.monoFont,
          fontWeight: 600,
          color: theme.accent,
          align: "left",
          lineHeight: 1.3,
        });
      }
      elements.push(
        makeTitleElement(bp.title, theme, 84, 198, 1060, 190, 56)
      );
      if (bp.subtitle) {
        elements.push({
          id: nextId(),
          type: "text",
          role: "subtitle",
          x: 84,
          y: 410,
          w: 920,
          h: 120,
          zIndex: 2,
          content: bp.subtitle,
          fontSize: 22,
          fontFamily: theme.typography.bodyFont,
          fontWeight: 400,
          color: theme.textSecondary,
          align: "left",
          lineHeight: 1.48,
        });
      }
      break;
    }

    case "section-divider": {
      elements.push({
        id: nextId(),
        type: "shape",
        shapeType: "rect",
        x: 84,
        y: 230,
        w: 84,
        h: 6,
        zIndex: 1,
        fill: theme.accent,
        stroke: theme.accent,
        strokeWidth: 0,
      });
      if (bp.eyebrow) {
        elements.push({
          id: nextId(),
          type: "text",
          role: "caption",
          x: 84,
          y: 175,
          w: 520,
          h: 36,
          zIndex: 2,
          content: bp.eyebrow.toUpperCase(),
          fontSize: 15,
          fontFamily: theme.typography.monoFont,
          fontWeight: 600,
          color: theme.accent,
          align: "left",
          lineHeight: 1.3,
        });
      }
      elements.push(
        makeTitleElement(bp.title, theme, 84, 265, 1060, 150, 52)
      );
      if (bp.subtitle) {
        elements.push({
          id: nextId(),
          type: "text",
          role: "subtitle",
          x: 84,
          y: 430,
          w: 860,
          h: 100,
          zIndex: 2,
          content: bp.subtitle,
          fontSize: 22,
          fontFamily: theme.typography.bodyFont,
          fontWeight: 400,
          color: theme.textSecondary,
          align: "left",
          lineHeight: 1.45,
        });
      }
      break;
    }

    case "quote-spotlight": {
      if (bp.eyebrow) {
        elements.push({
          id: nextId(),
          type: "text",
          role: "caption",
          x: 110,
          y: 145,
          w: 540,
          h: 36,
          zIndex: 2,
          content: bp.eyebrow.toUpperCase(),
          fontSize: 15,
          fontFamily: theme.typography.monoFont,
          fontWeight: 600,
          color: theme.accent,
          align: "left",
          lineHeight: 1.3,
        });
      }
      const quoteText = bp.quote?.text ?? bp.subtitle ?? bp.title;
      elements.push({
        id: nextId(),
        type: "text",
        role: "quote",
        x: 110,
        y: 200,
        w: 1060,
        h: 270,
        zIndex: 2,
        content: `«${quoteText.replace(/^«|»$/g, "")}»`,
        fontSize: 40,
        fontFamily: theme.typography.headingFont,
        fontWeight: 600,
        fontStyle: "italic",
        color: theme.textPrimary,
        align: "left",
        lineHeight: 1.3,
      });
      const author = bp.quote?.author ?? (bp.quote ? bp.title : "");
      if (author) {
        elements.push({
          id: nextId(),
          type: "text",
          role: "subtitle",
          x: 110,
          y: 500,
          w: 860,
          h: 50,
          zIndex: 2,
          content: author,
          fontSize: 20,
          fontFamily: theme.typography.bodyFont,
          fontWeight: 500,
          color: theme.textSecondary,
          align: "left",
          lineHeight: 1.4,
        });
      }
      break;
    }

    case "big-numbers": {
      elements.push(makeTitleElement(bp.title, theme));
      const metrics =
        bp.metrics && bp.metrics.length > 0
          ? bp.metrics.slice(0, 3)
          : (bp.bullets ?? ["Ключевой показатель"]).slice(0, 3).map((b, i) => ({
              value: `0${i + 1}`,
              label: b,
            }));
      const count = metrics.length;
      const gap = 32;
      const cardW = (1112 - gap * (count - 1)) / count;

      metrics.forEach((m, idx) => {
        const cx = 84 + idx * (cardW + gap);
        elements.push({
          id: nextId(),
          type: "shape",
          shapeType: "roundRect",
          x: cx,
          y: 180,
          w: cardW,
          h: 425,
          zIndex: 1,
          fill: theme.surface,
          stroke: theme.border,
          strokeWidth: theme.borderWidth,
        });
        elements.push({
          id: nextId(),
          type: "text",
          role: "kpi-value",
          x: cx + 28,
          y: 225,
          w: cardW - 56,
          h: 96,
          zIndex: 2,
          content: m.value,
          fontSize: count === 2 ? 66 : 56,
          fontFamily: theme.typography.headingFont,
          fontWeight: 700,
          color: theme.accent,
          align: "left",
          lineHeight: 1.1,
        });
        elements.push({
          id: nextId(),
          type: "text",
          role: "kpi-label",
          x: cx + 28,
          y: 345,
          w: cardW - 56,
          h: 220,
          zIndex: 2,
          content: m.label,
          fontSize: 19,
          fontFamily: theme.typography.bodyFont,
          fontWeight: 500,
          color: theme.textSecondary,
          align: "left",
          lineHeight: 1.48,
        });
      });
      break;
    }

    case "three-columns": {
      elements.push(makeTitleElement(bp.title, theme));
      const cols =
        bp.columns && bp.columns.length > 0
          ? bp.columns.slice(0, 3)
          : (bp.bullets ?? ["Тезис 1", "Тезис 2", "Тезис 3"])
              .slice(0, 3)
              .map((b, i) => ({ heading: `Направление 0${i + 1}`, body: b }));
      const gap = 28;
      const colW = (1112 - gap * (cols.length - 1)) / cols.length;

      cols.forEach((col, idx) => {
        const cx = 84 + idx * (colW + gap);
        elements.push({
          id: nextId(),
          type: "shape",
          shapeType: "roundRect",
          x: cx,
          y: 170,
          w: colW,
          h: 455,
          zIndex: 1,
          fill: theme.surface,
          stroke: theme.border,
          strokeWidth: theme.borderWidth,
        });
        elements.push({
          id: nextId(),
          type: "text",
          role: "body",
          x: cx + 26,
          y: 200,
          w: colW - 52,
          h: 395,
          zIndex: 2,
          content: `${col.heading}\n\n${col.body}`,
          fontSize: 19,
          fontFamily: theme.typography.bodyFont,
          fontWeight: 500,
          color: theme.textPrimary,
          align: "left",
          lineHeight: 1.5,
        });
      });
      break;
    }

    case "comparison-split": {
      elements.push(makeTitleElement(bp.title, theme));
      const cmp = bp.comparison ?? {
        leftTitle: bp.columns?.[0]?.heading ?? "Текущий подход",
        leftPoints: bp.columns?.[0]
          ? [bp.columns[0].body]
          : (bp.bullets?.slice(0, 2) ?? ["Ограничение текущего процесса"]),
        rightTitle: bp.columns?.[1]?.heading ?? "Новое решение",
        rightPoints: bp.columns?.[1]
          ? [bp.columns[1].body]
          : (bp.bullets?.slice(2) ?? ["Целевое улучшение"]),
      };

      const cards = [
        {
          x: 84,
          title: cmp.leftTitle,
          points: cmp.leftPoints,
          bg: theme.surface,
        },
        {
          x: 656,
          title: cmp.rightTitle,
          points: cmp.rightPoints,
          bg: theme.surfaceAlt,
        },
      ];

      cards.forEach((c) => {
        elements.push({
          id: nextId(),
          type: "shape",
          shapeType: "roundRect",
          x: c.x,
          y: 170,
          w: 540,
          h: 455,
          zIndex: 1,
          fill: c.bg,
          stroke: theme.border,
          strokeWidth: theme.borderWidth,
        });
        const bodyText = `${c.title}\n\n${c.points.map((p) => `• ${p}`).join("\n\n")}`;
        elements.push({
          id: nextId(),
          type: "text",
          role: "body",
          x: c.x + 30,
          y: 202,
          w: 480,
          h: 395,
          zIndex: 2,
          content: bodyText,
          fontSize: 20,
          fontFamily: theme.typography.bodyFont,
          fontWeight: 500,
          color: theme.textPrimary,
          align: "left",
          lineHeight: 1.48,
        });
      });
      break;
    }

    case "chart-insights": {
      elements.push(makeTitleElement(bp.title, theme));
      const chartData = bp.chart ?? {
        chartType: "bar" as const,
        title: bp.title,
        labels: ["Q1", "Q2", "Q3", "Q4"],
        series: [{ name: "Показатель", values: [24, 38, 49, 64] }],
      };

      elements.push({
        id: nextId(),
        type: "chart",
        x: 84,
        y: 165,
        w: 710,
        h: 465,
        zIndex: 2,
        chartType: chartData.chartType,
        title: chartData.title,
        labels: chartData.labels,
        series: chartData.series.map((s, idx) => ({
          name: s.name,
          values: s.values,
          color: theme.chartPalette[idx % theme.chartPalette.length],
        })),
        showLegend: true,
        showValues: true,
      });

      elements.push({
        id: nextId(),
        type: "shape",
        shapeType: "roundRect",
        x: 824,
        y: 165,
        w: 372,
        h: 465,
        zIndex: 1,
        fill: theme.surface,
        stroke: theme.border,
        strokeWidth: theme.borderWidth,
      });

      const insightText =
        bp.bullets && bp.bullets.length > 0
          ? `Ключевые выводы\n\n${bp.bullets.map((b) => `• ${b}`).join("\n\n")}`
          : (bp.subtitle ?? "Основные выводы по динамике показателей.");

      elements.push({
        id: nextId(),
        type: "text",
        role: "body",
        x: 852,
        y: 196,
        w: 316,
        h: 405,
        zIndex: 2,
        content: insightText,
        fontSize: 19,
        fontFamily: theme.typography.bodyFont,
        fontWeight: 500,
        color: theme.textPrimary,
        align: "left",
        lineHeight: 1.5,
      });
      break;
    }

    case "data-table": {
      elements.push(makeTitleElement(bp.title, theme));
      const tableData = bp.table ?? {
        headers: ["Критерий", "Значение", "Комментарий"],
        rows: (bp.bullets ?? ["Показатель 1", "Показатель 2"]).map((b, i) => [
          `Пункт ${i + 1}`,
          "—",
          b,
        ]),
      };

      elements.push({
        id: nextId(),
        type: "table",
        x: 84,
        y: 170,
        w: 1112,
        h: 445,
        zIndex: 2,
        fontSize: 18,
        headerBg: theme.accent,
        headerColor: "#FFFFFF",
        cellBg: theme.surface,
        cellColor: theme.textPrimary,
        borderColor: theme.border,
        headers: tableData.headers,
        rows: tableData.rows,
      });
      break;
    }

    case "timeline":
    case "process-diagram": {
      elements.push(makeTitleElement(bp.title, theme));
      const rawNodes =
        bp.diagram?.nodes && bp.diagram.nodes.length >= 2
          ? bp.diagram.nodes.slice(0, 5)
          : (bp.bullets ?? ["Этап 1", "Этап 2", "Этап 3"])
              .slice(0, 4)
              .map((b, i) => ({
                title: `Этап ${i + 1}`,
                description: b,
              }));

      const nodes: DiagramNode[] = rawNodes.map((n) => ({
        id: nextId(),
        title: n.title,
        description: n.description,
      }));

      elements.push({
        id: nextId(),
        type: "diagram",
        x: 84,
        y: 180,
        w: 1112,
        h: 390,
        zIndex: 2,
        variant:
          bp.layoutId === "timeline"
            ? "timeline"
            : (bp.diagram?.variant ?? "process"),
        accentColor: theme.accent,
        nodes,
      });

      if (bp.subtitle) {
        elements.push({
          id: nextId(),
          type: "text",
          role: "caption",
          x: 84,
          y: 590,
          w: 1112,
          h: 48,
          zIndex: 2,
          content: bp.subtitle,
          fontSize: 17,
          fontFamily: theme.typography.bodyFont,
          fontWeight: 400,
          color: theme.textSecondary,
          align: "left",
          lineHeight: 1.4,
        });
      }
      break;
    }

    case "media-split": {
      elements.push(makeTitleElement(bp.title, theme));
      const textContent =
        bp.bullets && bp.bullets.length > 0
          ? bp.bullets.map((b) => `• ${b}`).join("\n\n")
          : (bp.subtitle ??
            bp.columns?.map((c) => `${c.heading}: ${c.body}`).join("\n\n") ??
            "Основные тезисы раздела.");

      elements.push({
        id: nextId(),
        type: "text",
        role: "body",
        x: 84,
        y: 175,
        w: 560,
        h: 450,
        zIndex: 2,
        content: textContent,
        fontSize: 21,
        fontFamily: theme.typography.bodyFont,
        fontWeight: 500,
        color: theme.textPrimary,
        align: "left",
        lineHeight: 1.5,
      });

      elements.push({
        id: nextId(),
        type: "image",
        x: 676,
        y: 170,
        w: 520,
        h: 455,
        zIndex: 2,
        src: makeMediaPlaceholderDataUrl(
          bp.mediaCaption ?? bp.title,
          theme
        ),
        alt: bp.mediaCaption ?? bp.title,
        fit: "cover",
      });
      break;
    }

    case "two-columns":
    default: {
      elements.push(makeTitleElement(bp.title, theme));

      let cols = bp.columns ?? [];
      if (cols.length < 2) {
        const bullets = bp.bullets ?? [];
        if (bullets.length >= 2) {
          const half = Math.ceil(bullets.length / 2);
          cols = [
            {
              heading: "Часть 1",
              body: bullets
                .slice(0, half)
                .map((b) => `• ${b}`)
                .join("\n\n"),
            },
            {
              heading: "Часть 2",
              body: bullets
                .slice(half)
                .map((b) => `• ${b}`)
                .join("\n\n"),
            },
          ];
        } else {
          cols = [
            {
              heading: "Контекст",
              body: bp.subtitle ?? bullets[0] ?? bp.title,
            },
            {
              heading: "Ключевой фокус",
              body: "Редактируйте или дополните блок в визуальном редакторе.",
            },
          ];
        }
      }

      cols.slice(0, 2).forEach((col, idx) => {
        const cx = idx === 0 ? 84 : 660;
        elements.push({
          id: nextId(),
          type: "shape",
          shapeType: "roundRect",
          x: cx,
          y: 170,
          w: 536,
          h: 455,
          zIndex: 1,
          fill: theme.surface,
          stroke: theme.border,
          strokeWidth: theme.borderWidth,
        });
        elements.push({
          id: nextId(),
          type: "text",
          role: "body",
          x: cx + 30,
          y: 202,
          w: 476,
          h: 395,
          zIndex: 2,
          content: `${col.heading}\n\n${col.body}`,
          fontSize: 20,
          fontFamily: theme.typography.bodyFont,
          fontWeight: 500,
          color: theme.textPrimary,
          align: "left",
          lineHeight: 1.5,
        });
      });
      break;
    }
  }

  return {
    id: nextId(),
    order,
    layoutId: bp.layoutId,
    backgroundColor: theme.background,
    notes: bp.notes,
    elements,
  };
}

export function extractBlueprintFromSlide(slide: Slide): SlideBlueprint {
  const texts = slide.elements.filter(
    (el): el is TextElement => el.type === "text"
  );
  const titleEl =
    texts.find((t) => t.role === "title") ??
    texts.find((t) => t.role === "quote") ??
    texts[0];
  const subtitleEl = texts.find((t) => t.role === "subtitle");
  const eyebrowEl = texts.find((t) => t.role === "caption");
  const bodyTexts = texts.filter(
    (t) =>
      t !== titleEl &&
      t !== subtitleEl &&
      t !== eyebrowEl &&
      t.role !== "kpi-value"
  );

  const kpiValues = texts.filter((t) => t.role === "kpi-value");
  const kpiLabels = texts.filter((t) => t.role === "kpi-label");
  const tableEl = slide.elements.find((e) => e.type === "table");
  const chartEl = slide.elements.find((e) => e.type === "chart");
  const diagramEl = slide.elements.find((e) => e.type === "diagram");

  const columns =
    bodyTexts.length >= 2
      ? bodyTexts.slice(0, 3).map((b, i) => {
          const lines = b.content.split(/\n\n+/);
          if (lines.length >= 2) {
            return {
              heading: lines[0],
              body: lines.slice(1).join("\n\n"),
            };
          }
          return {
            heading: `Блок 0${i + 1}`,
            body: b.content,
          };
        })
      : undefined;

  const bullets = bodyTexts
    .flatMap((b) => b.content.split(/\n+/))
    .map((line) => line.replace(/^•\s*/, "").trim())
    .filter((line) => line.length > 0);

  const metrics =
    kpiValues.length > 0
      ? kpiValues.map((v, idx) => ({
          value: v.content,
          label: kpiLabels[idx]?.content ?? "Показатель",
        }))
      : undefined;

  return {
    layoutId:
      slide.layoutId === "freeform" ? "two-columns" : slide.layoutId,
    eyebrow: eyebrowEl?.content,
    title: titleEl?.content ?? "Слайд",
    subtitle: subtitleEl?.content,
    bullets: bullets.length > 0 ? bullets : undefined,
    columns,
    metrics,
    quote:
      titleEl?.role === "quote"
        ? { text: titleEl.content, author: subtitleEl?.content }
        : undefined,
    table: tableEl
      ? { headers: tableEl.headers, rows: tableEl.rows }
      : undefined,
    chart: chartEl
      ? {
          chartType: chartEl.chartType,
          title: chartEl.title,
          labels: chartEl.labels,
          series: chartEl.series.map((s) => ({
            name: s.name,
            values: s.values,
          })),
        }
      : undefined,
    diagram: diagramEl
      ? {
          variant: diagramEl.variant,
          nodes: diagramEl.nodes.map((n) => ({
            title: n.title,
            description: n.description,
          })),
        }
      : undefined,
    notes: slide.notes,
  };
}

export function convertSlideLayout(
  slide: Slide,
  targetLayoutId: SlideLayoutId,
  theme: ThemeDesignTokens
): Slide {
  if (targetLayoutId === "freeform") {
    return { ...slide, layoutId: "freeform" };
  }
  const bp = extractBlueprintFromSlide(slide);
  const nextBp: SlideBlueprint = {
    ...bp,
    layoutId: targetLayoutId,
  };
  const rebuilt = buildSlideFromBlueprint(nextBp, theme, slide.order);
  return {
    ...rebuilt,
    id: slide.id,
  };
}
