"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cpu,
  FileText,
  FileUp,
  Layers,
  Loader2,
  Sparkles,
  Square,
  Wand2,
} from "lucide-react";
import type {
  AiProviderId,
  Presentation,
  ProcessingMode,
  Slide,
  ThemeDesignTokens,
} from "@/lib/types";
import { BUILTIN_THEMES, getThemeById } from "@/lib/styles/themes";
import { listCustomStyles, savePresentation } from "@/lib/storage/db";
import { SlideRenderer } from "@/components/slides/SlideRenderer";
import { CustomStyleBuilder } from "@/components/generator/CustomStyleBuilder";
import { useAiStream } from "@/hooks/useAiStream";

type SourceTab = "prompt" | "text" | "import";

interface AiStatusResponse {
  providers: {
    gemini: { configured: boolean; model: string };
    groq: { configured: boolean; model: string };
  };
  ready: boolean;
  fallbackAvailable: boolean;
}

interface ImportedDocState {
  format: "docx" | "pdf" | "pptx";
  fileName: string;
  title: string;
  extractedText: string;
  charCount: number;
  wordCount: number;
  pageCount?: number;
  slideCount?: number;
  slides?: Slide[];
  warnings?: string[];
}

const PROMPT_EXAMPLES = [
  "Инвестиционный питч-дек B2B-платформы автоматизации логистики: проблема, решение, экономика, рост и дорожная карта",
  "Годовой отчёт команды дизайна за 2026 год: ключевые метрики, внедрение дизайн-системы, сравнение до и после",
  "Запуск образовательного курса по аналитике данных: программа из 4 этапов, таблица форматов, прогноз набора",
];

function makeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `deck-${Math.random().toString(36).slice(2, 10)}`;
}

