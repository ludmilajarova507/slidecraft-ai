import { PDFDocument, rgb, type PDFFont, type PDFPage, type RGB } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import type {
  ChartElement,
  DiagramElement,
  ImageElement,
  Presentation,
  ShapeElement,
  Slide,
  TableElement,
  TextElement,
  ThemeDesignTokens,
} from "@/lib/types";

const LOGICAL_W = 1280;
const LOGICAL_H = 720;
const SCALE = 0.75; // 960 x 540 pt (16:9)
const PAGE_W = LOGICAL_W * SCALE;
const PAGE_H = LOGICAL_H * SCALE;

interface FontBundle {
  sansRegular: PDFFont;
  sansBold: PDFFont;
  serifRegular: PDFFont;
  serifBold: PDFFont;
  monoRegular: PDFFont;
  monoBold: PDFFont;
}

const fontBytesCache = new Map<string, Uint8Array>();

async function loadFontBytes(path: string): Promise<Uint8Array> {
  const cached = fontBytesCache.get(path);
  if (cached) return cached;

  const res = await fetch(path);
  if (!res.ok) {
    throw new Error(`Не удалось загрузить шрифт ${path} (HTTP ${res.status})`);
  }
  const buf = new Uint8Array(await res.arrayBuffer());
  fontBytesCache.set(path, buf);
  return buf;
}

function hexToRgbColor(hex: string | undefined, fallback = "#141413"): RGB {
  const clean = (hex ?? "").trim().replace(/^#/, "");
  const normalized =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.length === 6
        ? clean
        : fallback.replace(/^#/, "");

  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return rgb(0.08, 0.08, 0.08);
  }
  return rgb(r / 255, g / 255, b / 255);
}

function toPt(px: number): number {
  return px * SCALE;
}

function toPdfY(topPx: number, heightPx = 0): number {
  return PAGE_H - (topPx + heightPx) * SCALE;
}

function pickFont(
  fonts: FontBundle,
  family: string | undefined,
  weight: number
): PDFFont {
  const isBold = weight >= 600;
  if (family === "Playfair Display") {
    return isBold ? fonts.serifBold : fonts.serifRegular;
  }
  if (family === "JetBrains Mono") {
    return isBold ? fonts.monoBold : fonts.monoRegular;
  }
  return isBold ? fonts.sansBold : fonts.sansRegular;
}

function sanitizeForFont(text: string, font: PDFFont): string {
  const replaced = text.replace(/₽/g, "руб.").replace(/\u00A0/g, " ");
  let out = "";
  for (const ch of replaced) {
    if (ch === "\n" || ch === "\r" || ch === "\t") {
      out += ch === "\t" ? "  " : ch;
      continue;
    }
    try {
      font.encodeText(ch);
      out += ch;
    } catch {
      out += " ";
    }
  }
  return out;
}

function wrapTextLines(
  text: string,
  font: PDFFont,
  fontSizePt: number,
  maxWidthPt: number
): string[] {
  const safe = sanitizeForFont(text, font);
  const paragraphs = safe.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push("");
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      const w = font.widthOfTextAtSize(candidate, fontSizePt);
      if (w <= maxWidthPt || !current) {
        current = candidate;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) {
      lines.push(current);
    }
  }
  return lines;
}

