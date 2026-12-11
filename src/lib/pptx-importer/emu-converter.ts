export const LOGICAL_CANVAS_W = 1280;
export const LOGICAL_CANVAS_H = 720;

// Стандартный размер слайда 16:9 в PowerPoint (10 x 5.625 inches)
export const DEFAULT_SLIDE_CX = 9144000;
export const DEFAULT_SLIDE_CY = 5143500;

export function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

export function emuToX(emu: number, slideCx: number): number {
  const cx = slideCx > 0 ? slideCx : DEFAULT_SLIDE_CX;
  return Math.round((emu / cx) * LOGICAL_CANVAS_W);
}

export function emuToY(emu: number, slideCy: number): number {
  const cy = slideCy > 0 ? slideCy : DEFAULT_SLIDE_CY;
  return Math.round((emu / cy) * LOGICAL_CANVAS_H);
}

export function hundredthsPtToPx(sz?: number | string): number {
  const num = toNumber(sz, 1800);
  const pt = num > 0 ? num / 100 : 18;
  // Коэффициент согласования с 1280x720 холстом (10 in = 1280 px => 1 pt ≈ 1.78 px, но для читаемости 1.33..1.5)
  const px = Math.round(pt * 1.333);
  return Math.max(12, Math.min(84, px));
}
