import type {
  ChartElement,
  DiagramElement,
  ImageElement,
  ShapeElement,
  Slide,
  TableElement,
  TextElement,
  ThemeDesignTokens,
} from "@/lib/types";

function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `el-${Math.random().toString(36).slice(2, 10)}`;
}

export function makePlaceholderSvgUrl(theme: ThemeDesignTokens): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="560" height="360" viewBox="0 0 560 360">
  <rect width="560" height="360" fill="${theme.surfaceAlt}"/>
  <rect x="24" y="24" width="512" height="312" rx="${theme.borderRadius}" fill="${theme.surface}" stroke="${theme.border}" stroke-width="2"/>
  <circle cx="145" cy="145" r="46" fill="${theme.accentMuted}"/>
  <circle cx="145" cy="145" r="18" fill="${theme.accent}"/>
  <rect x="224" y="116" width="240" height="14" rx="4" fill="${theme.border}"/>
  <rect x="224" y="146" width="180" height="12" rx="4" fill="${theme.border}"/>
  <text x="280" y="274" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="600" fill="${theme.textSecondary}">Загрузите изображение или вставьте URL</text>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function createDefaultTextElement(
  theme: ThemeDesignTokens,
  zIndex: number
): TextElement {
  return {
    id: newId(),
    type: "text",
    role: "body",
    x: 120,
    y: 180,
    w: 520,
    h: 120,
    zIndex,
    content: "Новый текстовый блок — дважды кликните для редактирования",
    fontSize: 22,
    fontFamily: theme.typography.bodyFont,
    fontWeight: 500,
    fontStyle: "normal",
    textDecoration: "none",
    color: theme.textPrimary,
    align: "left",
    lineHeight: 1.45,
  };
}

export function createDefaultImageElement(
  theme: ThemeDesignTokens,
  zIndex: number,
  src?: string
): ImageElement {
  return {
    id: newId(),
    type: "image",
    x: 680,
    y: 170,
    w: 480,
    h: 320,
    zIndex,
    src: src ?? makePlaceholderSvgUrl(theme),
    alt: "Изображение",
    fit: "cover",
    borderRadius: theme.borderRadius,
  };
}

export function createDefaultTableElement(
  theme: ThemeDesignTokens,
  zIndex: number
): TableElement {
  return {
    id: newId(),
    type: "table",
    x: 110,
    y: 190,
    w: 760,
    h: 300,
    zIndex,
    headers: ["Показатель", "Факт", "План"],
    rows: [
      ["Выручка, млн ₽", "48.2", "55.0"],
      ["Активные команды", "1 240", "1 500"],
      ["Удержание (NRR)", "118%", "125%"],
    ],
    fontSize: 17,
    headerBg: theme.accent,
    headerColor: "#FFFFFF",
    cellBg: theme.surface,
    cellColor: theme.textPrimary,
    borderColor: theme.border,
  };
}

export function createDefaultChartElement(
  theme: ThemeDesignTokens,
  zIndex: number
): ChartElement {
  return {
    id: newId(),
    type: "chart",
    x: 120,
    y: 170,
    w: 660,
    h: 410,
    zIndex,
    chartType: "bar",
    title: "Динамика по кварталам",
    labels: ["Q1", "Q2", "Q3", "Q4"],
    series: [
      {
        name: "Текущий год",
        values: [28, 41, 53, 68],
        color: theme.chartPalette[0],
      },
      {
        name: "Прошлый год",
        values: [21, 29, 36, 44],
        color: theme.chartPalette[1],
      },
    ],
    showLegend: true,
    showValues: true,
  };
}

export function createDefaultDiagramElement(
  theme: ThemeDesignTokens,
  zIndex: number
): DiagramElement {
  return {
    id: newId(),
    type: "diagram",
    x: 90,
    y: 200,
    w: 1100,
    h: 320,
    zIndex,
    variant: "process",
    accentColor: theme.accent,
    nodes: [
      { id: newId(), title: "Анализ", description: "Сбор данных и целей" },
      { id: newId(), title: "Проектирование", description: "Прототип и макеты" },
      { id: newId(), title: "Запуск", description: "Релиз и замер метрик" },
    ],
  };
}

export function createDefaultShapeElement(
  theme: ThemeDesignTokens,
  zIndex: number
): ShapeElement {
  return {
    id: newId(),
    type: "shape",
    shapeType: "roundRect",
    x: 160,
    y: 200,
    w: 360,
    h: 220,
    zIndex,
    fill: theme.surface,
    stroke: theme.border,
    strokeWidth: Math.max(1, theme.borderWidth),
  };
}

export function createEmptySlide(
  theme: ThemeDesignTokens,
  order: number
): Slide {
  return {
    id: newId(),
    order,
    layoutId: "two-columns",
    backgroundColor: theme.background,
    elements: [
      {
        id: newId(),
        type: "text",
        role: "title",
        x: 84,
        y: 64,
        w: 1112,
        h: 74,
        zIndex: 2,
        content: `Новый слайд ${order + 1}`,
        fontSize: 36,
        fontFamily: theme.typography.headingFont,
        fontWeight: theme.typography.headingWeight,
        color: theme.textPrimary,
        align: "left",
        lineHeight: 1.18,
      },
      {
        id: newId(),
        type: "text",
        role: "body",
        x: 84,
        y: 175,
        w: 1112,
        h: 220,
        zIndex: 2,
        content:
          "Дважды кликните по тексту для редактирования или добавьте таблицу, график, схему или изображение с панели сверху.",
        fontSize: 21,
        fontFamily: theme.typography.bodyFont,
        fontWeight: 500,
        color: theme.textPrimary,
        align: "left",
        lineHeight: 1.5,
      },
    ],
  };
}