export default function CreatePresentationPage() {
  const router = useRouter();
  const stream = useAiStream();

  const [sourceTab, setSourceTab] = useState<SourceTab>("prompt");
  const [promptInput, setPromptInput] = useState("");
  const [sourceText, setSourceText] = useState("");
  const [slideCount, setSlideCount] = useState(6);
  const [processingMode, setProcessingMode] =
    useState<ProcessingMode>("ai-rewrite");
  const [provider, setProvider] = useState<AiProviderId>("auto");

  const [customStyles, setCustomStyles] = useState<ThemeDesignTokens[]>([]);
  const [selectedThemeId, setSelectedThemeId] = useState(BUILTIN_THEMES[0].id);

  const [aiStatus, setAiStatus] = useState<AiStatusResponse | null>(null);

  const [uploading, setUploading] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importedDoc, setImportedDoc] = useState<ImportedDocState | null>(null);

  const [savedDeckId, setSavedDeckId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const [styles, statusRes] = await Promise.all([
        listCustomStyles(),
        fetch("/api/ai/status").then((r) => (r.ok ? r.json() : null)),
      ]);
      if (!active) return;
      setCustomStyles(styles);
      if (statusRes) setAiStatus(statusRes as AiStatusResponse);
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const activeTheme = useMemo(
    () => getThemeById(selectedThemeId, customStyles),
    [selectedThemeId, customStyles]
  );

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setImportError(null);
    setImportedDoc(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/import/document", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as ImportedDocState & { error?: string };
      if (!res.ok) {
        setImportError(data.error ?? "Не удалось разобрать документ.");
        return;
      }
      setImportedDoc(data);
      if (data.extractedText) {
        setSourceText(data.extractedText);
      }
      if (!promptInput.trim() && data.title) {
        setPromptInput(data.title);
      }
    } catch (err) {
      setImportError(err instanceof Error ? err.message : String(err));
    } finally {
      setUploading(false);
    }
  };

  const handleOpenPptxDirectly = async () => {
    if (!importedDoc || importedDoc.format !== "pptx" || !importedDoc.slides) {
      return;
    }
    const now = Date.now();
    const deck: Presentation = {
      id: makeId(),
      title: importedDoc.title || "Импорт из PPTX",
      description: `Импортировано из ${importedDoc.fileName} с сохранением исходного дизайна`,
      themeId: activeTheme.id,
      themeSnapshot: activeTheme,
      sourceMode: "preserve",
      slides: importedDoc.slides,
      createdAt: now,
      updatedAt: now,
    };
    await savePresentation(deck);
    router.push(`/editor/${deck.id}`);
  };

  const runGeneration = async (allowOfflineDraft = false) => {
    setSavedDeckId(null);
    const effectiveSourceText =
      sourceTab === "prompt"
        ? undefined
        : sourceText.trim() || importedDoc?.extractedText || undefined;

    const done = await stream.start({
      prompt: promptInput.trim() || importedDoc?.title || "Новая презентация",
      sourceText: effectiveSourceText,
      slideCount,
      mode: processingMode,
      themeId: activeTheme.id,
      customTheme: activeTheme.isCustom ? activeTheme : undefined,
      provider,
      allowOfflineDraft,
    });

    if (done && done.slides.length > 0) {
      const now = Date.now();
      const deck: Presentation = {
        id: makeId(),
        title: done.title || "Новая презентация",
        description: done.description,
        themeId: activeTheme.id,
        themeSnapshot: activeTheme,
        sourceMode: processingMode,
        slides: done.slides,
        createdAt: now,
        updatedAt: now,
      };
      await savePresentation(deck);
      setSavedDeckId(deck.id);
    }
  };

  const canGenerate =
    sourceTab === "prompt"
      ? promptInput.trim().length > 0
      : sourceTab === "text"
        ? sourceText.trim().length > 0
        : Boolean(importedDoc?.extractedText || sourceText.trim());

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)]">
      <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-sm px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sticky top-0 z-30">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Проекты
          </Link>
          <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
            Создание и импорт презентации
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Cpu className="w-3.5 h-3.5 text-[var(--text-muted)] hidden sm:block" />
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value as AiProviderId)}
            aria-label="Выбор LLM-провайдера"
            className="px-2.5 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-xs font-medium text-[var(--text-primary)] focus:outline-none"
          >
            <option value="auto">Авто (Gemini + Groq Fallback)</option>
            <option value="gemini">
              Gemini ({aiStatus?.providers.gemini.model ?? "gemini-4-hydrogen"})
            </option>
            <option value="groq">
              Groq ({aiStatus?.providers.groq.model ?? "openai/gpt-oss-120b"})
            </option>
          </select>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-7">
        {/* Левая колонка: Настройки источника, параметров и стиля */}
        <section className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-5">
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[var(--bg-subtle)]">
              {(
                [
                  { id: "prompt", label: "По промпту", icon: Sparkles },
                  { id: "text", label: "Из текста", icon: FileText },
                  { id: "import", label: "DOCX/PDF/PPTX", icon: FileUp },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = sourceTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSourceTab(tab.id)}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-all ${
                      active
                        ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {sourceTab === "prompt" ? (
              <div className="space-y-3">
                <label
                  htmlFor="deck-prompt-input"
                  className="block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  Тема и цель презентации
                </label>
                <textarea
                  id="deck-prompt-input"
                  rows={5}
                  value={promptInput}
                  onChange={(e) => setPromptInput(e.target.value)}
                  placeholder="Опишите тему, аудиторию, ключевые факты и какие графики/таблицы нужны..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
                />
                <div className="space-y-1.5">
                  <span className="text-[11px] text-[var(--text-muted)]">
                    Примеры запросов:
                  </span>
                  <div className="flex flex-col gap-1.5">
                    {PROMPT_EXAMPLES.map((ex) => (
                      <button
                        key={ex}
                        type="button"
                        onClick={() => setPromptInput(ex)}
                        className="text-left text-[11px] px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] line-clamp-1"
                      >
                        {ex}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}

            {sourceTab === "text" ? (
              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="text-title-input"
                    className="block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)] mb-1.5"
                  >
                    Название или задача (опционально)
                  </label>
                  <input
                    id="text-title-input"
                    type="text"
                    value={promptInput}
                    onChange={(e) => setPromptInput(e.target.value)}
                    placeholder="Например: Стратегическая сессия 2026"
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="source-text-input"
                    className="block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)] mb-1.5"
                  >
                    Исходный текст / заметки
                  </label>
                  <textarea
                    id="source-text-input"
                    rows={7}
                    value={sourceText}
                    onChange={(e) => setSourceText(e.target.value)}
                    placeholder="Вставьте статью, бриф, отчёт или структуру выступления..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>
              </div>
            ) : null}

            {sourceTab === "import" ? (
              <div className="space-y-4">
                <label className="block rounded-xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] p-5 text-center cursor-pointer hover:border-[var(--accent-primary)] transition-colors">
                  <input
                    type="file"
                    accept=".docx,.pdf,.pptx"
                    className="hidden"
                    onChange={(e) =>
                      void handleFileUpload(e.target.files?.[0])
                    }
                  />
                  <div className="flex flex-col items-center gap-2">
                    {uploading ? (
                      <Loader2 className="w-6 h-6 animate-spin text-[var(--accent-primary)]" />
                    ) : (
                      <FileUp className="w-6 h-6 text-[var(--text-secondary)]" />
                    )}
                    <div className="text-xs font-semibold text-[var(--text-primary)]">
                      {uploading
                        ? "Разбираем документ..."
                        : "Выберите DOCX, PDF или PPTX"}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      PPTX импортируется с сохранением исходного дизайна через отдельный модуль
                    </div>
                  </div>
                </label>

                {importError ? (
                  <div className="rounded-lg border border-[#c84b31]/30 bg-[#fdf2ef] p-3 text-xs text-[#c84b31]">
                    {importError}
                  </div>
                ) : null}

                {importedDoc ? (
                  <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                        {importedDoc.fileName}
                      </span>
                      <span className="text-[11px] font-mono-code uppercase px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
                        {importedDoc.format}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] flex flex-wrap gap-3">
                      <span>Слов: {importedDoc.wordCount}</span>
                      {importedDoc.pageCount ? (
                        <span>Страниц: {importedDoc.pageCount}</span>
                      ) : null}
                      {importedDoc.slideCount ? (
                        <span>Слайдов: {importedDoc.slideCount}</span>
                      ) : null}
                    </div>

                    {importedDoc.format === "pptx" &&
                    importedDoc.slides &&
                    importedDoc.slides.length > 0 ? (
                      <div className="space-y-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => void handleOpenPptxDirectly()}
                          className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[var(--accent-secondary)] text-white text-xs font-semibold hover:opacity-90"
                        >
                          Открыть PPTX с сохранением исходной вёрстки
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Или нажмите «Сгенерировать презентацию» ниже, чтобы
                          перекомпоновать материал в новом стиле.
                        </p>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* Количество слайдов 3-20 */}
            <div className="pt-2 border-t border-[var(--border-hairline)] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--text-secondary)]">
                  Количество слайдов
                </span>
                <span className="font-mono-code font-semibold text-[var(--text-primary)]">
                  {slideCount} сл.
                </span>
              </div>
              <input
                type="range"
                min={3}
                max={20}
                value={slideCount}
                onChange={(e) => setSlideCount(Number(e.target.value))}
                aria-label="Количество слайдов"
                className="w-full accent-[var(--accent-primary)]"
              />
              <div className="flex justify-between text-[10px] font-mono-code text-[var(--text-muted)]">
                <span>3</span>
                <span>10</span>
                <span>20</span>
              </div>
            </div>

            {/* Режим обработки */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                Режим обработки материала
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setProcessingMode("ai-rewrite")}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    processingMode === "ai-rewrite"
                      ? "border-[var(--text-primary)] bg-[var(--bg-canvas)]"
                      : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    AI-переработка
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                    Тезисы, графики и сжатая подача
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setProcessingMode("preserve")}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    processingMode === "preserve"
                      ? "border-[var(--text-primary)] bg-[var(--bg-canvas)]"
                      : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    Сохранить текст
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                    Беречь авторские формулировки
                  </div>
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
            <CustomStyleBuilder
              customStyles={customStyles}
              selectedThemeId={selectedThemeId}
              provider={provider}
              onSelectTheme={(t) => setSelectedThemeId(t.id)}
              onCustomStylesChange={setCustomStyles}
            />
          </div>

          <div className="flex items-center gap-2.5">
            {stream.isStreaming ? (
              <button
                type="button"
                onClick={stream.cancel}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#c84b31] text-white text-sm font-semibold hover:opacity-90"
              >
                <Square className="w-4 h-4" />
                Остановить генерацию
              </button>
            ) : (
              <button
                type="button"
                disabled={!canGenerate}
                onClick={() => void runGeneration(false)}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[var(--text-primary)] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-45"
              >
                <Wand2 className="w-4 h-4 text-[#f4a261]" />
                Сгенерировать презентацию ({slideCount} сл.)
              </button>
            )}
          </div>
        </section>

        {/* Правая колонка: Потоковая визуализация слайдов */}
        <section className="lg:col-span-7 space-y-5">
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border-hairline)]">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[var(--accent-primary)]" />
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  Потоковая раскадровка слайдов
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs">
                {stream.meta ? (
                  <span
                    className={`px-2.5 py-1 rounded-full font-mono-code text-[11px] ${
                      stream.meta.fallbackTriggered
                        ? "bg-[#fff3e0] text-[#b45309]"
                        : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {stream.meta.providerUsed} · {stream.meta.modelUsed}
                    {stream.meta.fallbackTriggered ? " (fallback)" : ""}
                  </span>
                ) : null}

                {savedDeckId ? (
                  <Link
                    href={`/editor/${savedDeckId}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent-primary)] text-white text-xs font-semibold hover:opacity-90"
                  >
                    Открыть в редакторе
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                ) : null}
              </div>
            </div>

            {stream.statusMessage ? (
              <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                {stream.isStreaming ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent-primary)]" />
                ) : savedDeckId ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#1b5e20]" />
                ) : null}
                <span>{stream.statusMessage}</span>
              </div>
            ) : null}

            {stream.error ? (
              <div className="rounded-xl border border-[#c84b31]/30 bg-[#fdf2ef] p-4 space-y-3">
                <div className="flex items-start gap-2.5 text-xs text-[#9b2c19]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="font-semibold">
                      Не удалось выполнить AI-генерацию
                    </div>
                    <p>{stream.error.message}</p>
                  </div>
                </div>
                {stream.error.code === "NO_API_KEYS" && canGenerate ? (
                  <button
                    type="button"
                    onClick={() => void runGeneration(true)}
                    className="px-3.5 py-2 rounded-lg bg-[var(--text-primary)] text-white text-xs font-semibold hover:opacity-90"
                  >
                    Собрать структуру локально (без API-ключей)
                  </button>
                ) : null}
              </div>
            ) : null}

            {stream.adjustments.length > 0 ? (
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-xs text-[var(--text-secondary)]">
                <span className="font-semibold text-[var(--text-primary)]">
                  Overflow Guard:
                </span>{" "}
                выполнено адаптаций переполнения: {stream.adjustments.length}
              </div>
            ) : null}

            {stream.slides.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {stream.slides.map((slide, idx) => (
                  <motion.div
                    key={slide.id}
                    initial={{ opacity: 0, y: 12, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.28, ease: "easeOut" }}
                    className="rounded-xl border border-[var(--border-hairline)] overflow-hidden bg-[var(--bg-canvas)]"
                  >
                    <SlideRenderer
                      slide={slide}
                      theme={activeTheme}
                      slideIndex={idx}
                      totalSlides={Math.max(
                        slideCount,
                        stream.slides.length
                      )}
                    />
                    <div className="px-3 py-1.5 border-t border-[var(--border-hairline)] flex items-center justify-between text-[11px] font-mono-code text-[var(--text-secondary)]">
                      <span>Слайд {idx + 1}</span>
                      <span>{slide.layoutId}</span>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : importedDoc?.format === "pptx" &&
              importedDoc.slides &&
              importedDoc.slides.length > 0 ? (
              <div className="space-y-3">
                <div className="text-xs font-medium text-[var(--text-secondary)]">
                  Предпросмотр импортированного PPTX ({importedDoc.slides.length} сл.)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {importedDoc.slides.map((slide, idx) => (
                    <div
                      key={slide.id}
                      className="rounded-xl border border-[var(--border-hairline)] overflow-hidden"
                    >
                      <SlideRenderer
                        slide={slide}
                        theme={activeTheme}
                        slideIndex={idx}
                        totalSlides={importedDoc.slides?.length ?? 1}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] p-10 text-center space-y-2">
                <div className="text-sm font-semibold text-[var(--text-primary)]">
                  Слайды появятся здесь в реальном времени
                </div>
                <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
                  Задайте тему, вставьте исходный текст или загрузите DOCX / PDF
                  / PPTX слева. Выбранный стиль: <strong>{activeTheme.name}</strong>.
                </p>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