function drawSlideDecorPdf(
  page: PDFPage,
  theme: ThemeDesignTokens,
  slideIndex: number,
  totalSlides: number,
  fonts: FontBundle
) {
  const borderColor = hexToRgbColor(theme.border);
  const accentColor = hexToRgbColor(theme.accent);
  const accentMuted = hexToRgbColor(theme.accentMuted);
  const surfaceAlt = hexToRgbColor(theme.surfaceAlt);

  if (theme.decorStyle === "editorial-lines") {
    page.drawLine({
      start: { x: toPt(84), y: toPdfY(38) },
      end: { x: toPt(1196), y: toPdfY(38) },
      thickness: 0.8,
      color: borderColor,
    });
    page.drawRectangle({
      x: toPt(84),
      y: toPdfY(34, 3),
      width: toPt(64),
      height: toPt(3),
      color: accentColor,
    });
    page.drawLine({
      start: { x: toPt(84), y: toPdfY(682) },
      end: { x: toPt(1196), y: toPdfY(682) },
      thickness: 0.8,
      color: borderColor,
    });
  } else if (theme.decorStyle === "grid-tech") {
    for (let gx = 64; gx < LOGICAL_W; gx += 64) {
      page.drawLine({
        start: { x: toPt(gx), y: 0 },
        end: { x: toPt(gx), y: PAGE_H },
        thickness: 0.4,
        color: borderColor,
        opacity: 0.35,
      });
    }
    for (let gy = 64; gy < LOGICAL_H; gy += 64) {
      page.drawLine({
        start: { x: 0, y: toPdfY(gy) },
        end: { x: PAGE_W, y: toPdfY(gy) },
        thickness: 0.4,
        color: borderColor,
        opacity: 0.35,
      });
    }
    page.drawRectangle({
      x: toPt(84),
      y: toPdfY(34, 3),
      width: toPt(24),
      height: toPt(3),
      color: accentColor,
    });
  } else if (theme.decorStyle === "serif-ornament") {
    page.drawRectangle({
      x: toPt(28),
      y: toPdfY(28, LOGICAL_H - 56),
      width: toPt(LOGICAL_W - 56),
      height: toPt(LOGICAL_H - 56),
      borderColor,
      borderWidth: 0.8,
    });
    page.drawRectangle({
      x: toPt(84),
      y: toPdfY(28, 3),
      width: toPt(80),
      height: toPt(3),
      color: accentColor,
    });
  } else if (theme.decorStyle === "brutal-blocks") {
    page.drawRectangle({
      x: toPt(84),
      y: toPdfY(24, 8),
      width: toPt(112),
      height: toPt(8),
      color: accentColor,
    });
    page.drawRectangle({
      x: toPt(204),
      y: toPdfY(24, 8),
      width: toPt(32),
      height: toPt(8),
      color: hexToRgbColor("#FFD166"),
    });
    page.drawRectangle({
      x: toPt(84),
      y: toPdfY(690, 3),
      width: toPt(1112),
      height: toPt(3),
      color: borderColor,
    });
  } else if (theme.decorStyle === "organic-pill") {
    page.drawEllipse({
      x: toPt(1210),
      y: toPdfY(80),
      xScale: toPt(150),
      yScale: toPt(150),
      color: accentMuted,
      opacity: 0.55,
    });
    page.drawEllipse({
      x: toPt(70),
      y: toPdfY(680),
      xScale: toPt(110),
      yScale: toPt(110),
      color: surfaceAlt,
      opacity: 0.7,
    });
  }

  const label = `${String(slideIndex + 1).padStart(2, "0")} / ${String(totalSlides).padStart(2, "0")}`;
  const numFont = fonts.monoRegular;
  const numSize = 9;
  const textW = numFont.widthOfTextAtSize(label, numSize);
  page.drawText(label, {
    x: toPt(1196) - textW,
    y: toPdfY(696),
    size: numSize,
    font: numFont,
    color: hexToRgbColor(theme.textSecondary),
  });
}

