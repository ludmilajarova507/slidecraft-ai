"use client";

import { useState } from "react";
import { BUILTIN_THEMES } from "@/lib/styles/themes";

export function StyleShowcaseStrip() {
  const [activeId, setActiveId] = useState(BUILTIN_THEMES[0].id);
  const activeTheme =
    BUILTIN_THEMES.find((t) => t.id === activeId) ?? BUILTIN_THEMES[0];

  return (
    <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[var(--border-hairline)]">
        <div>
          <span className="text-[11px] font-mono-code uppercase tracking-wider text-[var(--accent-primary)]">
            Встроенная система дизайна
          </span>
          <h2 className="text-lg font-semibold text-[var(--text-primary)] mt-0.5">
            5 полноценных стилей с собственной типографикой и композицией
          </h2>
        </div>
        <span className="text-xs text-[var(--text-muted)]">
          Нажмите на стиль для предпросмотра сетки и шрифтовой пары
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-5">
        <div className="lg:col-span-5 flex flex-col gap-2">
          {BUILTIN_THEMES.map((theme) => {
            const isSelected = theme.id === activeId;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => setActiveId(theme.id)}
                className={`w-full text-left px-3.5 py-3 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                  isSelected
                    ? "border-[var(--text-primary)] bg-[var(--bg-canvas)]"
                    : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                }`}
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    {theme.name}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] truncate">
                    {theme.typography.headingFont} + {theme.typography.bodyFont}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span
                    className="w-4 h-4 rounded-xs border"
                    style={{
                      backgroundColor: theme.background,
                      borderColor: theme.border,
                    }}
                  />
                  <span
                    className="w-4 h-4 rounded-xs"
                    style={{ backgroundColor: theme.accent }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-7">
          <div
            className="h-full rounded-xl p-6 flex flex-col justify-between gap-6 transition-colors"
            style={{
              backgroundColor: activeTheme.background,
              borderColor: activeTheme.border,
              borderWidth: `${activeTheme.borderWidth}px`,
              borderStyle: "solid",
              color: activeTheme.textPrimary,
              boxShadow:
                activeTheme.shadowStyle === "brutal"
                  ? `6px 6px 0px ${activeTheme.border}`
                  : activeTheme.shadowStyle === "soft"
                    ? "0 12px 28px rgba(20,20,19,0.08)"
                    : "none",
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-xs font-semibold uppercase tracking-wider"
                style={{
                  color: activeTheme.accent,
                  fontFamily: activeTheme.typography.monoFont,
                }}
              >
                {activeTheme.name} · {activeTheme.decorStyle}
              </span>
              <span
                className="text-xs px-2 py-0.5"
                style={{
                  backgroundColor: activeTheme.accentMuted,
                  color: activeTheme.accent,
                  borderRadius: `${activeTheme.borderRadius}px`,
                  fontFamily: activeTheme.typography.monoFont,
                }}
              >
                radius {activeTheme.borderRadius}px
              </span>
            </div>

            <div>
              <div
                className="text-2xl sm:text-3xl leading-tight mb-2"
                style={{
                  fontFamily: activeTheme.typography.headingFont,
                  fontWeight: activeTheme.typography.headingWeight,
                  letterSpacing: activeTheme.typography.letterSpacing,
                }}
              >
                Заголовок задаёт ритм и визуальный характер всего слайда
              </div>
              <p
                className="text-sm leading-relaxed"
                style={{
                  color: activeTheme.textSecondary,
                  fontFamily: activeTheme.typography.bodyFont,
                }}
              >
                {activeTheme.description}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {["+142%", "4.8×", "98.4%"].map((metric, idx) => (
                <div
                  key={metric}
                  className="p-3"
                  style={{
                    backgroundColor: activeTheme.surface,
                    borderColor: activeTheme.border,
                    borderWidth: `${activeTheme.borderWidth}px`,
                    borderStyle: "solid",
                    borderRadius: `${activeTheme.borderRadius}px`,
                  }}
                >
                  <div
                    className="text-lg font-bold"
                    style={{
                      color:
                        idx === 0
                          ? activeTheme.accent
                          : activeTheme.textPrimary,
                      fontFamily: activeTheme.typography.headingFont,
                    }}
                  >
                    {metric}
                  </div>
                  <div
                    className="text-[11px] mt-0.5"
                    style={{ color: activeTheme.textSecondary }}
                  >
                    Метрика 0{idx + 1}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
