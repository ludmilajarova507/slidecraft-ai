"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Layers,
  Palette,
  Save,
  Sparkles,
} from "lucide-react";
import type { Presentation, ThemeDesignTokens } from "@/lib/types";
import {
  getPresentation,
  listCustomStyles,
  savePresentation,
} from "@/lib/storage/db";
import {
  applyThemeToPresentation,
  BUILTIN_THEMES,
} from "@/lib/styles/themes";
import { SlideRenderer } from "@/components/slides/SlideRenderer";

export default function EditorPreviewPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";

  const [presentation, setPresentation] = useState<Presentation | null>(null);
  const [customStyles, setCustomStyles] = useState<ThemeDesignTokens[]>([]);
  const [selectedSlideIndex, setSelectedSlideIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!id) {
        if (active) setLoading(false);
        return;
      }
      const [deck, styles] = await Promise.all([
        getPresentation(id),
        listCustomStyles(),
      ]);
      if (active) {
        setPresentation(deck ?? null);
        setCustomStyles(styles);
        setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [id]);

  const handleTitleChange = (nextTitle: string) => {
    if (!presentation) return;
    setPresentation({ ...presentation, title: nextTitle });
  };

  const handleSave = async () => {
    if (!presentation) return;
    const saved = await savePresentation(presentation);
    setPresentation(saved);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const handleThemeSwitch = async (theme: ThemeDesignTokens) => {
    if (!presentation) return;
    const updated = applyThemeToPresentation(presentation, theme);
    const saved = await savePresentation(updated);
    setPresentation(saved);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-[var(--text-secondary)]">
        Загрузка презентации из IndexedDB...
      </div>
    );
  }

  if (!presentation) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-xl font-semibold text-[var(--text-primary)]">
          Презентация не найдена
        </h1>
        <p className="text-sm text-[var(--text-secondary)] max-w-md">
          Возможно, проект был удалён из локального хранилища IndexedDB или
          ссылка устарела.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--text-primary)] text-white text-xs font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Вернуться к проектам
        </Link>
      </div>
    );
  }

  const allThemes = [...BUILTIN_THEMES, ...customStyles];
  const currentSlide =
    presentation.slides[selectedSlideIndex] ?? presentation.slides[0];

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)]">
      <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 sm:px-6 h-14 flex items-center justify-between gap-3 sticky top-0 z-30">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/"
            className="p-2 rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] shrink-0"
            title="Ко всем проектам"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <input
            type="text"
            value={presentation.title}
            onChange={(e) => handleTitleChange(e.target.value)}
            onBlur={() => void handleSave()}
            aria-label="Название презентации"
            className="text-sm font-semibold text-[var(--text-primary)] bg-transparent border border-transparent hover:border-[var(--border-hairline)] focus:border-[var(--border-strong)] rounded-md px-2 py-1 focus:outline-none min-w-0 w-48 sm:w-80 truncate"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[var(--bg-subtle)] text-[11px] font-mono-code text-[var(--text-secondary)]">
            <Sparkles className="w-3 h-3 text-[var(--accent-primary)]" />
            Полный редактор: Шаг 5
          </span>
          <button
            type="button"
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--text-primary)] text-white text-xs font-semibold hover:opacity-90"
          >
            {savedToast ? (
              <>
                <Check className="w-3.5 h-3.5" />
                Сохранено
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                Сохранить
              </>
            )}
          </button>
        </div>
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 overflow-x-auto lg:overflow-y-auto">
          <div className="flex items-center justify-between mb-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-mono-code uppercase tracking-wider text-[var(--text-secondary)]">
              <Layers className="w-3.5 h-3.5" />
              Слайды ({presentation.slides.length})
            </span>
          </div>

          <div className="flex lg:flex-col gap-3">
            {presentation.slides.map((slide, idx) => {
              const active = idx === selectedSlideIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setSelectedSlideIndex(idx)}
                  className={`shrink-0 w-44 lg:w-full text-left rounded-lg border overflow-hidden transition-all ${
                    active
                      ? "border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/20"
                      : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div className="pointer-events-none">
                    <SlideRenderer
                      slide={slide}
                      theme={presentation.themeSnapshot}
                      slideIndex={idx}
                      totalSlides={presentation.slides.length}
                    />
                  </div>
                  <div className="px-2.5 py-1.5 text-[11px] font-mono-code text-[var(--text-secondary)] bg-[var(--bg-canvas)] flex items-center justify-between">
                    <span>#{idx + 1}</span>
                    <span className="truncate ml-2">{slide.layoutId}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        <main className="lg:col-span-6 p-4 sm:p-8 flex flex-col items-center justify-center">
          {currentSlide ? (
            <div className="w-full max-w-4xl rounded-xl overflow-hidden border border-[var(--border-strong)] shadow-lg">
              <SlideRenderer
                slide={currentSlide}
                theme={presentation.themeSnapshot}
                slideIndex={selectedSlideIndex}
                totalSlides={presentation.slides.length}
                interactive
              />
            </div>
          ) : null}
        </main>

        <aside className="lg:col-span-3 border-t lg:border-t-0 lg:border-l border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-4">
          <div className="flex items-center gap-1.5 text-xs font-mono-code uppercase tracking-wider text-[var(--text-secondary)]">
            <Palette className="w-3.5 h-3.5" />
            Стиль презентации
          </div>

          <div className="space-y-2">
            {allThemes.map((theme) => {
              const active = theme.id === presentation.themeId;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => void handleThemeSwitch(theme)}
                  className={`w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                    active
                      ? "border-[var(--text-primary)] bg-[var(--bg-canvas)]"
                      : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {theme.name}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] truncate">
                      {theme.typography.headingFont}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span
                      className="w-3.5 h-3.5 rounded-xs border"
                      style={{
                        backgroundColor: theme.background,
                        borderColor: theme.border,
                      }}
                    />
                    <span
                      className="w-3.5 h-3.5 rounded-xs"
                      style={{ backgroundColor: theme.accent }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