function drawShapePdf(
  page: PDFPage,
  el: ShapeElement,
  theme: ThemeDesignTokens
) {
  const x = toPt(el.x);
  const y = toPdfY(el.y, el.h);
  const w = toPt(el.w);
  const h = toPt(el.h);
  const hasFill = el.fill && el.fill !== "transparent";
  const hasStroke = el.stroke && el.stroke !== "transparent" && el.strokeWidth > 0;

  if (el.shapeType === "line") {
    page.drawLine({
      start: { x, y: toPdfY(el.y) },
      end: { x: x + w, y: toPdfY(el.y) },
      thickness: Math.max(0.8, toPt(el.strokeWidth)),
      color: hexToRgbColor(el.stroke, theme.border),
    });
    return;
  }

  if (el.shapeType === "ellipse") {
    page.drawEllipse({
      x: x + w / 2,
      y: y + h / 2,
      xScale: w / 2,
      yScale: h / 2,
      color: hasFill ? hexToRgbColor(el.fill) : undefined,
      borderColor: hasStroke ? hexToRgbColor(el.stroke) : undefined,
      borderWidth: hasStroke ? toPt(el.strokeWidth) : 0,
    });
    return;
  }

  if (theme.shadowStyle === "brutal" && hasFill) {
    page.drawRectangle({
      x: x + toPt(5),
      y: y - toPt(5),
      width: w,
      height: h,
      color: hexToRgbColor(theme.border),
    });
  }

  page.drawRectangle({
    x,
    y,
    width: w,
    height: h,
    color: hasFill ? hexToRgbColor(el.fill) : undefined,
    borderColor: hasStroke ? hexToRgbColor(el.stroke) : undefined,
    borderWidth: hasStroke ? toPt(el.strokeWidth) : 0,
  });
}

function drawTextPdf(
  page: PDFPage,
  el: TextElement,
  theme: ThemeDesignTokens,
  fonts: FontBundle
) {
  const x = toPt(el.x);
  const w = toPt(el.w);
  const h = toPt(el.h);
  const yBottom = toPdfY(el.y, el.h);

  if (el.backgroundColor && el.backgroundColor !== "transparent") {
    page.drawRectangle({
      x,
      y: yBottom,
      width: w,
      height: h,
      color: hexToRgbColor(el.backgroundColor),
    });
  }

  const font = pickFont(
    fonts,
    el.fontFamily ?? theme.typography.bodyFont,
    el.fontWeight
  );
  const fontSizePt = Math.max(8, toPt(el.fontSize));
  const lineStepPt = fontSizePt * (el.lineHeight || 1.35);
  const lines = wrapTextLines(el.content, font, fontSizePt, Math.max(20, w - 4));
  const color = hexToRgbColor(el.color, theme.textPrimary);

  let cursorY = toPdfY(el.y) - fontSizePt * 0.92;
  for (const line of lines) {
    if (cursorY < yBottom - 4) break;
    if (line.length > 0) {
      const lineW = font.widthOfTextAtSize(line, fontSizePt);
      const drawX =
        el.align === "center"
          ? x + Math.max(0, (w - lineW) / 2)
          : el.align === "right"
            ? x + Math.max(0, w - lineW)
            : x;

      page.drawText(line, {
        x: drawX,
        y: cursorY,
        size: fontSizePt,
        font,
        color,
      });

      if (el.textDecoration === "underline") {
        page.drawLine({
          start: { x: drawX, y: cursorY - 1.5 },
          end: { x: drawX + lineW, y: cursorY - 1.5 },
          thickness: 0.7,
          color,
        });
      }
    }
    cursorY -= lineStepPt;
  }
}

