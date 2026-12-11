import type {
  Presentation,
  SlideElement,
  ThemeDesignTokens,
} from "@/lib/types";

export const BUILTIN_THEMES: ThemeDesignTokens[] = [
  {
    id: "swiss-editorial",
    name: "Swiss Editorial",
    tagline: "Журнальная сетка и строгая типографика",
    description:
      "Швейцарский редакционный стиль на базе Manrope и Inter: тёплая бумага, тонкие разделительные линейки и точечный киноварный акцент.",
    background: "#F8F7F4",
    surface: "#FFFFFF",
    surfaceAlt: "#EFECE6",
    textPrimary: "#141413",
    textSecondary: "#5A5852",
    accent: "#C84B31",
    accentSecondary: "#1D3557",
    accentMuted: "#F4E2DD",
    border: "#DDD8CE",
    borderWidth: 1,
    borderRadius: 2,
    shadowStyle: "none",
    decorStyle: "editorial-lines",
    chartPalette: ["#C84B31", "#1D3557", "#5A5852", "#D98A2B"],
    typography: {
      headingFont: "Manrope",
      bodyFont: "Inter",
      monoFont: "JetBrains Mono",
      headingWeight: 700,
      letterSpacing: "-0.025em",
    },
  },
  {
    id: "graphite-precision",
    name: "Graphite Precision",
    tagline: "Инженерный тёмный монохром",
    description:
      "Технологичная тёмная тема с координатной сеткой, моноширинными метками, чёткими рамками и холодным кобальтовым акцентом.",
    background: "#0E1116",
    surface: "#161B22",
    surfaceAlt: "#1F2630",
    textPrimary: "#F0F4F8",
    textSecondary: "#9AA5B4",
    accent: "#4F8BFF",
    accentSecondary: "#38BDF8",
    accentMuted: "#1B2A44",
    border: "#2B3442",
    borderWidth: 1,
    borderRadius: 8,
    shadowStyle: "none",
    decorStyle: "grid-tech",
    chartPalette: ["#4F8BFF", "#38BDF8", "#34D399", "#F59E0B"],
    typography: {
      headingFont: "Inter",
      bodyFont: "Inter",
      monoFont: "JetBrains Mono",
      headingWeight: 600,
      letterSpacing: "-0.02em",
    },
  },
  {
    id: "warm-atelier",
    name: "Warm Atelier",
    tagline: "Книжная антиква и тёплая палитра",
    description:
      "Выразительные заголовки Playfair Display, классическая рамка полей, кремовая бумага, терракотовый и оливковый акценты.",
    background: "#F5EFE6",
    surface: "#FFFDF9",
    surfaceAlt: "#EAE0D0",
    textPrimary: "#241D17",
    textSecondary: "#6B5B4D",
    accent: "#8C4A27",
    accentSecondary: "#4A5D4E",
    accentMuted: "#EFE0D4",
    border: "#D8CCB9",
    borderWidth: 1,
    borderRadius: 0,
    shadowStyle: "none",
    decorStyle: "serif-ornament",
    chartPalette: ["#8C4A27", "#4A5D4E", "#B5835A", "#241D17"],
    typography: {
      headingFont: "Playfair Display",
      bodyFont: "Manrope",
      monoFont: "JetBrains Mono",
      headingWeight: 700,
      letterSpacing: "-0.01em",
    },
  },
  {
    id: "neo-brutalist",
    name: "Neo-Brutalist Studio",
    tagline: "Контрастная графика и смелые блоки",
    description:
      "Энергичный студийный стиль с плотными 3-пиксельными контурами, смещёнными жёсткими тенями, жёлтым и алым акцентами.",
    background: "#FFFAEB",
    surface: "#FFFFFF",
    surfaceAlt: "#FFF0B3",
    textPrimary: "#111111",
    textSecondary: "#3F3F3F",
    accent: "#E63946",
    accentSecondary: "#1D4ED8",
    accentMuted: "#FFE1E4",
    border: "#111111",
    borderWidth: 3,
    borderRadius: 4,
    shadowStyle: "brutal",
    decorStyle: "brutal-blocks",
    chartPalette: ["#E63946", "#1D4ED8", "#F59E0B", "#111111"],
    typography: {
      headingFont: "Manrope",
      bodyFont: "Manrope",
      monoFont: "JetBrains Mono",
      headingWeight: 700,
      letterSpacing: "-0.03em",
    },
  },
  {
    id: "nordic-organic",
    name: "Nordic Organic",
    tagline: "Спокойный скандинавский баланс",
    description:
      "Воздушные отступы, мягкие скруглённые поверхности, деликатные тени и природная хвойно-минеральная палитра.",
    background: "#EEF2EE",
    surface: "#F9FBF9",
    surfaceAlt: "#DFEAE1",
    textPrimary: "#1B2A22",
    textSecondary: "#52665B",
    accent: "#2D6A4F",
    accentSecondary: "#40916C",
    accentMuted: "#D8EDE1",
    border: "#C9D8CD",
    borderWidth: 1,
    borderRadius: 20,
    shadowStyle: "soft",
    decorStyle: "organic-pill",
    chartPalette: ["#2D6A4F", "#52B788", "#D4A373", "#264653"],
    typography: {
      headingFont: "Manrope",
      bodyFont: "Inter",
      monoFont: "JetBrains Mono",
      headingWeight: 600,
      letterSpacing: "-0.015em",
    },
  },
];

