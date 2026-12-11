import type JSZip from "jszip";
import type {
  ChartElement,
  ChartKind,
  ChartSeries,
  ImageElement,
  ShapeElement,
  Slide,
  SlideElement,
  TableElement,
  TextElement,
} from "@/lib/types";
import {
  emuToX,
  emuToY,
  hundredthsPtToPx,
  toNumber,
} from "@/lib/pptx-importer/emu-converter";
import {
  asArray,
  asNode,
  mimeFromExtension,
  readXmlFromZip,
  resolveZipPath,
} from "@/lib/pptx-importer/ooxml-reader";
import type {
  PptxSlideRelTarget,
  PptxSlideSize,
  PptxThemePalette,
  XmlNode,
} from "@/lib/pptx-importer/types";

function makeElementId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `pptx-el-${Math.random().toString(36).slice(2, 10)}`;
}

function resolveColorNode(
  node: XmlNode | undefined,
  palette: PptxThemePalette
): string | undefined {
  if (!node) return undefined;
  const srgb = asNode(node["a:srgbClr"]);
  if (srgb && typeof srgb["@_val"] === "string") {
    return `#${srgb["@_val"]}`;
  }
  const scheme = asNode(node["a:schemeClr"]);
  if (scheme && typeof scheme["@_val"] === "string") {
    const key = scheme["@_val"];
    if (palette[key]) return palette[key];
  }
  return undefined;
}

function parseXfrm(
  spPr: XmlNode | undefined,
  slideSize: PptxSlideSize
): { x: number; y: number; w: number; h: number } | undefined {
  const xfrm = asNode(spPr?.["a:xfrm"]);
  if (!xfrm) return undefined;
  const off = asNode(xfrm["a:off"]);
  const ext = asNode(xfrm["a:ext"]);
  if (!off || !ext) return undefined;

  const x = emuToX(toNumber(off["@_x"], 0), slideSize.cx);
  const y = emuToY(toNumber(off["@_y"], 0), slideSize.cy);
  const w = Math.max(24, emuToX(toNumber(ext["@_cx"], 0), slideSize.cx));
  const h = Math.max(20, emuToY(toNumber(ext["@_cy"], 0), slideSize.cy));
  return { x, y, w, h };
}

function collectTextFromParagraphs(
  txBody: XmlNode | undefined,
  palette: PptxThemePalette
): {
  text: string;
  fontSize: number;
  fontWeight: number;
  fontStyle: "normal" | "italic";
  color: string;
  align: "left" | "center" | "right";
} {
  const paragraphs = asArray<XmlNode>(txBody?.["a:p"]);
  const lines: string[] = [];

  let detectedSize = 20;
  let detectedBold = false;
  let detectedItalic = false;
  let detectedColor = palette.dk1 || "#141413";
  let detectedAlign: "left" | "center" | "right" = "left";
  let sizeCaptured = false;

  for (const p of paragraphs) {
    const pPr = asNode(p["a:pPr"]);
    const algn = pPr?.["@_algn"];
    if (algn === "ctr") detectedAlign = "center";
    else if (algn === "r") detectedAlign = "right";

    const runs = asArray<XmlNode>(p["a:r"]);
    const fields = asArray<XmlNode>(p["a:fld"]);
    const allRuns = [...runs, ...fields];

    const lineChunks: string[] = [];
    for (const run of allRuns) {
      const rPr = asNode(run["a:rPr"]);
      if (rPr) {
        if (!sizeCaptured && rPr["@_sz"]) {
          detectedSize = hundredthsPtToPx(
            rPr["@_sz"] as string | number | undefined
          );
          sizeCaptured = true;
        }
        if (rPr["@_b"] === "1" || rPr["@_b"] === true) {
          detectedBold = true;
        }
        if (rPr["@_i"] === "1" || rPr["@_i"] === true) {
          detectedItalic = true;
        }
        const solidFill = asNode(rPr["a:solidFill"]);
        const c = resolveColorNode(solidFill, palette);
        if (c) detectedColor = c;
      }

      const t = run["a:t"];
      if (typeof t === "string") {
        lineChunks.push(t);
      } else if (typeof t === "number") {
        lineChunks.push(String(t));
      } else if (t && typeof t === "object") {
        const textVal = (t as XmlNode)["#text"];
        if (typeof textVal === "string" || typeof textVal === "number") {
          lineChunks.push(String(textVal));
        }
      }
    }

    lines.push(lineChunks.join(""));
  }

  return {
    text: lines.join("\n").trim(),
    fontSize: detectedSize,
    fontWeight: detectedBold ? 700 : 400,
    fontStyle: detectedItalic ? "italic" : "normal",
    color: detectedColor,
    align: detectedAlign,
  };
}