function drawTablePdf(
  page: PDFPage,
  el: TableElement,
  theme: ThemeDesignTokens,
  fonts: FontBundle
) {
  const x = toPt(el.x);
  const y = toPdfY(el.y, el.h);
  const w = toPt(el.w);
  const h = toPt(el.h);

  const totalRows = 1 + el.rows.length;
  const colCount = Math.max(1, el.headers.length);
  const rowH = h / Math.max(1, totalRows);
  const colW = w / colCount;
  const borderColor = hexToRgbColor(el.borderColor || theme.border);

  page.drawRectangle({
    x,
    y,
    width: w,
    height: h,
    color: hexToRgbColor(el.cellBg || theme.surface),
    borderColor,
    borderWidth: Math.max(0.7, toPt(theme.borderWidth)),
  });

  // Заголовок таблицы
  const headerTopY = toPdfY(el.y, 0) - rowH;
  page.drawRectangle({
    x,
    y: headerTopY,
    width: w,
    height: rowH,
    color: hexToRgbColor(el.headerBg || theme.accent),
  });

  const headSize = Math.max(8, toPt(el.fontSize));
  const cellSize = Math.max(7.5, toPt(Math.max(12, el.fontSize - 1)));

  for (let c = 0; c < colCount; c++) {
    const cellX = x + c * colW;
    const text = sanitizeForFont(el.headers[c] ?? "", fonts.sansBold);
    const lines = wrapTextLines(text, fonts.sansBold, headSize, colW - 12);
    const lineText = lines[0] ?? "";
    page.drawText(lineText, {
      x: cellX + 6,
      y: headerTopY + rowH / 2 - headSize * 0.35,
      size: headSize,
      font: fonts.sansBold,
      color: hexToRgbColor(el.headerColor || "#FFFFFF"),
    });

    if (c > 0) {
      page.drawLine({
        start: { x: cellX, y },
        end: { x: cellX, y: y + h },
        thickness: 0.6,
        color: borderColor,
      });
    }
  }

  // Строки данных
  for (let r = 0; r < el.rows.length; r++) {
    const rowY = headerTopY - (r + 1) * rowH;
    if (r % 2 === 1) {
      page.drawRectangle({
        x,
        y: rowY,
        width: w,
        height: rowH,
        color: hexToRgbColor(theme.surfaceAlt),
      });
    }
    page.drawLine({
      start: { x, y: rowY + rowH },
      end: { x: x + w, y: rowY + rowH },
      thickness: 0.6,
      color: borderColor,
    });

    const row = el.rows[r] ?? [];
    for (let c = 0; c < colCount; c++) {
      const cellFont = c === 0 ? fonts.sansBold : fonts.sansRegular;
      const lines = wrapTextLines(
        row[c] ?? "",
        cellFont,
        cellSize,
        colW - 12
      );
      const firstLine = lines[0] ?? "";
      const secondLine = lines[1];

      if (secondLine) {
        page.drawText(firstLine, {
          x: x + c * colW + 6,
          y: rowY + rowH / 2 + 2,
          size: cellSize,
          font: cellFont,
          color: hexToRgbColor(el.cellColor || theme.textPrimary),
        });
        page.drawText(secondLine, {
          x: x + c * colW + 6,
          y: rowY + rowH / 2 - cellSize - 1,
          size: cellSize,
          font: cellFont,
          color: hexToRgbColor(el.cellColor || theme.textPrimary),
        });
      } else {
        page.drawText(firstLine, {
          x: x + c * colW + 6,
          y: rowY + rowH / 2 - cellSize * 0.35,
          size: cellSize,
          font: cellFont,
          color: hexToRgbColor(el.cellColor || theme.textPrimary),
        });
      }
    }
  }
}

function makeSliceSvgPath(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startDeg: number,
  endDeg: number
): string {
  const safeEnd = endDeg - startDeg >= 359.9 ? startDeg + 359.9 : endDeg;
  const rad = (deg: number) => ((deg - 90) * Math.PI) / 180;
  const p = (r: number, deg: number) => ({
    x: cx + r * Math.cos(rad(deg)),
    y: cy + r * Math.sin(rad(deg)),
  });

  const so = p(outerR, safeEnd);
  const eo = p(outerR, startDeg);
  const largeArc = safeEnd - startDeg <= 180 ? 0 : 1;

  if (innerR <= 0) {
    return `M ${cx} ${cy} L ${eo.x} ${eo.y} A ${outerR} ${outerR} 0 ${largeArc} 1 ${so.x} ${so.y} Z`;
  }

  const si = p(innerR, safeEnd);
  const ei = p(innerR, startDeg);
  return `M ${eo.x} ${eo.y} A ${outerR} ${outerR} 0 ${largeArc} 1 ${so.x} ${so.y} L ${si.x} ${si.y} A ${innerR} ${innerR} 0 ${largeArc} 0 ${ei.x} ${ei.y} Z`;
}

