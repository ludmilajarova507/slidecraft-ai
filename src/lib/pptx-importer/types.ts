import type { Slide } from "@/lib/types";

export interface PptxSlideSize {
  cx: number;
  cy: number;
}

export type PptxThemePalette = Record<string, string>;

export interface PptxImportResult {
  title: string;
  slides: Slide[];
  extractedText: string;
  themeColors: PptxThemePalette;
  slideCount: number;
  warnings: string[];
}

export interface PptxSlideRelTarget {
  type: string;
  target: string;
}

export type XmlNode = Record<string, unknown>;
