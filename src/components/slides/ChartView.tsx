"use client";

import { useState } from "react";
import type { ChartElement, ThemeDesignTokens } from "@/lib/types";

interface ChartViewProps {
  element: ChartElement;
  theme: ThemeDesignTokens;
  interactive?: boolean;
}

function polarToCartesian(
  cx: number,
  cy: number,
  r: number,
  angleDeg: number
): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArcSlice(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startAngle: number,
  endAngle: number
): string {
  const safeEnd =
    endAngle - startAngle >= 359.99 ? startAngle + 359.99 : endAngle;
  const startOuter = polarToCartesian(cx, cy, outerR, safeEnd);
  const endOuter = polarToCartesian(cx, cy, outerR, startAngle);
  const largeArc = safeEnd - startAngle <= 180 ? "0" : "1";

  if (innerR <= 0) {
    return [
      "M",
      cx,
      cy,
      "L",
      endOuter.x,
      endOuter.y,
      "A",
      outerR,
      outerR,
      0,
      largeArc,
      1,
      startOuter.x,
      startOuter.y,
      "Z",
    ].join(" ");
  }

  const startInner = polarToCartesian(cx, cy, innerR, safeEnd);
  const endInner = polarToCartesian(cx, cy, innerR, startAngle);

  return [
    "M",
    endOuter.x,
    endOuter.y,
    "A",
    outerR,
    outerR,
    0,
    largeArc,
    1,
    startOuter.x,
    startOuter.y,
    "L",
    startInner.x,
    startInner.y,
    "A",
    innerR,
    innerR,
    0,
    largeArc,
    0,
    endInner.x,
    endInner.y,
    "Z",
  ].join(" ");
}