function mapShapeElement(
  sp: XmlNode,
  slideSize: PptxSlideSize,
  palette: PptxThemePalette,
  zCursor: { value: number }
): { elements: SlideElement[]; textContent: string } {
  const elements: SlideElement[] = [];
  const spPr = asNode(sp["p:spPr"]);
  const box = parseXfrm(spPr, slideSize);
  if (!box) return { elements, textContent: "" };

  const solidFill = asNode(spPr?.["a:solidFill"]);
  const fillColor = resolveColorNode(solidFill, palette);
  const ln = asNode(spPr?.["a:ln"]);
  const lnFill = asNode(ln?.["a:solidFill"]);
  const strokeColor = resolveColorNode(lnFill, palette);

  const prstGeom = asNode(spPr?.["a:prstGeom"]);
  const prst = prstGeom?.["@_prst"];

  if (fillColor || strokeColor) {
    const shapeType: ShapeElement["shapeType"] =
      prst === "ellipse"
        ? "ellipse"
        : prst === "roundRect"
          ? "roundRect"
          : "rect";
    elements.push({
      id: makeElementId(),
      type: "shape",
      shapeType,
      x: box.x,
      y: box.y,
      w: box.w,
      h: box.h,
      zIndex: zCursor.value++,
      fill: fillColor ?? "transparent",
      stroke: strokeColor ?? "transparent",
      strokeWidth: strokeColor ? 1.5 : 0,
    });
  }

  const txBody = asNode(sp["p:txBody"]);
  const parsedText = collectTextFromParagraphs(txBody, palette);
  if (parsedText.text) {
    const role: TextElement["role"] =
      parsedText.fontSize >= 32
        ? "title"
        : parsedText.fontSize <= 14
          ? "caption"
          : "body";
    elements.push({
      id: makeElementId(),
      type: "text",
      role,
      x: box.x,
      y: box.y,
      w: box.w,
      h: box.h,
      zIndex: zCursor.value++,
      content: parsedText.text,
      fontSize: parsedText.fontSize,
      fontFamily: "Inter",
      fontWeight: parsedText.fontWeight,
      fontStyle: parsedText.fontStyle,
      color: parsedText.color,
      align: parsedText.align,
      lineHeight: 1.35,
    });
  }

  return { elements, textContent: parsedText.text };
}

async function mapPictureElement(
  pic: XmlNode,
  zip: JSZip,
  rels: Record<string, PptxSlideRelTarget>,
  slideSize: PptxSlideSize,
  zCursor: { value: number }
): Promise<ImageElement | null> {
  const spPr = asNode(pic["p:spPr"]);
  const box = parseXfrm(spPr, slideSize);
  if (!box) return null;

  const blipFill = asNode(pic["p:blipFill"]);
  const blip = asNode(blipFill?.["a:blip"]);
  const rId = blip?.["@_r:embed"];
  if (typeof rId !== "string" || !rels[rId]) return null;

  const mediaPath = resolveZipPath("ppt/slides", rels[rId].target);
  const mediaFile = zip.file(mediaPath);
  if (!mediaFile) return null;

  const base64 = await mediaFile.async("base64");
  const mime = mimeFromExtension(mediaPath);

  return {
    id: makeElementId(),
    type: "image",
    x: box.x,
    y: box.y,
    w: box.w,
    h: box.h,
    zIndex: zCursor.value++,
    src: `data:${mime};base64,${base64}`,
    alt: mediaPath.split("/").pop() ?? "Изображение",
    fit: "contain",
  };
}

