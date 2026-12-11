import { z } from "zod";

export const BlueprintLayoutEnum = z.enum([
  "title-hero",
  "section-divider",
  "two-columns",
  "three-columns",
  "quote-spotlight",
  "big-numbers",
  "comparison-split",
  "timeline",
  "chart-insights",
  "data-table",
  "media-split",
  "process-diagram",
]);

export type BlueprintLayoutId = z.infer<typeof BlueprintLayoutEnum>;

export const SlideBlueprintSchema = z.object({
  layoutId: BlueprintLayoutEnum,
  eyebrow: z.string().optional(),
  title: z.string().min(1),
  subtitle: z.string().optional(),
  bullets: z.array(z.string()).optional(),
  columns: z
    .array(
      z.object({
        heading: z.string().min(1),
        body: z.string().min(1),
      })
    )
    .optional(),
  metrics: z
    .array(
      z.object({
        value: z.string().min(1),
        label: z.string().min(1),
      })
    )
    .optional(),
  quote: z
    .object({
      text: z.string().min(1),
      author: z.string().optional(),
    })
    .optional(),
  comparison: z
    .object({
      leftTitle: z.string().min(1),
      leftPoints: z.array(z.string()).min(1),
      rightTitle: z.string().min(1),
      rightPoints: z.array(z.string()).min(1),
    })
    .optional(),
  table: z
    .object({
      headers: z.array(z.string()).min(2),
      rows: z.array(z.array(z.string())).min(1),
    })
    .optional(),
  chart: z
    .object({
      chartType: z.enum(["bar", "line", "pie", "donut"]),
      title: z.string().min(1),
      labels: z.array(z.string()).min(2),
      series: z
        .array(
          z.object({
            name: z.string().min(1),
            values: z.array(z.number()),
          })
        )
        .min(1),
    })
    .optional(),
  diagram: z
    .object({
      variant: z.enum(["process", "timeline", "hierarchy"]),
      nodes: z
        .array(
          z.object({
            title: z.string().min(1),
            description: z.string().optional(),
          })
        )
        .min(2),
    })
    .optional(),
  mediaCaption: z.string().optional(),
  notes: z.string().optional(),
});

export type SlideBlueprint = z.infer<typeof SlideBlueprintSchema>;

export const GeneratedDeckBlueprintSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  slides: z.array(SlideBlueprintSchema).min(1).max(20),
});

export type GeneratedDeckBlueprint = z.infer<
  typeof GeneratedDeckBlueprintSchema
>;

export const GeneratedCustomThemeSchema = z.object({
  name: z.string().min(2).max(48),
  tagline: z.string().min(3).max(90),
  description: z.string().min(10).max(240),
  background: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  surface: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  surfaceAlt: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  textPrimary: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  textSecondary: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  accent: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  accentSecondary: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  accentMuted: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  border: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  borderWidth: z.number().int().min(1).max(4),
  borderRadius: z.number().int().min(0).max(24),
  shadowStyle: z.enum(["none", "soft", "brutal"]),
  decorStyle: z.enum([
    "editorial-lines",
    "grid-tech",
    "serif-ornament",
    "brutal-blocks",
    "organic-pill",
  ]),
  chartPalette: z.array(z.string().regex(/^#[0-9A-Fa-f]{6}$/)).min(3).max(6),
  typography: z.object({
    headingFont: z.enum([
      "Manrope",
      "Inter",
      "Playfair Display",
      "JetBrains Mono",
    ]),
    bodyFont: z.enum([
      "Manrope",
      "Inter",
      "Playfair Display",
      "JetBrains Mono",
    ]),
    monoFont: z.enum(["JetBrains Mono", "Inter", "Manrope"]),
    headingWeight: z.number().int().min(500).max(800),
    letterSpacing: z.string().min(1).max(16),
  }),
});

export type GeneratedCustomTheme = z.infer<typeof GeneratedCustomThemeSchema>;

export const AiEditBlueprintsResponseSchema = z.object({
  summary: z.string().min(1),
  slides: z.array(SlideBlueprintSchema).min(1).max(20),
});

export type AiEditBlueprintsResponse = z.infer<
  typeof AiEditBlueprintsResponseSchema
>;

export const AiElementEditResponseSchema = z.object({
  summary: z.string().min(1),
  updatedText: z.string().optional(),
  convertToChart: z
    .object({
      chartType: z.enum(["bar", "line", "pie", "donut"]),
      title: z.string().min(1),
      labels: z.array(z.string()).min(2),
      series: z
        .array(
          z.object({
            name: z.string().min(1),
            values: z.array(z.number()),
          })
        )
        .min(1),
    })
    .optional(),
  convertToTable: z
    .object({
      headers: z.array(z.string()).min(2),
      rows: z.array(z.array(z.string())).min(1),
    })
    .optional(),
});

export type AiElementEditResponse = z.infer<
  typeof AiElementEditResponseSchema
>;
