"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  X,
} from "lucide-react";
import type { Presentation } from "@/lib/types";
import { downloadPresentationPdf } from "@/lib/export/pdf-exporter";
import { downloadPresentationPptx } from "@/lib/export/pptx-exporter";

interface ExportModalProps {
  open: boolean;
  presentation: Presentation;
  onClose: () => void;
}

export function ExportModal({
  open,
  presentation,
  onClose,
}: ExportModalProps) {
  const [exportingKind, setExportingKind] = useState<"pdf" | "pptx" | null>(
    null
  );
  const [progress, setProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);
  const [successInfo, setSuccessInfo] = useState<{
    fileName: string;
    byteLength: number;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleExportPdf = async () => {
    setExportingKind("pdf");
    setErrorMsg(null);
    setSuccessInfo(null);
    try {
      const result = await downloadPresentationPdf(
        presentation,
        (current, total) => setProgress({ current, total })
      );
      setSuccessInfo(result);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setExportingKind(null);
      setProgress(null);
    }
  };

  const handleExportPptx = async () => {
    setExportingKind("pptx");
    setErrorMsg(null);
    setSuccessInfo(null);
    try {
      const result = await downloadPresentationPptx(
        presentation,
        (current, total) => setProgress({ current, total })
      );
      setSuccessInfo(result);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setExportingKind(null);
      setProgress(null);
    }
  };

  return (
    <div
      data-testid="export-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between">
          <div>
            <h2
              id="export-modal-title"
              className="text-base font-semibold text-[var(--text-primary)]"
            >
              Экспорт презентации
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              {presentation.slides.length} сл. · Векторный PDF и нативный PPTX без скриншотов
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть экспорт"
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <button
            type="button"
            disabled={exportingKind !== null}
            onClick={() => void handleExportPdf()}
            data-testid="btn-export-pdf"
            className="w-full text-left p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--text-primary)] transition-all flex items-center justify-between gap-4 disabled:opacity-50"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#fdf2ef] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-[var(--text-primary)]">
                  Векторный PDF (.pdf)
                </div>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-snug">
                  Выделяемый кириллический текст, векторные фигуры, таблицы и
                  графики в точном масштабе 16:9.
                </p>
              </div>
            </div>
            {exportingKind === "pdf" ? (
              <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-primary)] shrink-0" />
            ) : (
              <Download className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
            )}
          </button>

          <button
            type="button"
            disabled={exportingKind !== null}
            onClick={() => void handleExportPptx()}
            data-testid="btn-export-pptx"
            className="w-full text-left p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--text-primary)] transition-all flex items-center justify-between gap-4 disabled:opacity-50"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#e8eef7] text-[var(--accent-secondary)] flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-[var(--text-primary)]">
                  Нативный PowerPoint (.pptx)
                </div>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-snug">
                  Редактируемые текстовые блоки, шрифты, нативные таблицы и
                  диаграммы (PowerPoint, Keynote, Google Slides).
                </p>
              </div>
            </div>
            {exportingKind === "pptx" ? (
              <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-secondary)] shrink-0" />
            ) : (
              <Download className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
            )}
          </button>

          {progress ? (
            <div className="space-y-1.5 pt-1">
              <div className="flex justify-between text-xs text-[var(--text-secondary)] font-mono-code">
                <span>Обработка слайдов...</span>
                <span>
                  {progress.current} / {progress.total}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                <div
                  className="h-full bg-[var(--accent-primary)] transition-all"
                  style={{
                    width: `${Math.round((progress.current / Math.max(1, progress.total)) * 100)}%`,
                  }}
                />
              </div>
            </div>
          ) : null}

          {successInfo ? (
            <div
              data-testid="export-success-status"
              className="rounded-xl border border-[#1b5e20]/25 bg-[#e8f5e9] p-3 flex items-center gap-2.5 text-xs text-[#1b5e20]"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Файл <strong>{successInfo.fileName}</strong> сформирован (
                {Math.max(1, Math.round(successInfo.byteLength / 1024))} КБ).
              </span>
            </div>
          ) : null}

          {errorMsg ? (
            <div className="rounded-xl border border-[#c84b31]/30 bg-[#fdf2ef] p-3 text-xs text-[#9b2c19]">
              {errorMsg}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
