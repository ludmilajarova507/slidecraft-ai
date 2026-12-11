import "server-only";
import PptxGenJS from "pptxgenjs";
import type {
  ChartElement,
  DiagramElement,
  FontFamilyId,
  Presentation,
  ShapeElement,
  TableElement,
  TextElement,
  ThemeDesignTokens,
} from "@/lib/types";

const IN_PER_PX = 1 / 128; // 1280px = 10in, 720px = 5.625in

function toIn(px: number): number {
  return Number((px * IN_PER_PX).toFixed(4));
}

function toPt(px: number): number {
  return Math.max(8, Math.round(px * 0.75));
}

function hex6(color: string | undefined, fallback = "141413"): string {
  const clean = (color ?? "").trim().replace(/^#/, "");
  if (/^[0-9A-Fa-f]{6}$/.test(clean)) return clean.toUpperCase();
  if (/^[0-9A-Fa-f]{3}$/.test(clean)) {
    return clean
      .split("")
      .map((c) => c + c)
      .join("")
      .toUpperCase();
  }
  return fallback.toUpperCase();
}

function mapFontFace(family?: FontFamilyId | string): string {
  if (family === "Playfair Display") return "Georgia";
  if (family === "JetBrains Mono") return "Courier New";
  return "Arial";
}

function addDecorToPptxSlide(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  theme: ThemeDesignTokens,
  slideIndex: number,
  totalSlides: number
) {
  const accent = hex6(theme.accent);
  const border = hex6(theme.border);

  if (theme.decorStyle === "editorial-lines") {
    slide.addShape(pptx.ShapeType.rect, {
      x: toIn(84),
      y: toIn(38),
      w: toIn(1112),
      h: 0.015,
      fill: { color: border },
      line: { type: "none" },
    });
    slide.addShape(pptx.ShapeType.rect, {
      x: toIn(84),
      y: toIn(34),
      w: toIn(64),
      h: toIn(4),
      fill: { color: accent },
      line: { type: "none" },
    });
  } else if (theme.decorStyle === "serif-ornament") {
    slide.addShape(pptx.ShapeType.rect, {
      x: toIn(28),
      y: toIn(28),
      w: toIn(1224),
      h: toIn(664),
      fill: { transparency: 100 },
      line: { color: border, width: 1 },
    });
  } else if (theme.decorStyle === "brutal-blocks") {
    slide.addShape(pptx.ShapeType.rect, {
      x: toIn(84),
      y: toIn(24),
      w: toIn(112),
      h: toIn(8),
      fill: { color: accent },
      line: { type: "none" },
    });
  } else if (theme.decorStyle === "organic-pill") {
    slide.addShape(pptx.ShapeType.ellipse, {
      x: toIn(1060),
      y: toIn(-60),
      w: toIn(260),
      h: toIn(260),
      fill: { color: hex6(theme.accentMuted), transparency: 45 },
      line: { type: "none" },
    });
  }

  const label = `${String(slideIndex + 1).padStart(2, "0")} / ${String(totalSlides).padStart(2, "0")}`;
  slide.addText(label, {
    x: toIn(1050),
    y: toIn(682),
    w: toIn(146),
    h: toIn(28),
    fontSize: 9,
    fontFace: mapFontFace(theme.typography.monoFont),
    color: hex6(theme.textSecondary),
    align: "right",
    margin: 0,
  });
}

function addShapeToPptx(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  el: ShapeElement,
  theme: ThemeDesignTokens
) {
  const shapeType =
    el.shapeType === "ellipse"
      ? pptx.ShapeType.ellipse
      : el.shapeType === "roundRect"
        ? pptx.ShapeType.roundRect
        : el.shapeType === "line"
          ? pptx.ShapeType.line
          : pptx.ShapeType.rect;

  const hasFill = el.fill && el.fill !== "transparent";
  const hasStroke =
    el.stroke && el.stroke !== "transparent" && el.strokeWidth > 0;

  slide.addShape(shapeType, {
    x: toIn(el.x),
    y: toIn(el.y),
    w: toIn(el.w),
    h: toIn(Math.max(el.shapeType === "line" ? 2 : 12, el.h)),
    fill: hasFill
      ? { color: hex6(el.fill, hex6(theme.surface)) }
      : { transparency: 100 },
    line: hasStroke
      ? {
          color: hex6(el.stroke, hex6(theme.border)),
          width: Math.max(0.75, el.strokeWidth * 0.75),
        }
      : { type: "none" },
    rectRadius: el.shapeType === "roundRect" ? 0.08 : undefined,
  });
}

function addTextToPptx(
  slide: PptxGenJS.Slide,
  el: TextElement,
  theme: ThemeDesignTokens
) {
  slide.addText(el.content, {
    x: toIn(el.x),
    y: toIn(el.y),
    w: toIn(el.w),
    h: toIn(el.h),
    fontSize: toPt(el.fontSize),
    fontFace: mapFontFace(el.fontFamily ?? theme.typography.bodyFont),
    bold: el.fontWeight >= 600,
    italic: el.fontStyle === "italic",
    underline: el.textDecoration === "underline" ? { style: "sng" } : undefined,
    color: hex6(el.color, hex6(theme.textPrimary)),
    fill:
      el.backgroundColor && el.backgroundColor !== "transparent"
        ? { color: hex6(el.backgroundColor) }
        : undefined,
    align: el.align,
    valign: "top",
    margin: 2,
    wrap: true,
  });
}

function addTableToPptx(
  slide: PptxGenJS.Slide,
  el: TableElement,
  theme: ThemeDesignTokens
) {
  const fontFace = mapFontFace(theme.typography.bodyFont);
  const headerRow: PptxGenJS.TableRow = el.headers.map((h) => ({
    text: h,
    options: {
      bold: true,
      fill: { color: hex6(el.headerBg, hex6(theme.accent)) },
      color: hex6(el.headerColor, "FFFFFF"),
      fontSize: toPt(el.fontSize),
      fontFace,
      valign: "middle",
    },
  }));

  const dataRows: PptxGenJS.TableRow[] = el.rows.map((row, rIdx) =>
    el.headers.map((_, cIdx) => ({
      text: row[cIdx] ?? "",
      options: {
        bold: cIdx === 0,
        fill: {
          color:
            rIdx % 2 === 1
              ? hex6(theme.surfaceAlt)
              : hex6(el.cellBg, hex6(theme.surface)),
        },
        color: hex6(el.cellColor, hex6(theme.textPrimary)),
        fontSize: toPt(Math.max(12, el.fontSize - 1)),
        fontFace,
        valign: "middle",
      },
    }))
  );

  const colW = Array.from({ length: Math.max(1, el.headers.length) }, () =>
    toIn(el.w / Math.max(1, el.headers.length))
  );

  slide.addTable([headerRow, ...dataRows], {
    x: toIn(el.x),
    y: toIn(el.y),
    w: toIn(el.w),
    colW,
    border: {
      type: "solid",
      pt: 1,
      color: hex6(el.borderColor, hex6(theme.border)),
    },
    margin: [4, 6, 4, 6],
  });
}

function addChartToPptx(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  el: ChartElement,
  theme: ThemeDesignTokens
) {
  const chartType =
    el.chartType === "line"
      ? pptx.ChartType.line
      : el.chartType === "pie"
        ? pptx.ChartType.pie
        : el.chartType === "donut"
          ? pptx.ChartType.doughnut
          : pptx.ChartType.bar;

  const seriesData = el.series.map((s) => ({
    name: s.name,
    labels: el.labels,
    values: el.labels.map((_, idx) => s.values[idx] ?? 0),
  }));

  const chartColors =
    el.chartType === "pie" || el.chartType === "donut"
      ? theme.chartPalette.map((c) => hex6(c))
      : el.series.map((s, idx) =>
          hex6(s.color ?? theme.chartPalette[idx % theme.chartPalette.length])
        );

  slide.addChart(chartType, seriesData, {
    x: toIn(el.x),
    y: toIn(el.y),
    w: toIn(el.w),
    h: toIn(el.h),
    barDir: "col",
    showTitle: Boolean(el.title),
    title: el.title || "",
    titleFontFace: "Arial",
    titleFontSize: 13,
    titleColor: hex6(theme.textPrimary),
    showLegend: el.showLegend,
    legendPos: "b",
    legendFontFace: "Arial",
    legendFontSize: 10,
    showValue: el.showValues,
    dataLabelFontFace: "Arial",
    dataLabelFontSize: 9,
    catAxisLabelFontFace: "Arial",
    catAxisLabelFontSize: 10,
    valAxisLabelFontFace: "Arial",
    valAxisLabelFontSize: 10,
    chartColors,
  });
}

function addDiagramToPptx(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  el: DiagramElement,
  theme: ThemeDesignTokens
) {
  const nodes = el.nodes;
  if (nodes.length === 0) return;

  const gapPx = 18;
  const cardWPx = (el.w - gapPx * (nodes.length - 1)) / nodes.length;
  const accent = hex6(el.accentColor || theme.accent);

  nodes.forEach((node, idx) => {
    const cx = el.x + idx * (cardWPx + gapPx);
    slide.addShape(pptx.ShapeType.roundRect, {
      x: toIn(cx),
      y: toIn(el.y),
      w: toIn(cardWPx),
      h: toIn(el.h),
      fill: { color: hex6(theme.surface) },
      line: {
        color: hex6(theme.border),
        width: Math.max(1, theme.borderWidth * 0.75),
      },
      rectRadius: 0.08,
    });

    slide.addShape(pptx.ShapeType.rect, {
      x: toIn(cx),
      y: toIn(el.y),
      w: toIn(cardWPx),
      h: toIn(6),
      fill: { color: accent },
      line: { type: "none" },
    });

    slide.addText(`0${idx + 1}. ${node.title}`, {
      x: toIn(cx + 16),
      y: toIn(el.y + 24),
      w: toIn(cardWPx - 32),
      h: toIn(72),
      fontSize: 14,
      bold: true,
      fontFace: mapFontFace(theme.typography.headingFont),
      color: hex6(theme.textPrimary),
      valign: "top",
      wrap: true,
    });

    if (node.description) {
      slide.addText(node.description, {
        x: toIn(cx + 16),
        y: toIn(el.y + 104),
        w: toIn(cardWPx - 32),
        h: toIn(Math.max(40, el.h - 124)),
        fontSize: 11,
        fontFace: mapFontFace(theme.typography.bodyFont),
        color: hex6(theme.textSecondary),
        valign: "top",
        wrap: true,
      });
    }
  });
}

export async function buildPresentationPptxBuffer(
  presentation: Presentation
): Promise<Buffer> {
  const pptx = new PptxGenJS();

  pptx.layout = "LAYOUT_16x9";
  pptx.title = presentation.title;
  pptx.author = "SlideCraft AI";

  const theme = presentation.themeSnapshot;
  const slides = presentation.slides.slice(0, 20);

  for (let idx = 0; idx < slides.length; idx++) {
    const s = slides[idx];
    const pptxSlide = pptx.addSlide();
    pptxSlide.background = {
      color: hex6(s.backgroundColor ?? theme.background),
    };
    if (s.notes) {
      pptxSlide.addNotes(s.notes);
    }

    addDecorToPptxSlide(pptx, pptxSlide, theme, idx, slides.length);

    const sorted = [...s.elements].sort((a, b) => a.zIndex - b.zIndex);
    for (const el of sorted) {
      if (el.type === "shape") {
        addShapeToPptx(pptx, pptxSlide, el, theme);
      } else if (el.type === "text") {
        addTextToPptx(pptxSlide, el, theme);
      } else if (el.type === "table") {
        addTableToPptx(pptxSlide, el, theme);
      } else if (el.type === "chart") {
        addChartToPptx(pptx, pptxSlide, el, theme);
      } else if (el.type === "diagram") {
        addDiagramToPptx(pptx, pptxSlide, el, theme);
      } else if (el.type === "image") {
        const isRasterDataUrl =
          /^data:image\/(png|jpeg|jpg|gif);base64,/i.test(el.src);
        if (isRasterDataUrl) {
          pptxSlide.addImage({
            data: el.src,
            x: toIn(el.x),
            y: toIn(el.y),
            w: toIn(el.w),
            h: toIn(el.h),
          });
        } else {
          pptxSlide.addShape(pptx.ShapeType.roundRect, {
            x: toIn(el.x),
            y: toIn(el.y),
            w: toIn(el.w),
            h: toIn(el.h),
            fill: { color: hex6(theme.surfaceAlt) },
            line: { color: hex6(theme.border), width: 1 },
          });
          pptxSlide.addText(el.alt || "Изображение", {
            x: toIn(el.x + 12),
            y: toIn(el.y + el.h / 2 - 20),
            w: toIn(Math.max(40, el.w - 24)),
            h: toIn(40),
            fontSize: 11,
            fontFace: "Arial",
            color: hex6(theme.textSecondary),
            align: "center",
          });
        }
      }
    }
  }

  const output = await pptx.write({ outputType: "nodebuffer" });
  return Buffer.from(output as Buffer);
}
