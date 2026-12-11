import type {
  Slide,
  SlideElement,
  TextElement,
  TextRole,
  ThemeDesignTokens,
} from "@/lib/types";
import { convertSlideLayout } from "@/lib/layouts/templates";

export interface OverflowAdjustment {
  slideIndex: number;
  elementId?: string;
  action: "font-scale" | "layout-switch" | "slide-split";
  detail: string;
}

export interface OverflowResult {
  slides: Slide[];
  adjustments: OverflowAdjustment[];
}

const MIN_FONT_SIZE_BY_ROLE: Record<TextRole, number> = {
  title: 24,
  subtitle: 16,
  body: 14,
  quote: 22,
  "kpi-value": 34,
  "kpi-label": 14,
  caption: 12,
};

function getCharWidthFactor(el: TextElement): number {
  const family = el.fontFamily ?? "Inter";
  if (family === "JetBrains Mono") return 0.62;
  if (family === "Playfair Display") return 0.57;
  return 0.55;
}

export function estimateTextMetrics(el: TextElement): {
  requiredHeight: number;
  maxWordWidth: number;
  lineCount: number;
} {
  const factor = getCharWidthFactor(el);
  const avgCharW = Math.max(4, el.fontSize * factor);
  const usableWidth = Math.max(40, el.w - 8);
  const charsPerLine = Math.max(8, Math.floor(usableWidth / avgCharW));

  const paragraphs = el.content.split(/\r?\n/);
  let totalLines = 0;
  let longestWord = 0;

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      totalLines += 0.6;
      continue;
    }

    const words = trimmed.split(/\s+/);
    let currentLineLen = 0;
    let linesInPara = 1;

    for (const word of words) {
      if (word.length > longestWord) {
        longestWord = word.length;
      }
      if (currentLineLen === 0) {
        if (word.length > charsPerLine) {
          const wrapped = Math.ceil(word.length / charsPerLine);
          linesInPara += wrapped - 1;
          currentLineLen = word.length % charsPerLine || charsPerLine;
        } else {
          currentLineLen = word.length;
        }
      } else if (currentLineLen + 1 + word.length <= charsPerLine) {
        currentLineLen += 1 + word.length;
      } else {
        linesInPara += 1;
        if (word.length > charsPerLine) {
          const wrapped = Math.ceil(word.length / charsPerLine);
          linesInPara += wrapped - 1;
          currentLineLen = word.length % charsPerLine || charsPerLine;
        } else {
          currentLineLen = word.length;
        }
      }
    }

    totalLines += linesInPara;
  }

  const lineHeightPx = el.fontSize * (el.lineHeight || 1.4);
  return {
    requiredHeight: Math.ceil(totalLines * lineHeightPx + 6),
    maxWordWidth: longestWord * avgCharW,
    lineCount: Math.ceil(totalLines),
  };
}

function isTextOverflowing(el: TextElement): boolean {
  const metrics = estimateTextMetrics(el);
  return (
    metrics.requiredHeight > el.h || metrics.maxWordWidth > el.w - 8
  );
}

function scaleFontToFit(el: TextElement): {
  element: TextElement;
  scaled: boolean;
  stillOverflows: boolean;
} {
  const minSize = MIN_FONT_SIZE_BY_ROLE[el.role] ?? 14;
  let current = { ...el };
  let scaled = false;

  while (isTextOverflowing(current) && current.fontSize > minSize) {
    current = {
      ...current,
      fontSize: Math.max(minSize, current.fontSize - 2),
    };
    scaled = true;
  }

  return {
    element: current,
    scaled,
    stillOverflows: isTextOverflowing(current),
  };
}

