"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles, X } from "lucide-react";
import type { ThemeDesignTokens } from "@/lib/types";
import { BUILTIN_THEMES } from "@/lib/styles/themes";

interface NewPresentationModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (title: string, theme: ThemeDesignTokens) => Promise<void>;
}

export function NewPresentationModal({
  open,
  onClose,
  onCreate,
}: NewPresentationModalProps) {
  const [title, setTitle] = useState("Новая презентация");
  const [selectedThemeId, setSelectedThemeId] = useState(BUILTIN_THEMES[0].id);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const selectedTheme =
    BUILTIN_THEMES.find((t) => t.id === selectedThemeId) ?? BUILTIN_THEMES[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onCreate(title, selectedTheme);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-pres-title"
    >
      <div className="w-full max-w-xl rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between">
          <div>
            <h2
              id="new-pres-title"
              className="text-base font-semibold text-[var(--text-primary)]"
            >
              Создать пустую презентацию
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Выберите название и базовый дизайн-стиль из 5 встроенных тем
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно"
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-5">
          <div>
            <label
              htmlFor="presentation-title-input"
              className="block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)] mb-1.5"
            >
              Название проекта
            </label>
            <input
              id="presentation-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Например: Квартальный отчёт Q3"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          <div>
            <div className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)] mb-2">
              Стиль оформления
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {BUILTIN_THEMES.map((theme) => {
                const active = theme.id === selectedThemeId;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setSelectedThemeId(theme.id)}
                    className={`text-left p-3 rounded-xl border transition-all flex items-start gap-3 ${
                      active
                        ? "border-[var(--text-primary)] bg-[var(--bg-canvas)] ring-1 ring-[var(--text-primary)]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <div
                      className="w-9 h-9 rounded-md shrink-0 border flex items-center justify-center text-[11px] font-bold"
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
                      <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 line-clamp-1">
                        {theme.tagline}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <Link
              href="/create"
              className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Или сгенерировать с AI / импортировать файл
            </Link>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                Отмена
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--text-primary)] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50"
              >
                Создать и открыть
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
