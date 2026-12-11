"use client";

import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  Check,
  Download,
  GitBranch,
  Image as ImageIcon,
  Play,
  Redo2,
  Save,
  Sparkles,
  Square,
  Table2,
  Type,
  Undo2,
} from "lucide-react";

interface EditorToolbarProps {
  title: string;
  canUndo: boolean;
  canRedo: boolean;
  saveStatus: "saved" | "saving";
  onTitleChange: (nextTitle: string) => void;
  onTitleCommit: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onAddElement: (
    kind: "text" | "image" | "table" | "chart" | "diagram" | "shape"
  ) => void;
  onOpenAiPanel: () => void;
  onOpenExport: () => void;
  onSave: () => void;
  onPresent: () => void;
}

export function EditorToolbar({
  title,
  canUndo,
  canRedo,
  saveStatus,
  onTitleChange,
  onTitleCommit,
  onUndo,
  onRedo,
  onAddElement,
  onOpenAiPanel,
  onOpenExport,
  onSave,
  onPresent,
}: EditorToolbarProps) {
  return (
    <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2.5 sticky top-0 z-30">
      <div className="flex items-center gap-2 min-w-0">
        <Link
          href="/"
          className="p-2 rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] shrink-0"
          title="К проектам"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <input
          type="text"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          onBlur={onTitleCommit}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          aria-label="Название презентации"
          className="text-sm font-semibold text-[var(--text-primary)] bg-transparent border border-transparent hover:border-[var(--border-hairline)] focus:border-[var(--border-strong)] rounded-md px-2 py-1 focus:outline-none w-36 sm:w-56 truncate"
        />
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <div className="flex items-center gap-1 pr-2 border-r border-[var(--border-hairline)]">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            data-testid="btn-undo"
            title="Отменить (Ctrl+Z)"
            className="p-1.5 rounded-lg border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-35"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={onRedo}
            data-testid="btn-redo"
            title="Повторить (Ctrl+Shift+Z)"
            className="p-1.5 rounded-lg border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-35"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {(
            [
              { kind: "text", label: "Текст", icon: Type },
              { kind: "image", label: "Фото", icon: ImageIcon },
              { kind: "table", label: "Таблица", icon: Table2 },
              { kind: "chart", label: "График", icon: BarChart3 },
              { kind: "diagram", label: "Схема", icon: GitBranch },
              { kind: "shape", label: "Фигура", icon: Square },
            ] as const
          ).map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.kind}
                type="button"
                data-testid={`btn-add-${btn.kind}`}
                onClick={() => onAddElement(btn.kind)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] transition-colors"
              >
                <Icon className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                <span className="hidden xl:inline">{btn.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-mono-code text-[var(--text-muted)]">
          {saveStatus === "saving" ? "Сохранение..." : "Сохранено"}
        </span>
        <button
          type="button"
          onClick={onOpenAiPanel}
          data-testid="btn-open-ai-panel"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--accent-primary)]/40 bg-[#fdf2ef] text-xs font-semibold text-[var(--accent-primary)] hover:bg-[#fbe6e0] transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>AI-правка</span>
        </button>
        <button
          type="button"
          onClick={onSave}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
        >
          {saveStatus === "saved" ? (
            <Check className="w-3.5 h-3.5 text-[#1b5e20]" />
          ) : (
            <Save className="w-3.5 h-3.5" />
          )}
          <span className="hidden sm:inline">Сохранить</span>
        </button>
        <button
          type="button"
          onClick={onOpenExport}
          data-testid="btn-open-export"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Экспорт</span>
        </button>
        <button
          type="button"
          onClick={onPresent}
          data-testid="btn-present"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--text-primary)] text-white text-xs font-semibold hover:opacity-90"
        >
          <Play className="w-3.5 h-3.5" />
          Показ
        </button>
      </div>
    </header>
  );
}