export function getThemeById(
  id: string,
  customStyles: ThemeDesignTokens[] = []
): ThemeDesignTokens {
  const foundCustom = customStyles.find((s) => s.id === id);
  if (foundCustom) return foundCustom;
  const foundBuiltin = BUILTIN_THEMES.find((t) => t.id === id);
  return foundBuiltin ?? BUILTIN_THEMES[0];
}

function adaptElementToTheme(
  el: SlideElement,
  theme: ThemeDesignTokens
): SlideElement {
  if (el.type === "text") {
    const isHeading =
      el.role === "title" || el.role === "quote" || el.role === "kpi-value";
    const nextColor =
      el.role === "kpi-value"
        ? theme.accent
        : el.role === "subtitle" || el.role === "caption" || el.role === "kpi-label"
          ? theme.textSecondary
          : theme.textPrimary;

    return {
      ...el,
      fontFamily: isHeading
        ? theme.typography.headingFont
        : theme.typography.bodyFont,
      color: nextColor,
      backgroundColor: el.backgroundColor ? theme.surface : undefined,
    };
  }

  if (el.type === "table") {
    return {
      ...el,
      headerBg: theme.accent,
      headerColor: "#FFFFFF",
      cellBg: theme.surface,
      cellColor: theme.textPrimary,
      borderColor: theme.border,
    };
  }

  if (el.type === "chart") {
    return {
      ...el,
      series: el.series.map((s, idx) => ({
        ...s,
        color: theme.chartPalette[idx % theme.chartPalette.length],
      })),
    };
  }

  if (el.type === "diagram") {
    return {
      ...el,
      accentColor: theme.accent,
    };
  }

  if (el.type === "shape") {
    return {
      ...el,
      fill: el.shapeType === "line" ? "transparent" : theme.surface,
      stroke: theme.border,
      strokeWidth: theme.borderWidth,
    };
  }

  return el;
}

export function applyThemeToPresentation(
  presentation: Presentation,
  theme: ThemeDesignTokens
): Presentation {
  return {
    ...presentation,
    themeId: theme.id,
    themeSnapshot: theme,
    updatedAt: Date.now(),
    slides: presentation.slides.map((slide) => ({
      ...slide,
      backgroundColor: theme.background,
      elements: slide.elements.map((el) => adaptElementToTheme(el, theme)),
    })),
  };
}
