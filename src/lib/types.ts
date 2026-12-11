export type AiProviderId = "auto" | "gemini" | "groq";

export type ProcessingMode = "preserve" | "ai-rewrite";

export type SlideLayoutId =
  | "title-hero"
  | "section-divider"
  | "two-columns"
  | "three-columns"
  | "quote-spotlight"
  | "big-numbers"
  | "comparison-split"
  | "timeline"
  | "chart-insights"
  | "data-table"
  | "media-split"
  | "process-diagram"
  | "freeform";

export type FontFamilyId =
  | "Manrope"
  | "Inter"
  | "Playfair Display"
  | "JetBrains Mono";

export interface ThemeTypography {
  headingFont: FontFamilyId;
  bodyFont: FontFamilyId;
  monoFont: FontFamilyId;
  headingWeight: number;
  letterSpacing: string;
}

export interface ThemeDesignTokens {
  id: string;
  name: string;
  tagline: string;
  description: string;
  isCustom?: boolean;
  createdAt?: number;
  background: string;
  surface: string;
  surfaceAlt: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  accentSecondary: string;
  accentMuted: string;
  border: string;
  borderWidth: number;
  borderRadius: number;
  shadowStyle: "none" | "soft" | "brutal";
  decorStyle:
    | "editorial-lines"
    | "grid-tech"
    | "serif-ornament"
    | "brutal-blocks"
    | "organic-pill";
  chartPalette: string[];
  typography: ThemeTypography;
}

export interface BaseElement {
  id: string;
  x: number; // Логические координаты 0..1280
  y: number; // Логические координаты 0..720
  w: number;
  h: number;
  zIndex: number;
  rotation?: number;
}

export type TextRole =
  | "title"
  | "subtitle"
  | "body"
  | "caption"
  | "kpi-value"
  | "kpi-label"
  | "quote";

export interface TextElement extends BaseElement {
  type: "text";
  role: TextRole;
  content: string;
  fontSize: number;
  fontFamily?: FontFamilyId;
  fontWeight: number;
  fontStyle?: "normal" | "italic";
  textDecoration?: "none" | "underline";
  color: string;
  backgroundColor?: string;
  align: "left" | "center" | "right";
  lineHeight: number;
}

export interface ImageElement extends BaseElement {
  type: "image";
  src: string;
  alt: string;
  fit: "cover" | "contain";
  borderRadius?: number;
}

export interface TableElement extends BaseElement {
  type: "table";
  headers: string[];
  rows: string[][];
  fontSize: number;
  headerBg: string;
  headerColor: string;
  cellBg: string;
  cellColor: string;
  borderColor: string;
}

export interface ChartSeries {
  name: string;
  values: number[];
  color?: string;
}

export type ChartKind = "bar" | "line" | "pie" | "donut";

export interface ChartElement extends BaseElement {
  type: "chart";
  chartType: ChartKind;
  title: string;
  labels: string[];
  series: ChartSeries[];
  showLegend: boolean;
  showValues: boolean;
}

export interface DiagramNode {
  id: string;
  title: string;
  description?: string;
}

export type DiagramVariant = "process" | "timeline" | "hierarchy";

export interface DiagramElement extends BaseElement {
  type: "diagram";
  variant: DiagramVariant;
  nodes: DiagramNode[];
  accentColor: string;
}

export type ShapeKind = "rect" | "roundRect" | "ellipse" | "line";

export interface ShapeElement extends BaseElement {
  type: "shape";
  shapeType: ShapeKind;
  fill: string;
  stroke: string;
  strokeWidth: number;
}

export type SlideElement =
  | TextElement
  | ImageElement
  | TableElement
  | ChartElement
  | DiagramElement
  | ShapeElement;

export interface Slide {
  id: string;
  order: number;
  layoutId: SlideLayoutId;
  backgroundColor?: string;
  notes?: string;
  elements: SlideElement[];
}

export interface Presentation {
  id: string;
  title: string;
  description?: string;
  themeId: string;
  themeSnapshot: ThemeDesignTokens;
  sourceMode: ProcessingMode;
  slides: Slide[];
  createdAt: number;
  updatedAt: number;
}

export interface HistorySnapshot {
  slides: Slide[];
  themeId: string;
  themeSnapshot: ThemeDesignTokens;
  title: string;
  label: string;
  timestamp: number;
}

export type AiEditScope = "element" | "slide" | "deck";

export interface AiEditProposal {
  scope: AiEditScope;
  instruction: string;
  summary: string;
  beforeSlides: Slide[];
  afterSlides: Slide[];
  providerUsed: Exclude<AiProviderId, "auto">;
  fallbackTriggered: boolean;
}
