"use client";

import { useState } from "react";
import { Loader2, Palette, Sparkles, Trash2 } from "lucide-react";
import type { AiProviderId, ThemeDesignTokens } from "@/lib/types";
import { BUILTIN_THEMES } from "@/lib/styles/themes";
import { deleteCustomStyle, saveCustomStyle } from "@/lib/storage/db";

interface CustomStyleBuilderProps {
  customStyles: ThemeDesignTokens[];
  selectedThemeId: string;
  provider: AiProviderId;
  onSelectTheme: (theme: ThemeDesignTokens) => void;
  onCustomStylesChange: (nextStyles: ThemeDesignTokens[]) => void;
}

export function CustomStyleBuilder({
  customStyles,
  selectedThemeId,
  provider,
  onSelectTheme,
  onCustomStylesChange,
}: CustomStyleBuilderProps) {
  const [stylePrompt, setStylePrompt] = useState("");
  const [generating, setGenerating] = useState(false);
  const [styleError, setStyleError] = useState<string | null>(null);

  const allThemes = [...BUILTIN_THEMES, ...customStyles];

  const handleGenerateStyle = async () => {
    const trimmed = stylePrompt.trim();
    if (trimmed.length < 3) {
      setStyleError("Опишите желаемый стиль минимум в нескольких словах.");
      return;
    }

    setGenerating(true);
    setStyleError(null);
    try {
      const res = await fetch("/api/ai/style", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: trimmed, provider }),
      });

      const data = (await res.json()) as {
        theme?: ThemeDesignTokens;
        error?: string;
      };

      if (!res.ok || !data.theme) {
        setStyleError(data.error ?? "Не удалось сгенерировать стиль.");
        return;
      }

      const saved = await saveCustomStyle(data.theme);
      onCustomStylesChange([saved, ...customStyles]);
      onSelectTheme(saved);
      setStylePrompt("");
    } catch (err) {
      setStyleError(err instanceof Error ? err.message : String(err));
    } finally {
      setGenerating(false);
    }
  };

  const handleDeleteStyle = async (id: string) => {
    await deleteCustomStyle(id);
    const next = customStyles.filter((s) => s.id !== id);
    onCustomStylesChange(next);
    if (selectedThemeId === id) {
      onSelectTheme(BUILTIN_THEMES[0]);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
          <Palette className="w-3.5 h-3.5" />
          Стиль оформления ({allThemes.length})
        </span>
        {customStyles.length > 0 ? (
          <span className="text-[11px] text-[var(--text-muted)] font-mono-code">
            Своих: {customStyles.length}
          </span>
        ) : null}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {allThemes.map((theme) => {
          const active = theme.id === selectedThemeId;
          return (
            <div
              key={theme.id}
              className={`relative rounded-xl border transition-all flex items-center justify-between gap-2 p-3 ${
                active
                  ? "border-[var(--text-primary)] bg-[var(--bg-canvas)] ring-1 ring-[var(--text-primary)]"
                  : "border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectTheme(theme)}
                className="flex-1 min-w-0 text-left flex items-center gap-2.5"
              >
                <div
                  className="w-9 h-9 rounded-md shrink-0 border flex items-center justify-center text-xs font-bold"
                  style={{
                    backgroundColor: theme.background,
                    borderColor: theme.border,
                    color: theme.textPrimary,
                    fontFamily: theme.typography.headingFont,
                  }}
                >
                  Аа
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {theme.name}
                    </span>
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: theme.accent }}
                    />
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] truncate">
                    {theme.isCustom ? "Пользовательский · " : ""}
                    {theme.typography.headingFont}
                  </div>
                </div>
              </button>

              {theme.isCustom ? (
                <button
                  type="button"
                  onClick={() => void handleDeleteStyle(theme.id)}
                  aria-label={`Удалить стиль ${theme.name}`}
                  title="Удалить стиль"
                  className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[#c84b31] hover:bg-[#fdf2ef] shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-2.5">
        <div className="text-xs font-medium text-[var(--text-primary)]">
          Сгенерировать свой стиль по промпту
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={stylePrompt}
            onChange={(e) => setStylePrompt(e.target.value)}
            placeholder="Например: Архитектурный минимализм, песочный фон и глубокий изумрудный"
            aria-label="Промпт пользовательского стиля"
            className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
          />
          <button
            type="button"
            disabled={generating}
            onClick={() => void handleGenerateStyle()}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--text-primary)] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50 shrink-0"
          >
            {generating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-[#f4a261]" />
            )}
            Создать стиль
          </button>
        </div>
        {styleError ? (
          <p className="text-[11px] text-[#c84b31] leading-snug">{styleError}</p>
        ) : null}
      </div>
    </div>
  );
}