function drawChartPdf(
  page: PDFPage,
  el: ChartElement,
  theme: ThemeDesignTokens,
  fonts: FontBundle
) {
  const x = toPt(el.x);
  const y = toPdfY(el.y, el.h);
  const w = toPt(el.w);
  const h = toPt(el.h);

  page.drawRectangle({
    x,
    y,
    width: w,
    height: h,
    color: hexToRgbColor(theme.surface),
    borderColor: hexToRgbColor(theme.border),
    borderWidth: Math.max(0.7, toPt(theme.borderWidth)),
  });

  if (el.title) {
    page.drawText(sanitizeForFont(el.title, fonts.sansBold), {
      x: x + 14,
      y: y + h - 22,
      size: 12,
      font: fonts.sansBold,
      color: hexToRgbColor(theme.textPrimary),
    });
  }

  const labels = el.labels.length > 0 ? el.labels : ["—"];
  const series =
    el.series.length > 0
      ? el.series
      : [{ name: "Значение", values: labels.map(() => 0) }];

  const isPie = el.chartType === "pie" || el.chartType === "donut";

  if (isPie) {
    const vals = series[0]?.values ?? [];
    const total = Math.max(
      1,
      vals.reduce((a, b) => a + Math.max(0, b), 0)
    );
    const cx = x + w * 0.36;
    const cy = y + (h - 24) * 0.48;
    const outerR = Math.min(w * 0.25, h * 0.34, 95);
    const innerR = el.chartType === "donut" ? outerR * 0.54 : 0;

    let cursor = 0;
    for (let i = 0; i < labels.length; i++) {
      const val = Math.max(0, vals[i] ?? 0);
      const sweep = (val / total) * 360;
      const d = makeSliceSvgPath(0, 0, outerR, innerR, cursor, cursor + sweep);
      cursor += sweep;

      page.drawSvgPath(d, {
        x: cx,
        y: cy,
        color: hexToRgbColor(theme.chartPalette[i % theme.chartPalette.length]),
        borderColor: hexToRgbColor(theme.surface),
        borderWidth: 1.5,
      });

      const legY = y + h - 46 - i * 18;
      if (legY > y + 10) {
        page.drawRectangle({
          x: cx + outerR + 24,
          y: legY,
          width: 8,
          height: 8,
          color: hexToRgbColor(
            theme.chartPalette[i % theme.chartPalette.length]
          ),
        });
        page.drawText(
          sanitizeForFont(`${labels[i]}: ${val}`, fonts.sansRegular),
          {
            x: cx + outerR + 36,
            y: legY + 1,
            size: 9,
            font: fonts.sansRegular,
            color: hexToRgbColor(theme.textPrimary),
          }
        );
      }
    }
    return;
  }

  const plotX = x + 42;
  const plotY = y + (el.showLegend ? 38 : 26);
  const plotW = Math.max(60, w - 58);
  const plotH = Math.max(50, h - (el.title ? 40 : 18) - (el.showLegend ? 46 : 32));
  const maxVal = Math.ceil(
    Math.max(1, ...series.flatMap((s) => s.values)) * 1.15
  );

  for (const tick of [0, 0.25, 0.5, 0.75, 1]) {
    const gy = plotY + plotH * tick;
    page.drawLine({
      start: { x: plotX, y: gy },
      end: { x: plotX + plotW, y: gy },
      thickness: tick === 0 ? 0.9 : 0.4,
      color: hexToRgbColor(theme.border),
    });
    const tickLabel = String(Math.round(maxVal * tick));
    page.drawText(tickLabel, {
      x: plotX - 24,
      y: gy - 3,
      size: 8,
      font: fonts.sansRegular,
      color: hexToRgbColor(theme.textSecondary),
    });
  }

  if (el.chartType === "bar") {
    const groupW = plotW / labels.length;
    const barGroupW = Math.min(groupW * 0.68, 56);
    const singleW = Math.max(
      6,
      (barGroupW - (series.length - 1) * 3) / series.length
    );

    labels.forEach((lbl, lIdx) => {
      const groupStart = plotX + lIdx * groupW + (groupW - barGroupW) / 2;
      series.forEach((s, sIdx) => {
        const val = Math.max(0, s.values[lIdx] ?? 0);
        const bh = Math.max(2, (val / maxVal) * plotH);
        const bx = groupStart + sIdx * (singleW + 3);
        const color = hexToRgbColor(
          s.color ?? theme.chartPalette[sIdx % theme.chartPalette.length]
        );
        page.drawRectangle({
          x: bx,
          y: plotY,
          width: singleW,
          height: bh,
          color,
        });
        if (el.showValues) {
          page.drawText(String(val), {
            x: bx + singleW / 2 - 5,
            y: plotY + bh + 3,
            size: 7.5,
            font: fonts.sansBold,
            color: hexToRgbColor(theme.textSecondary),
          });
        }
      });

      const safeLbl = sanitizeForFont(lbl, fonts.sansRegular);
      const lw = fonts.sansRegular.widthOfTextAtSize(safeLbl, 8);
      page.drawText(safeLbl, {
        x: plotX + lIdx * groupW + groupW / 2 - lw / 2,
        y: plotY - 12,
        size: 8,
        font: fonts.sansRegular,
        color: hexToRgbColor(theme.textSecondary),
      });
    });
  } else {
    const stepW = labels.length > 1 ? plotW / (labels.length - 1) : plotW;
    series.forEach((s, sIdx) => {
      const color = hexToRgbColor(
        s.color ?? theme.chartPalette[sIdx % theme.chartPalette.length]
      );
      const pts = labels.map((_, lIdx) => {
        const val = Math.max(0, s.values[lIdx] ?? 0);
        const px =
          labels.length === 1 ? plotX + plotW / 2 : plotX + lIdx * stepW;
        const py = plotY + (val / maxVal) * plotH;
        return { px, py, val };
      });
      for (let i = 0; i < pts.length - 1; i++) {
        page.drawLine({
          start: { x: pts[i].px, y: pts[i].py },
          end: { x: pts[i + 1].px, y: pts[i + 1].py },
          thickness: 2,
          color,
        });
      }
      pts.forEach((pt) => {
        page.drawCircle({
          x: pt.px,
          y: pt.py,
          size: 3.5,
          color: hexToRgbColor(theme.surface),
          borderColor: color,
          borderWidth: 2,
        });
      });
    });

    labels.forEach((lbl, lIdx) => {
      const px =
        labels.length === 1 ? plotX + plotW / 2 : plotX + lIdx * stepW;
      const safeLbl = sanitizeForFont(lbl, fonts.sansRegular);
      const lw = fonts.sansRegular.widthOfTextAtSize(safeLbl, 8);
      page.drawText(safeLbl, {
        x: px - lw / 2,
        y: plotY - 12,
        size: 8,
        font: fonts.sansRegular,
        color: hexToRgbColor(theme.textSecondary),
      });
    });
  }

  if (el.showLegend) {
    let lx = x + 16;
    series.forEach((s, idx) => {
      const color = hexToRgbColor(
        s.color ?? theme.chartPalette[idx % theme.chartPalette.length]
      );
      page.drawRectangle({
        x: lx,
        y: y + 10,
        width: 8,
        height: 8,
        color,
      });
      const label = sanitizeForFont(s.name, fonts.sansRegular);
      page.drawText(label, {
        x: lx + 12,
        y: y + 11,
        size: 8.5,
        font: fonts.sansRegular,
        color: hexToRgbColor(theme.textSecondary),
      });
      lx += 24 + fonts.sansRegular.widthOfTextAtSize(label, 8.5);
    });
  }
}

