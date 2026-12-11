"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  Check,
  Clock,
  Copy,
  Layers,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import type { Presentation } from "@/lib/types";
import { SlideRenderer } from "@/components/slides/SlideRenderer";

interface ProjectCardProps {
  presentation: Presentation;
  index: number;
  onRename: (id: string, nextTitle: string) => Promise<void>;
  onDuplicate: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

function formatDateRu(ts: number): string {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(ts));
}

export function ProjectCard({
  presentation,
  index,
  onRename,
  onDuplicate,
  onDelete,
}: ProjectCardProps) {
  const [isRenaming, setIsRenaming] = useState(false);
  const [draftTitle, setDraftTitle] = useState(presentation.title);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const coverSlide = presentation.slides[0];

  const handleSaveRename = async () => {
    await onRename(presentation.id, draftTitle);
    setIsRenaming(false);
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.24) }}
      data-testid={`project-card-${presentation.id}`}
      className="group rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden flex flex-col hover:border-[var(--border-strong)] transition-colors shadow-[0_1px_2px_rgba(20,20,19,0.03)]"
    >
      <Link
        href={`/editor/${presentation.id}`}
        className="block relative border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] overflow-hidden"
        aria-label={`Открыть презентацию ${presentation.title}`}
      >
        {coverSlide ? (
          <div className="transition-transform duration-300 group-hover:scale-[1.015]">
            <SlideRenderer
              slide={coverSlide}
              theme={presentation.themeSnapshot}
              slideIndex={0}
              totalSlides={presentation.slides.length}
            />
          </div>
        ) : (
          <div className="aspect-[16/9] flex items-center justify-center text-xs text-[var(--text-muted)]">
            Пустая презентация
          </div>
        )}

        <div className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-[var(--bg-surface)]/92 backdrop-blur-xs border border-[var(--border-hairline)] text-[11px] font-medium text-[var(--text-primary)]">
          <span
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: presentation.themeSnapshot.accent }}
          />
          {presentation.themeSnapshot.name}
        </div>
      </Link>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          {isRenaming ? (
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    void handleSaveRename();
                  } else if (e.key === "Escape") {
                    setDraftTitle(presentation.title);
                    setIsRenaming(false);
                  }
                }}
                autoFocus
                aria-label="Новое название презентации"
                className="flex-1 min-w-0 px-2.5 py-1 text-sm font-medium rounded-md border border-[var(--border-strong)] bg-[var(--bg-canvas)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
              <button
                type="button"
                onClick={() => void handleSaveRename()}
                className="p-1.5 rounded-md bg-[var(--text-primary)] text-white hover:opacity-90"
                title="Сохранить название"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraftTitle(presentation.title);
                  setIsRenaming(false);
                }}
                className="p-1.5 rounded-md border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                title="Отмена"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-start justify-between gap-2">
              <Link
                href={`/editor/${presentation.id}`}
                className="text-[15px] font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors line-clamp-2 leading-snug"
              >
                {presentation.title}
              </Link>
            </div>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1">
              <Layers className="w-3.5 h-3.5" />
              {presentation.slides.length} сл.
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {formatDateRu(presentation.updatedAt)}
            </span>
          </div>
        </div>

        <div className="pt-2.5 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2">
          <Link
            href={`/editor/${presentation.id}`}
            className="text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors"
          >
            Открыть →
          </Link>

          <div className="flex items-center gap-1">
            {confirmDelete ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => void onDelete(presentation.id)}
                  className="px-2 py-1 rounded text-[11px] font-semibold bg-[#c84b31] text-white hover:opacity-90"
                >
                  Удалить
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-2 py-1 rounded text-[11px] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                >
                  Отмена
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setDraftTitle(presentation.title);
                    setIsRenaming(true);
                  }}
                  title="Переименовать"
                  aria-label="Переименовать"
                  className="p-1.5 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void onDuplicate(presentation.id)}
                  title="Дублировать проект"
                  aria-label="Дублировать проект"
                  className="p-1.5 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  title="Удалить"
                  aria-label="Удалить"
                  className="p-1.5 rounded-md text-[var(--text-secondary)] hover:text-[#c84b31] hover:bg-[#fdf2ef] transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </motion.article>
  );
}