function mapTableFromFrame(
  tbl: XmlNode,
  box: { x: number; y: number; w: number; h: number },
  palette: PptxThemePalette,
  zCursor: { value: number }
): { table: TableElement; textContent: string } | null {
  const rowsXml = asArray<XmlNode>(tbl["a:tr"]);
  if (rowsXml.length === 0) return null;

  const parsedRows: string[][] = [];
  for (const tr of rowsXml) {
    const cells = asArray<XmlNode>(tr["a:tc"]);
    const rowValues = cells.map((tc) => {
      const txBody = asNode(tc["a:txBody"]);
      return collectTextFromParagraphs(txBody, palette).text;
    });
    parsedRows.push(rowValues);
  }

  const headers = parsedRows[0] ?? ["Колонка"];
  const bodyRows = parsedRows.slice(1);
  const textContent = parsedRows.map((r) => r.join(" | ")).join("\n");

  return {
    table: {
      id: makeElementId(),
      type: "table",
      x: box.x,
      y: box.y,
      w: box.w,
      h: box.h,
      zIndex: zCursor.value++,
      headers,
      rows: bodyRows.length > 0 ? bodyRows : [headers.map(() => "")],
      fontSize: 16,
      headerBg: palette.accent1 || "#1D3557",
      headerColor: "#FFFFFF",
      cellBg: palette.lt1 || "#FFFFFF",
      cellColor: palette.dk1 || "#141413",
      borderColor: "#D8D4CC",
    },
    textContent,
  };
}

function extractChartPoints(serNodes: XmlNode[]): {
  labels: string[];
  series: ChartSeries[];
} {
  let labels: string[] = [];
  const series: ChartSeries[] = [];

  for (let i = 0; i < serNodes.length; i++) {
    const ser = serNodes[i];
    const txNode = asNode(ser["c:tx"]);
    const strRefTx = asNode(txNode?.["c:strRef"]);
    const strCacheTx = asNode(strRefTx?.["c:strCache"]);
    const ptTx = asNode(asArray<XmlNode>(strCacheTx?.["c:pt"])[0]);
    const seriesName =
      typeof ptTx?.["c:v"] === "string"
        ? ptTx["c:v"]
        : typeof txNode?.["c:v"] === "string"
          ? txNode["c:v"]
          : `Серия ${i + 1}`;

    if (labels.length === 0) {
      const cat = asNode(ser["c:cat"]);
      const catCache = asNode(
        asNode(cat?.["c:strRef"])?.["c:strCache"] ??
          asNode(cat?.["c:numRef"])?.["c:numCache"] ??
          cat?.["c:strLit"]
      );
      const pts = asArray<XmlNode>(catCache?.["c:pt"]);
      labels = pts.map((pt, idx) =>
        typeof pt["c:v"] === "string" || typeof pt["c:v"] === "number"
          ? String(pt["c:v"])
          : `Кат. ${idx + 1}`
      );
    }

    const valNode = asNode(ser["c:val"]);
    const numCache = asNode(
      asNode(valNode?.["c:numRef"])?.["c:numCache"] ?? valNode?.["c:numLit"]
    );
    const numPts = asArray<XmlNode>(numCache?.["c:pt"]);
    const values = numPts.map((pt) => toNumber(pt["c:v"], 0));

    series.push({
      name: seriesName,
      values,
    });
  }

  return { labels, series };
}

async function mapChartFromFrame(
  chartRef: XmlNode,
  box: { x: number; y: number; w: number; h: number },
  zip: JSZip,
  rels: Record<string, PptxSlideRelTarget>,
  zCursor: { value: number }
): Promise<ChartElement | null> {
  const rId = chartRef["@_r:id"];
  if (typeof rId !== "string" || !rels[rId]) return null;

  const chartPath = resolveZipPath("ppt/slides", rels[rId].target);
  const chartXml = await readXmlFromZip(zip, chartPath);
  const chartSpace = asNode(chartXml?.["c:chartSpace"]);
  const chartNode = asNode(chartSpace?.["c:chart"]);
  const plotArea = asNode(chartNode?.["c:plotArea"]);
  if (!plotArea) return null;

  let chartType: ChartKind = "bar";
  let rawChartObj = asNode(plotArea["c:barChart"]);
  if (!rawChartObj) {
    if (plotArea["c:lineChart"]) {
      chartType = "line";
      rawChartObj = asNode(plotArea["c:lineChart"]);
    } else if (plotArea["c:pieChart"]) {
      chartType = "pie";
      rawChartObj = asNode(plotArea["c:pieChart"]);
    } else if (plotArea["c:doughnutChart"]) {
      chartType = "donut";
      rawChartObj = asNode(plotArea["c:doughnutChart"]);
    }
  }

  if (!rawChartObj) return null;
  const serNodes = asArray<XmlNode>(rawChartObj["c:ser"]);
  const { labels, series } = extractChartPoints(serNodes);
  if (series.length === 0) return null;

  return {
    id: makeElementId(),
    type: "chart",
    x: box.x,
    y: box.y,
    w: box.w,
    h: box.h,
    zIndex: zCursor.value++,
    chartType,
    title: "Диаграмма из PPTX",
    labels:
      labels.length > 0
        ? labels
        : series[0].values.map((_, idx) => `#${idx + 1}`),
    series,
    showLegend: true,
    showValues: true,
  };
}

