"use client";

import { ArrowDown, ArrowUp, Copy, Layers, Plus, Trash2 } from "lucide-react";
import type { Slide, ThemeDesignTokens } from "@/lib/types";
import { SlideRenderer } from "@/components/slides/SlideRenderer";

interface SlideSidebarProps {
  slides: Slide[];
  theme: ThemeDesignTokens;
  selectedIndex: number;
  onSelect: (index: number) => void;
  onAddSlide: () => void;
  onDuplicateSlide: (index: number) => void;
  onMoveSlide: (index: number, direction: -1 | 1) => void;
  onDeleteSlide: (index: number) => void;
}

export function SlideSidebar({
  slides,
  theme,
  selectedIndex,
  onSelect,
  onAddSlide,
  onDuplicateSlide,
  onMoveSlide,
  onDeleteSlide,
}: SlideSidebarProps) {
  return (
    <div className="h-full flex flex-col">
      <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-mono-code uppercase tracking-wider text-[var(--text-secondary)]">
          <Layers className="w-3.5 h-3.5" />
          Слайды ({slides.length})
        </span>
        <button
          type="button"
          onClick={onAddSlide}
          disabled={slides.length >= 20}
          data-testid="btn-add-slide"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--text-primary)] text-white text-[11px] font-semibold hover:opacity-90 disabled:opacity-40"
        >
          <Plus className="w-3 h-3" />
          Слайд
        </button>
      </div>

      <div className="flex-1 p-3 flex lg:flex-col gap-3 overflow-x-auto lg:overflow-y-auto">
        {slides.map((slide, idx) => {
          const active = idx === selectedIndex;
          return (
            <div
              key={slide.id}
              data-testid={`slide-thumb-${idx}`}
              className={`shrink-0 w-48 lg:w-full rounded-xl border overflow-hidden transition-all bg-[var(--bg-canvas)] ${
                active
                  ? "border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/20"
                  : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
              }`}
            >
              <button
                type="button"
                onClick={() => onSelect(idx)}
                className="w-full block text-left pointer-events-auto"
              >
                <div className="pointer-events-none">
                  <SlideRenderer
                    slide={slide}
                    theme={theme}
                    slideIndex={idx}
                    totalSlides={slides.length}
                  />
                </div>
              </button>

              <div className="px-2.5 py-1.5 border-t border-[var(--border-hairline)] flex items-center justify-between gap-1 bg-[var(--bg-surface)]">
                <span className="text-[11px] font-mono-code text-[var(--text-secondary)] truncate">
                  #{idx + 1} · {slide.layoutId}
                </span>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => onMoveSlide(idx, -1)}
                    title="Вверх"
                    className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-30"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === slides.length - 1}
                    onClick={() => onMoveSlide(idx, 1)}
                    title="Вниз"
                    className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-30"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={slides.length >= 20}
                    onClick={() => onDuplicateSlide(idx)}
                    title="Дублировать слайд"
                    className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-30"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={slides.length <= 1}
                    onClick={() => onDeleteSlide(idx)}
                    title="Удалить слайд"
                    className="p-1 rounded text-[var(--text-muted)] hover:text-[#c84b31] hover:bg-[#fdf2ef] disabled:opacity-30"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
