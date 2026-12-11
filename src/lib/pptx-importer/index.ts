import JSZip from "jszip";
import { parseSinglePptxSlide } from "@/lib/pptx-importer/elements-mapper";
import {
  readPresentationMeta,
  readRelationships,
  readThemePalette,
  readXmlFromZip,
} from "@/lib/pptx-importer/ooxml-reader";
import type { PptxImportResult } from "@/lib/pptx-importer/types";
import type { Slide } from "@/lib/types";

export type { PptxImportResult } from "@/lib/pptx-importer/types";

export async function importPptxBuffer(
  buffer: ArrayBuffer,
  fileName = "presentation.pptx"
): Promise<PptxImportResult> {
  const zip = await JSZip.loadAsync(buffer);
  const { slideSize, slidePaths } = await readPresentationMeta(zip);

  if (slidePaths.length === 0) {
    throw new Error("В файле PPTX не найдены слайды (ppt/slides/slide*.xml)");
  }

  const themeColors = await readThemePalette(zip);
  const slides: Slide[] = [];
  const slideTextBlocks: string[] = [];
  const allWarnings: string[] = [];

  for (let idx = 0; idx < slidePaths.length; idx++) {
    const slidePath = slidePaths[idx];
    const slideXml = await readXmlFromZip(zip, slidePath);
    if (!slideXml) continue;

    const filePart = slidePath.split("/").pop() ?? `slide${idx + 1}.xml`;
    const relsPath = `ppt/slides/_rels/${filePart}.rels`;
    const rels = await readRelationships(zip, relsPath);

    const parsed = await parseSinglePptxSlide({
      slideXml,
      slideOrder: idx,
      zip,
      rels,
      slideSize,
      palette: themeColors,
    });

    slides.push(parsed.slide);
    if (parsed.extractedText.trim()) {
      slideTextBlocks.push(
        `--- Слайд ${idx + 1} ---\n${parsed.extractedText.trim()}`
      );
    }
    allWarnings.push(...parsed.warnings);
  }

  const cleanTitle =
    fileName.replace(/\.pptx$/i, "").trim() || "Импортированная презентация";

  return {
    title: cleanTitle,
    slides,
    extractedText: slideTextBlocks.join("\n\n"),
    themeColors,
    slideCount: slides.length,
    warnings: allWarnings,
  };
}