export async function parseSinglePptxSlide(params: {
  slideXml: XmlNode;
  slideOrder: number;
  zip: JSZip;
  rels: Record<string, PptxSlideRelTarget>;
  slideSize: PptxSlideSize;
  palette: PptxThemePalette;
}): Promise<{ slide: Slide; extractedText: string; warnings: string[] }> {
  const { slideXml, slideOrder, zip, rels, slideSize, palette } = params;
  const warnings: string[] = [];
  const extractedChunks: string[] = [];

  const root = asNode(slideXml["p:sld"]);
  const cSld = asNode(root?.["p:cSld"]);

  const bg = asNode(cSld?.["p:bg"]);
  const bgPr = asNode(bg?.["p:bgPr"]);
  const bgColor =
    resolveColorNode(asNode(bgPr?.["a:solidFill"]), palette) ??
    palette.lt1 ??
    "#FFFFFF";

  const spTree = asNode(cSld?.["p:spTree"]);
  const elements: SlideElement[] = [];
  const zCursor = { value: 1 };

  for (const sp of asArray<XmlNode>(spTree?.["p:sp"])) {
    const mapped = mapShapeElement(sp, slideSize, palette, zCursor);
    elements.push(...mapped.elements);
    if (mapped.textContent) extractedChunks.push(mapped.textContent);
  }

  for (const pic of asArray<XmlNode>(spTree?.["p:pic"])) {
    const img = await mapPictureElement(pic, zip, rels, slideSize, zCursor);
    if (img) elements.push(img);
  }

  for (const gf of asArray<XmlNode>(spTree?.["p:graphicFrame"])) {
    const xfrm = asNode(gf["p:xfrm"]);
    const off = asNode(xfrm?.["a:off"]);
    const ext = asNode(xfrm?.["a:ext"]);
    const box =
      off && ext
        ? {
            x: emuToX(toNumber(off["@_x"], 0), slideSize.cx),
            y: emuToY(toNumber(off["@_y"], 0), slideSize.cy),
            w: Math.max(120, emuToX(toNumber(ext["@_cx"], 0), slideSize.cx)),
            h: Math.max(80, emuToY(toNumber(ext["@_cy"], 0), slideSize.cy)),
          }
        : { x: 84, y: 160, w: 1112, h: 420 };

    const graphic = asNode(gf["a:graphic"]);
    const graphicData = asNode(graphic?.["a:graphicData"]);
    const tbl = asNode(graphicData?.["a:tbl"]);
    if (tbl) {
      const mappedTable = mapTableFromFrame(tbl, box, palette, zCursor);
      if (mappedTable) {
        elements.push(mappedTable.table);
        extractedChunks.push(mappedTable.textContent);
      }
      continue;
    }

    const chartRef = asNode(graphicData?.["c:chart"]);
    if (chartRef) {
      const mappedChart = await mapChartFromFrame(
        chartRef,
        box,
        zip,
        rels,
        zCursor
      );
      if (mappedChart) {
        elements.push(mappedChart);
      } else {
        warnings.push(
          `Слайд ${slideOrder + 1}: диаграмма имеет нестандартный формат и пропущена.`
        );
      }
    }
  }

  return {
    slide: {
      id: makeElementId(),
      order: slideOrder,
      layoutId: "freeform",
      backgroundColor: bgColor,
      elements,
    },
    extractedText: extractedChunks.join("\n"),
    warnings,
  };
}