function splitTextAtNaturalBoundary(
  el: TextElement
): { head: string; tail: string } | null {
  const blocks = el.content.split(/\n{2,}/);
  if (blocks.length >= 2) {
    for (let cut = blocks.length - 1; cut >= 1; cut--) {
      const headCandidate = blocks.slice(0, cut).join("\n\n").trim();
      const testEl: TextElement = { ...el, content: headCandidate };
      if (!isTextOverflowing(testEl)) {
        return {
          head: headCandidate,
          tail: blocks.slice(cut).join("\n\n").trim(),
        };
      }
    }
  }

  const lines = el.content.split(/\r?\n/);
  if (lines.length >= 2) {
    for (let cut = lines.length - 1; cut >= 1; cut--) {
      const headCandidate = lines.slice(0, cut).join("\n").trim();
      const testEl: TextElement = { ...el, content: headCandidate };
      if (!isTextOverflowing(testEl)) {
        return {
          head: headCandidate,
          tail: lines.slice(cut).join("\n").trim(),
        };
      }
    }
  }

  const sentences = el.content.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g);
  if (sentences && sentences.length >= 2) {
    for (let cut = sentences.length - 1; cut >= 1; cut--) {
      const headCandidate = sentences.slice(0, cut).join("").trim();
      const testEl: TextElement = { ...el, content: headCandidate };
      if (!isTextOverflowing(testEl)) {
        return {
          head: headCandidate,
          tail: sentences.slice(cut).join("").trim(),
        };
      }
    }
  }

  const words = el.content.trim().split(/\s+/);
  if (words.length >= 6) {
    const mid = Math.floor(words.length * 0.55);
    const headCandidate = words.slice(0, mid).join(" ").trim();
    const tailCandidate = words.slice(mid).join(" ").trim();
    if (headCandidate && tailCandidate) {
      return { head: headCandidate, tail: tailCandidate };
    }
  }

  return null;
}

function makeContinuationSlide(
  baseSlide: Slide,
  overflowText: string,
  theme: ThemeDesignTokens,
  nextOrder: number
): Slide {
  const titleEl = baseSlide.elements.find(
    (e): e is TextElement => e.type === "text" && e.role === "title"
  );
  const rawTitle = titleEl?.content ?? "Материал";
  const cleanTitle = rawTitle.replace(/\s*\(продолжение\)$/i, "");
  const contTitle = `${cleanTitle} (продолжение)`;

  const makeId = () =>
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `cont-${Math.random().toString(36).slice(2, 10)}`;

  return {
    id: makeId(),
    order: nextOrder,
    layoutId: "two-columns",
    backgroundColor: baseSlide.backgroundColor ?? theme.background,
    elements: [
      {
        id: makeId(),
        type: "text",
        role: "title",
        x: 84,
        y: 64,
        w: 1112,
        h: 74,
        zIndex: 2,
        content: contTitle,
        fontSize: 34,
        fontFamily: theme.typography.headingFont,
        fontWeight: theme.typography.headingWeight,
        color: theme.textPrimary,
        align: "left",
        lineHeight: 1.18,
      },
      {
        id: makeId(),
        type: "shape",
        shapeType: "roundRect",
        x: 84,
        y: 168,
        w: 1112,
        h: 465,
        zIndex: 1,
        fill: theme.surface,
        stroke: theme.border,
        strokeWidth: theme.borderWidth,
      },
      {
        id: makeId(),
        type: "text",
        role: "body",
        x: 116,
        y: 198,
        w: 1048,
        h: 405,
        zIndex: 2,
        content: overflowText,
        fontSize: 20,
        fontFamily: theme.typography.bodyFont,
        fontWeight: 500,
        color: theme.textPrimary,
        align: "left",
        lineHeight: 1.5,
      },
    ],
  };
}

const COMPACT_LAYOUTS = new Set([
  "three-columns",
  "big-numbers",
  "comparison-split",
  "media-split",
  "chart-insights",
]);