function drawDiagramPdf(
  page: PDFPage,
  el: DiagramElement,
  theme: ThemeDesignTokens,
  fonts: FontBundle
) {
  const nodes = el.nodes;
  if (nodes.length === 0) return;

  const x = toPt(el.x);
  const y = toPdfY(el.y, el.h);
  const w = toPt(el.w);
  const h = toPt(el.h);
  const accent = hexToRgbColor(el.accentColor || theme.accent);

  const gap = 14;
  const cardW = (w - gap * (nodes.length - 1)) / nodes.length;

  nodes.forEach((node, idx) => {
    const cx = x + idx * (cardW + gap);
    page.drawRectangle({
      x: cx,
      y,
      width: cardW,
      height: h,
      color: hexToRgbColor(theme.surface),
      borderColor: hexToRgbColor(theme.border),
      borderWidth: Math.max(0.7, toPt(theme.borderWidth)),
    });

    page.drawRectangle({
      x: cx,
      y: y + h - 4,
      width: cardW,
      height: 4,
      color: accent,
    });

    const stepTag = `0${idx + 1}`;
    page.drawText(stepTag, {
      x: cx + 10,
      y: y + h - 22,
      size: 9,
      font: fonts.monoBold,
      color: accent,
    });

    const titleLines = wrapTextLines(
      node.title,
      fonts.sansBold,
      12,
      cardW - 20
    );
    let ty = y + h - 42;
    for (const tl of titleLines.slice(0, 2)) {
      page.drawText(tl, {
        x: cx + 10,
        y: ty,
        size: 12,
        font: fonts.sansBold,
        color: hexToRgbColor(theme.textPrimary),
      });
      ty -= 15;
    }

    if (node.description) {
      const descLines = wrapTextLines(
        node.description,
        fonts.sansRegular,
        9.5,
        cardW - 20
      );
      let dy = ty - 6;
      for (const dl of descLines.slice(0, 6)) {
        if (dy < y + 10) break;
        page.drawText(dl, {
          x: cx + 10,
          y: dy,
          size: 9.5,
          font: fonts.sansRegular,
          color: hexToRgbColor(theme.textSecondary),
        });
        dy -= 13;
      }
    }

    if (idx < nodes.length - 1) {
      const arrowY = y + h / 2;
      page.drawLine({
        start: { x: cx + cardW + 2, y: arrowY },
        end: { x: cx + cardW + gap - 2, y: arrowY },
        thickness: 1.5,
        color: accent,
      });
    }
  });
}

