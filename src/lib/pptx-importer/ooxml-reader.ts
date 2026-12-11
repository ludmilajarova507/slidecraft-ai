import JSZip from "jszip";
import { XMLParser } from "fast-xml-parser";
import {
  DEFAULT_SLIDE_CX,
  DEFAULT_SLIDE_CY,
  toNumber,
} from "@/lib/pptx-importer/emu-converter";
import type {
  PptxSlideRelTarget,
  PptxSlideSize,
  PptxThemePalette,
  XmlNode,
} from "@/lib/pptx-importer/types";

export const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  removeNSPrefix: false,
  parseTagValue: false,
  trimValues: false,
});

export function asArray<T>(val: unknown): T[] {
  if (Array.isArray(val)) return val as T[];
  if (val === undefined || val === null) return [];
  return [val as T];
}

export function asNode(val: unknown): XmlNode | undefined {
  if (val && typeof val === "object" && !Array.isArray(val)) {
    return val as XmlNode;
  }
  return undefined;
}

export function resolveZipPath(baseDir: string, relativeTarget: string): string {
  const cleanTarget = relativeTarget.replace(/\\/g, "/");
  if (cleanTarget.startsWith("/")) {
    return cleanTarget.slice(1);
  }
  const baseParts = baseDir.split("/").filter(Boolean);
  const targetParts = cleanTarget.split("/");
  for (const part of targetParts) {
    if (part === "." || part === "") continue;
    if (part === "..") {
      baseParts.pop();
    } else {
      baseParts.push(part);
    }
  }
  return baseParts.join("/");
}

export function mimeFromExtension(path: string): string {
  const lower = path.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".svg")) return "image/svg+xml";
  return "image/png";
}

export async function readXmlFromZip(
  zip: JSZip,
  path: string
): Promise<XmlNode | undefined> {
  const file = zip.file(path);
  if (!file) return undefined;
  const text = await file.async("string");
  return xmlParser.parse(text) as XmlNode;
}

export async function readRelationships(
  zip: JSZip,
  relsPath: string
): Promise<Record<string, PptxSlideRelTarget>> {
  const map: Record<string, PptxSlideRelTarget> = {};
  const parsed = await readXmlFromZip(zip, relsPath);
  const root = asNode(parsed?.Relationships);
  const rels = asArray<XmlNode>(root?.Relationship);

  for (const rel of rels) {
    const id = rel["@_Id"];
    const target = rel["@_Target"];
    const type = rel["@_Type"];
    if (typeof id === "string" && typeof target === "string") {
      map[id] = {
        type: typeof type === "string" ? type : "",
        target,
      };
    }
  }

  return map;
}

export async function readPresentationMeta(zip: JSZip): Promise<{
  slideSize: PptxSlideSize;
  slidePaths: string[];
}> {
  const presXml = await readXmlFromZip(zip, "ppt/presentation.xml");
  const presRoot = asNode(presXml?.["p:presentation"]);

  const sldSz = asNode(presRoot?.["p:sldSz"]);
  const slideSize: PptxSlideSize = {
    cx: toNumber(sldSz?.["@_cx"], DEFAULT_SLIDE_CX),
    cy: toNumber(sldSz?.["@_cy"], DEFAULT_SLIDE_CY),
  };

  const rels = await readRelationships(zip, "ppt/_rels/presentation.xml.rels");
  const sldIdLst = asNode(presRoot?.["p:sldIdLst"]);
  const sldIds = asArray<XmlNode>(sldIdLst?.["p:sldId"]);

  const orderedPaths: string[] = [];
  for (const sldId of sldIds) {
    const rId = sldId["@_r:id"];
    if (typeof rId === "string" && rels[rId]) {
      const fullPath = resolveZipPath("ppt", rels[rId].target);
      if (zip.file(fullPath)) {
        orderedPaths.push(fullPath);
      }
    }
  }

  if (orderedPaths.length === 0) {
    const fallback = Object.keys(zip.files)
      .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
      .sort((a, b) => {
        const na = Number(a.match(/slide(\d+)\.xml/i)?.[1] ?? 0);
        const nb = Number(b.match(/slide(\d+)\.xml/i)?.[1] ?? 0);
        return na - nb;
      });
    orderedPaths.push(...fallback);
  }

  return { slideSize, slidePaths: orderedPaths };
}

function extractColorFromThemeNode(node: unknown): string | undefined {
  const obj = asNode(node);
  if (!obj) return undefined;
  const srgb = asNode(obj["a:srgbClr"]);
  if (srgb && typeof srgb["@_val"] === "string") {
    return `#${srgb["@_val"]}`;
  }
  const sys = asNode(obj["a:sysClr"]);
  if (sys && typeof sys["@_lastClr"] === "string") {
    return `#${sys["@_lastClr"]}`;
  }
  return undefined;
}

export async function readThemePalette(zip: JSZip): Promise<PptxThemePalette> {
  const palette: PptxThemePalette = {
    dk1: "#141413",
    lt1: "#FFFFFF",
    dk2: "#1D3557",
    lt2: "#F8F7F4",
    accent1: "#C84B31",
    accent2: "#1D3557",
    accent3: "#2D6A4F",
    accent4: "#D98A2B",
    accent5: "#6D597A",
    accent6: "#355070",
  };

  const themeXml = await readXmlFromZip(zip, "ppt/theme/theme1.xml");
  const themeRoot = asNode(themeXml?.["a:theme"]);
  const elements = asNode(themeRoot?.["a:themeElements"]);
  const clrScheme = asNode(elements?.["a:clrScheme"]);
  if (!clrScheme) return palette;

  const keys = [
    "dk1",
    "lt1",
    "dk2",
    "lt2",
    "accent1",
    "accent2",
    "accent3",
    "accent4",
    "accent5",
    "accent6",
  ];

  for (const key of keys) {
    const color = extractColorFromThemeNode(clrScheme[`a:${key}`]);
    if (color) {
      palette[key] = color;
    }
  }

  palette.tx1 = palette.dk1;
  palette.tx2 = palette.dk2;
  palette.bg1 = palette.lt1;
  palette.bg2 = palette.lt2;

  return palette;
}