function applyFontScalingPass(
  slide: Slide,
  slideIndex: number,
  adjustments: OverflowAdjustment[]
): { slide: Slide; remainingOverflowIds: string[] } {
  const remainingOverflowIds: string[] = [];
  const nextElements: SlideElement[] = slide.elements.map((el) => {
    if (el.type !== "text") return el;
    const res = scaleFontToFit(el);
    if (res.scaled) {
      adjustments.push({
        slideIndex,
        elementId: el.id,
        action: "font-scale",
        detail: `Размер шрифта адаптирован с ${el.fontSize}px до ${res.element.fontSize}px`,
      });
    }
    if (res.stillOverflows) {
      remainingOverflowIds.push(el.id);
    }
    return res.element;
  });

  return {
    slide: { ...slide, elements: nextElements },
    remainingOverflowIds,
  };
}

export function enforceSlideOverflow(
  slide: Slide,
  theme: ThemeDesignTokens,
  slideIndex: number,
  allowSplit = true
): { slides: Slide[]; adjustments: OverflowAdjustment[] } {
  const adjustments: OverflowAdjustment[] = [];

  // Ступень 1: уменьшение размера шрифта до минимально читаемого порога
  let pass = applyFontScalingPass(slide, slideIndex, adjustments);
  let currentSlide = pass.slide;

  // Ступень 2: переключение на более вместительную композицию, если блок в узкой сетке переполнен
  if (
    pass.remainingOverflowIds.length > 0 &&
    COMPACT_LAYOUTS.has(currentSlide.layoutId)
  ) {
    const converted = convertSlideLayout(currentSlide, "two-columns", theme);
    adjustments.push({
      slideIndex,
      action: "layout-switch",
      detail: `Макет изменён с ${currentSlide.layoutId} на two-columns для предотвращения обрезания текста`,
    });
    pass = applyFontScalingPass(converted, slideIndex, adjustments);
    currentSlide = pass.slide;
  }

  // Ступень 3: перенос избыточного текста на слайд-продолжение без разрыва слов
  const extraSlides: Slide[] = [];
  if (allowSplit && pass.remainingOverflowIds.length > 0) {
    const overflowChunks: string[] = [];
    const updatedElements = currentSlide.elements.map((el) => {
      if (
        el.type !== "text" ||
        el.role === "title" ||
        !pass.remainingOverflowIds.includes(el.id)
      ) {
        return el;
      }
      const split = splitTextAtNaturalBoundary(el);
      if (!split) return el;

      overflowChunks.push(split.tail);
      adjustments.push({
        slideIndex,
        elementId: el.id,
        action: "slide-split",
        detail: "Избыточный материал перенесён на следующий слайд без разрыва слов",
      });
      return {
        ...el,
        content: split.head,
      };
    });

    currentSlide = {
      ...currentSlide,
      elements: updatedElements,
    };

    if (overflowChunks.length > 0) {
      const contSlide = makeContinuationSlide(
        currentSlide,
        overflowChunks.join("\n\n"),
        theme,
        slideIndex + 1
      );
      const contChecked = enforceSlideOverflow(
        contSlide,
        theme,
        slideIndex + 1,
        false
      );
      extraSlides.push(...contChecked.slides);
      adjustments.push(...contChecked.adjustments);
    }
  }

  return {
    slides: [currentSlide, ...extraSlides],
    adjustments,
  };
}

export function enforceDeckOverflow(
  slides: Slide[],
  theme: ThemeDesignTokens,
  maxSlides = 20
): OverflowResult {
  const resultSlides: Slide[] = [];
  const allAdjustments: OverflowAdjustment[] = [];

  for (let i = 0; i < slides.length; i++) {
    const canSplit = resultSlides.length + (slides.length - i) < maxSlides;
    const checked = enforceSlideOverflow(slides[i], theme, i, canSplit);
    for (const s of checked.slides) {
      if (resultSlides.length < maxSlides) {
        resultSlides.push(s);
      }
    }
    allAdjustments.push(...checked.adjustments);
  }

  const normalized = resultSlides.map((s, idx) => ({
    ...s,
    order: idx,
  }));

  return {
    slides: normalized,
    adjustments: allAdjustments,
  };
}