async function drawImagePdf(
  pdfDoc: PDFDocument,
  page: PDFPage,
  el: ImageElement,
  theme: ThemeDesignTokens,
  fonts: FontBundle
) {
  const x = toPt(el.x);
  const y = toPdfY(el.y, el.h);
  const w = toPt(el.w);
  const h = toPt(el.h);

  try {
    if (el.src.startsWith("data:image/png")) {
      const img = await pdfDoc.embedPng(el.src);
      page.drawImage(img, { x, y, width: w, height: h });
      return;
    }
    if (
      el.src.startsWith("data:image/jpeg") ||
      el.src.startsWith("data:image/jpg")
    ) {
      const img = await pdfDoc.embedJpg(el.src);
      page.drawImage(img, { x, y, width: w, height: h });
      return;
    }
  } catch {
    // Переходим к векторной рамке-заглушке, если растровое изображение повреждено
  }

  page.drawRectangle({
    x,
    y,
    width: w,
    height: h,
    color: hexToRgbColor(theme.surfaceAlt),
    borderColor: hexToRgbColor(theme.border),
    borderWidth: 1,
  });
  const caption = sanitizeForFont(el.alt || "Изображение", fonts.sansRegular);
  const cw = fonts.sansRegular.widthOfTextAtSize(caption, 10);
  page.drawText(caption, {
    x: x + Math.max(8, (w - cw) / 2),
    y: y + h / 2 - 4,
    size: 10,
    font: fonts.sansRegular,
    color: hexToRgbColor(theme.textSecondary),
  });
}