export function ChartView({
  element,
  theme,
  interactive = false,
}: ChartViewProps) {
  const [hoveredTip, setHoveredTip] = useState<string | null>(null);

  const width = Math.max(240, element.w);
  const height = Math.max(180, element.h);
  const paddingX = 24;
  const headerH = element.title ? 44 : 16;
  const legendH = element.showLegend ? 32 : 12;

  const boxShadow =
    theme.shadowStyle === "brutal"
      ? `4px 4px 0px ${theme.border}`
      : theme.shadowStyle === "soft"
        ? "0 8px 24px rgba(20, 20, 19, 0.06)"
        : "none";

  const labels = element.labels.length > 0 ? element.labels : ["Нет данных"];
  const series =
    element.series.length > 0
      ? element.series
      : [{ name: "Значение", values: labels.map(() => 0) }];

  const palette = theme.chartPalette;
  const allValues = series.flatMap((s) => s.values);
  const rawMax = Math.max(1, ...allValues);
  const maxVal = Math.ceil(rawMax * 1.15);

  const isPieLike =
    element.chartType === "pie" || element.chartType === "donut";

  const plotX = 56;
  const plotY = headerH + 14;
  const plotW = Math.max(100, width - plotX - paddingX);
  const plotH = Math.max(80, height - plotY - legendH - 34);

  return (
    <div
      className="w-full h-full flex flex-col justify-between overflow-hidden select-none relative"
      style={{
        backgroundColor: theme.surface,
        borderColor: theme.border,
        borderWidth: `${theme.borderWidth}px`,
        borderStyle: "solid",
        borderRadius: `${theme.borderRadius}px`,
        boxShadow,
        color: theme.textPrimary,
        fontFamily: theme.typography.bodyFont,
      }}
    >
      {element.title ? (
        <div
          className="px-5 pt-4 pb-1 flex items-center justify-between gap-2"
          style={{ minHeight: `${headerH}px` }}
        >
          <span
            className="font-semibold truncate"
            style={{
              fontSize: "17px",
              color: theme.textPrimary,
              fontFamily: theme.typography.headingFont,
            }}
          >
            {element.title}
          </span>
          {interactive && hoveredTip ? (
            <span
              className="text-xs px-2 py-0.5 rounded font-medium shrink-0"
              style={{
                backgroundColor: theme.accentMuted,
                color: theme.accent,
              }}
            >
              {hoveredTip}
            </span>
          ) : null}
        </div>
      ) : null}

      <svg
        viewBox={`0 0 ${width} ${height - headerH}`}
        className="w-full flex-1"
        aria-label={element.title || "Диаграмма"}
      >
        {isPieLike ? (
          (() => {
            const firstValues = series[0]?.values ?? [];
            const total = Math.max(
              1,
              firstValues.reduce((acc, v) => acc + Math.max(0, v), 0)
            );
            const cx = width * 0.38;
            const cy = (height - headerH - legendH) * 0.52;
            const outerR = Math.min(cx - 24, cy - 16, 140);
            const innerR = element.chartType === "donut" ? outerR * 0.54 : 0;
            let cursorAngle = 0;

            return (
              <g>
                {labels.map((label, idx) => {
                  const val = Math.max(0, firstValues[idx] ?? 0);
                  const angle = (val / total) * 360;
                  const path = describeArcSlice(
                    cx,
                    cy,
                    outerR,
                    innerR,
                    cursorAngle,
                    cursorAngle + angle
                  );
                  cursorAngle += angle;
                  const sliceColor = palette[idx % palette.length];
                  const pct = Math.round((val / total) * 100);

                  return (
                    <g key={`${label}-${idx}`}>
                      <path
                        d={path}
                        fill={sliceColor}
                        stroke={theme.surface}
                        strokeWidth={2}
                        onMouseEnter={
                          interactive
                            ? () => setHoveredTip(`${label}: ${val} (${pct}%)`)
                            : undefined
                        }
                        onMouseLeave={
                          interactive ? () => setHoveredTip(null) : undefined
                        }
                      />
                    </g>
                  );
                })}
                {element.chartType === "donut" ? (
                  <text
                    x={cx}
                    y={cy + 5}
                    textAnchor="middle"
                    fill={theme.textPrimary}
                    fontSize={18}
                    fontWeight={700}
                  >
                    {total}
                  </text>
                ) : null}

                <g transform={`translate(${cx + outerR + 34}, ${Math.max(24, cy - outerR * 0.7)})`}>
                  {labels.map((label, idx) => {
                    const val = firstValues[idx] ?? 0;
                    const color = palette[idx % palette.length];
                    return (
                      <g key={`legend-${label}-${idx}`} transform={`translate(0, ${idx * 26})`}>
                        <rect width={12} height={12} rx={2} fill={color} y={2} />
                        <text
                          x={20}
                          y={13}
                          fill={theme.textPrimary}
                          fontSize={13}
                          fontWeight={500}
                        >
                          {label}: {val}
                        </text>
                      </g>
                    );
                  })}
                </g>
              </g>
            );
          })()
        ) : (
          <g>
            {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
              const yPos = 14 + plotH * (1 - tick);
              const valLabel = Math.round(maxVal * tick);
              return (
                <g key={tick}>
                  <line
                    x1={plotX}
                    y1={yPos}
                    x2={plotX + plotW}
                    y2={yPos}
                    stroke={theme.border}
                    strokeDasharray={tick === 0 ? undefined : "3 4"}
                    strokeWidth={1}
                  />
                  <text
                    x={plotX - 8}
                    y={yPos + 4}
                    textAnchor="end"
                    fill={theme.textSecondary}
                    fontSize={11}
                  >
                    {valLabel}
                  </text>
                </g>
              );
            })}

            {element.chartType === "bar"
              ? labels.map((label, lIdx) => {
                  const groupW = plotW / labels.length;
                  const barGroupW = Math.min(groupW * 0.68, 76);
                  const singleBarW = Math.max(
                    8,
                    (barGroupW - (series.length - 1) * 4) / series.length
                  );
                  const groupStartX =
                    plotX + lIdx * groupW + (groupW - barGroupW) / 2;

                  return (
                    <g key={`grp-${label}-${lIdx}`}>
                      {series.map((s, sIdx) => {
                        const val = Math.max(0, s.values[lIdx] ?? 0);
                        const barH = Math.max(2, (val / maxVal) * plotH);
                        const bx = groupStartX + sIdx * (singleBarW + 4);
                        const by = 14 + plotH - barH;
                        const fill = s.color ?? palette[sIdx % palette.length];

                        return (
                          <g key={`bar-${s.name}-${lIdx}`}>
                            <rect
                              x={bx}
                              y={by}
                              width={singleBarW}
                              height={barH}
                              rx={Math.min(4, theme.borderRadius)}
                              fill={fill}
                              onMouseEnter={
                                interactive
                                  ? () => setHoveredTip(`${s.name} · ${label}: ${val}`)
                                  : undefined
                              }
                              onMouseLeave={
                                interactive ? () => setHoveredTip(null) : undefined
                              }
                            />
                            {element.showValues ? (
                              <text
                                x={bx + singleBarW / 2}
                                y={Math.max(12, by - 6)}
                                textAnchor="middle"
                                fill={theme.textSecondary}
                                fontSize={11}
                                fontWeight={600}
                              >
                                {val}
                              </text>
                            ) : null}
                          </g>
                        );
                      })}
                      <text
                        x={plotX + lIdx * groupW + groupW / 2}
                        y={14 + plotH + 20}
                        textAnchor="middle"
                        fill={theme.textSecondary}
                        fontSize={12}
                      >
                        {label}
                      </text>
                    </g>
                  );
                })
              : null}

            {element.chartType === "line" ? (
              <g>
                {series.map((s, sIdx) => {
                  const stroke = s.color ?? palette[sIdx % palette.length];
                  const stepW =
                    labels.length > 1 ? plotW / (labels.length - 1) : plotW;
                  const points = labels.map((_, lIdx) => {
                    const val = Math.max(0, s.values[lIdx] ?? 0);
                    const px =
                      labels.length === 1 ? plotX + plotW / 2 : plotX + lIdx * stepW;
                    const py = 14 + plotH - (val / maxVal) * plotH;
                    return { px, py, val };
                  });
                  const pathD = points
                    .map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.px} ${p.py}`)
                    .join(" ");

                  return (
                    <g key={`line-${s.name}-${sIdx}`}>
                      <path
                        d={pathD}
                        fill="none"
                        stroke={stroke}
                        strokeWidth={3}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      {points.map((p, lIdx) => (
                        <g key={`pt-${sIdx}-${lIdx}`}>
                          <circle
                            cx={p.px}
                            cy={p.py}
                            r={5}
                            fill={theme.surface}
                            stroke={stroke}
                            strokeWidth={3}
                            onMouseEnter={
                              interactive
                                ? () =>
                                    setHoveredTip(
                                      `${s.name} · ${labels[lIdx]}: ${p.val}`
                                    )
                                : undefined
                            }
                            onMouseLeave={
                              interactive ? () => setHoveredTip(null) : undefined
                            }
                          />
                          {element.showValues ? (
                            <text
                              x={p.px}
                              y={Math.max(12, p.py - 10)}
                              textAnchor="middle"
                              fill={theme.textSecondary}
                              fontSize={11}
                              fontWeight={600}
                            >
                              {p.val}
                            </text>
                          ) : null}
                        </g>
                      ))}
                    </g>
                  );
                })}
                {labels.map((label, lIdx) => {
                  const stepW =
                    labels.length > 1 ? plotW / (labels.length - 1) : plotW;
                  const px =
                    labels.length === 1 ? plotX + plotW / 2 : plotX + lIdx * stepW;
                  return (
                    <text
                      key={`xlabel-${label}-${lIdx}`}
                      x={px}
                      y={14 + plotH + 20}
                      textAnchor="middle"
                      fill={theme.textSecondary}
                      fontSize={12}
                    >
                      {label}
                    </text>
                  );
                })}
              </g>
            ) : null}
          </g>
        )}
      </svg>

      {element.showLegend && !isPieLike ? (
        <div
          className="px-5 pb-3 pt-1 flex flex-wrap items-center gap-4 text-xs"
          style={{ minHeight: `${legendH}px`, color: theme.textSecondary }}
        >
          {series.map((s, idx) => (
            <div key={`leg-${s.name}-${idx}`} className="flex items-center gap-1.5">
              <span
                className="inline-block w-2.5 h-2.5 rounded-xs"
                style={{
                  backgroundColor: s.color ?? palette[idx % palette.length],
                }}
              />
              <span>{s.name}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
