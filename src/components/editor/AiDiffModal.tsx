"use client";

import { useState } from "react";
import { Check, GitCompareArrows, RotateCcw, X } from "lucide-react";
import type { OverflowAdjustment } from "@/lib/layout/overflow-guard";
import type { AiEditScope, Slide, ThemeDesignTokens } from "@/lib/types";
import { SlideRenderer } from "@/components/slides/SlideRenderer";

export interface AiEditProposalPayload {
  scope: AiEditScope;
  instruction: string;
  summary: string;
  beforeSlides: Slide[];
  afterSlides: Slide[];
  changedSlideIndices: number[];
  overflowAdjustments?: OverflowAdjustment[];
  meta: {
    providerUsed: string;
    modelUsed: string;
    fallbackTriggered: boolean;
    fallbackReason?: string;
  };
}

interface AiDiffModalProps {
  proposal: AiEditProposalPayload | null;
  theme: ThemeDesignTokens;
  onConfirm: (proposal: AiEditProposalPayload) => void;
  onReject: () => void;
}

export function AiDiffModal({
  proposal,
  theme,
  onConfirm,
  onReject,
}: AiDiffModalProps) {
  const [cursor, setCursor] = useState(0);

  if (!proposal) return null;

  const indices =
    proposal.changedSlideIndices.length > 0
      ? proposal.changedSlideIndices
      : [0];
  const safeCursor = Math.min(cursor, indices.length - 1);
  const slideIdx = indices[safeCursor] ?? 0;

  const beforeSlide = proposal.beforeSlides[slideIdx];
  const afterSlide = proposal.afterSlides[slideIdx];

  return (
    <div
      data-testid="ai-diff-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-diff-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
    >
      <div className="w-full max-w-6xl rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[var(--accent-muted)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
              <GitCompareArrows className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="ai-diff-title"
                className="text-sm sm:text-base font-semibold text-[var(--text-primary)]"
              >
                Сравнение изменений «До / После»
              </h2>
              <p className="text-xs text-[var(--text-secondary)] truncate">
                {proposal.summary}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`px-2.5 py-1 rounded-full font-mono-code text-[11px] ${
                proposal.meta.fallbackTriggered
                  ? "bg-[#fff3e0] text-[#b45309]"
                  : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
              }`}
            >
              {proposal.meta.providerUsed} · {proposal.meta.modelUsed}
              {proposal.meta.fallbackTriggered ? " (fallback)" : ""}
            </span>
            <button
              type="button"
              onClick={onReject}
              aria-label="Закрыть сравнение"
              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1 bg-[var(--bg-canvas)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-[var(--text-secondary)]">
              Команда:{" "}
              <span className="font-medium text-[var(--text-primary)]">
                «{proposal.instruction}»
              </span>
            </div>

            {indices.length > 1 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {indices.map((idx, pos) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCursor(pos)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-mono-code transition-colors ${
                      pos === safeCursor
                        ? "bg-[var(--text-primary)] text-white"
                        : "bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-secondary)]"
                    }`}
                  >
                    Слайд #{idx + 1}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-mono-code">
                <span className="px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--text-secondary)] font-semibold">
                  ДО · Слайд {slideIdx + 1}
                </span>
                {beforeSlide ? (
                  <span className="text-[var(--text-muted)]">
                    {beforeSlide.layoutId}
                  </span>
                ) : null}
              </div>

              {beforeSlide ? (
                <div className="rounded-lg overflow-hidden border border-[var(--border-hairline)]">
                  <SlideRenderer
                    slide={beforeSlide}
                    theme={theme}
                    slideIndex={slideIdx}
                    totalSlides={proposal.beforeSlides.length}
                  />
                </div>
              ) : (
                <div className="aspect-[16/9] rounded-lg border border-dashed border-[var(--border-strong)] flex items-center justify-center text-xs text-[var(--text-muted)]">
                  Новый слайд (отсутствовал до правки)
                </div>
              )}
            </div>

            <div className="rounded-xl border-2 border-[var(--accent-primary)]/50 bg-[var(--bg-surface)] p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-mono-code">
                <span className="px-2 py-0.5 rounded bg-[var(--accent-muted)] text-[var(--accent-primary)] font-semibold">
                  ПОСЛЕ · Слайд {slideIdx + 1}
                </span>
                {afterSlide ? (
                  <span className="text-[var(--text-muted)]">
                    {afterSlide.layoutId}
                  </span>
                ) : null}
              </div>

              {afterSlide ? (
                <div className="rounded-lg overflow-hidden border border-[var(--border-hairline)]">
                  <SlideRenderer
                    slide={afterSlide}
                    theme={theme}
                    slideIndex={slideIdx}
                    totalSlides={proposal.afterSlides.length}
                  />
                </div>
              ) : (
                <div className="aspect-[16/9] rounded-lg border border-dashed border-[var(--border-strong)] flex items-center justify-center text-xs text-[var(--text-muted)]">
                  Слайд удалён в результате правки
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
            <span>
              Слайдов: {proposal.beforeSlides.length} →{" "}
              <strong className="text-[var(--text-primary)]">
                {proposal.afterSlides.length}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
              <RotateCcw className="w-3.5 h-3.5" />
              Массовая правка отменяется одним нажатием Undo
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onReject}
              data-testid="btn-reject-ai-diff"
              className="px-4 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              Отклонить
            </button>
            <button
              type="button"
              onClick={() => onConfirm(proposal)}
              data-testid="btn-confirm-ai-diff"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--text-primary)] text-white text-xs font-semibold hover:opacity-90"
            >
              <Check className="w-3.5 h-3.5" />
              Применить изменения
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