async function renderSlideToPdfPage(
  pdfDoc: PDFDocument,
  slide: Slide,
  theme: ThemeDesignTokens,
  slideIndex: number,
  totalSlides: number,
  fonts: FontBundle
) {
  const page = pdfDoc.addPage([PAGE_W, PAGE_H]);

  page.drawRectangle({
    x: 0,
    y: 0,
    width: PAGE_W,
    height: PAGE_H,
    color: hexToRgbColor(slide.backgroundColor ?? theme.background),
  });

  drawSlideDecorPdf(page, theme, slideIndex, totalSlides, fonts);

  const sorted = [...slide.elements].sort((a, b) => a.zIndex - b.zIndex);
  for (const el of sorted) {
    if (el.type === "shape") {
      drawShapePdf(page, el, theme);
    } else if (el.type === "text") {
      drawTextPdf(page, el, theme, fonts);
    } else if (el.type === "table") {
      drawTablePdf(page, el, theme, fonts);
    } else if (el.type === "chart") {
      drawChartPdf(page, el, theme, fonts);
    } else if (el.type === "diagram") {
      drawDiagramPdf(page, el, theme, fonts);
    } else if (el.type === "image") {
      await drawImagePdf(pdfDoc, page, el, theme, fonts);
    }
  }
}

export async function exportPresentationToPdfBytes(
  presentation: Presentation,
  onProgress?: (current: number, total: number) => void
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);
  pdfDoc.setTitle(presentation.title);
  pdfDoc.setCreator("SlideCraft AI (Vector PDF)");

  const [
    sansRegBytes,
    sansBoldBytes,
    serifRegBytes,
    serifBoldBytes,
    monoRegBytes,
    monoBoldBytes,
  ] = await Promise.all([
    loadFontBytes("/fonts/PTSans-Regular.ttf"),
    loadFontBytes("/fonts/PTSans-Bold.ttf"),
    loadFontBytes("/fonts/PTSerif-Regular.ttf"),
    loadFontBytes("/fonts/PTSerif-Bold.ttf"),
    loadFontBytes("/fonts/JetBrainsMono-Regular.ttf"),
    loadFontBytes("/fonts/JetBrainsMono-Bold.ttf"),
  ]);

  const fonts: FontBundle = {
    sansRegular: await pdfDoc.embedFont(sansRegBytes, { subset: true }),
    sansBold: await pdfDoc.embedFont(sansBoldBytes, { subset: true }),
    serifRegular: await pdfDoc.embedFont(serifRegBytes, { subset: true }),
    serifBold: await pdfDoc.embedFont(serifBoldBytes, { subset: true }),
    monoRegular: await pdfDoc.embedFont(monoRegBytes, { subset: true }),
    monoBold: await pdfDoc.embedFont(monoBoldBytes, { subset: true }),
  };

  const slides = presentation.slides.slice(0, 20);
  for (let i = 0; i < slides.length; i++) {
    onProgress?.(i + 1, slides.length);
    await renderSlideToPdfPage(
      pdfDoc,
      slides[i],
      presentation.themeSnapshot,
      i,
      slides.length,
      fonts
    );
  }

  return pdfDoc.save();
}

export async function downloadPresentationPdf(
  presentation: Presentation,
  onProgress?: (current: number, total: number) => void
): Promise<{ fileName: string; byteLength: number }> {
  const bytes = await exportPresentationToPdfBytes(presentation, onProgress);
  const safeBase =
    presentation.title
      .replace(/[\\/:*?"<>|]+/g, "")
      .trim()
      .slice(0, 60) || "presentation";
  const fileName = `${safeBase}.pdf`;

  const arrayBuffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(arrayBuffer).set(bytes);
  const blob = new Blob([arrayBuffer], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);

  return { fileName, byteLength: bytes.byteLength };
}
