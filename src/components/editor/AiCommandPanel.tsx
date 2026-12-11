"use client";

import { useState } from "react";
import { AlertCircle, Cpu, Loader2, Sparkles, Wand2 } from "lucide-react";
import type {
  AiEditScope,
  AiProviderId,
  Presentation,
  SlideElement,
} from "@/lib/types";
import type { AiEditProposalPayload } from "@/components/editor/AiDiffModal";

interface AiCommandPanelProps {
  deck: Presentation;
  slideIndex: number;
  selectedElement: SlideElement | null;
  provider: AiProviderId;
  groqModelName?: string;
  geminiModelName?: string;
  onProviderChange: (provider: AiProviderId) => void;
  onProposalReady: (proposal: AiEditProposalPayload) => void;
}

const PRESET_COMMANDS = [
  "Сократить текст на 40% без потери смысла",
  "Перевести содержимое на английский язык",
  "Преобразовать текстовые данные в график",
  "Преобразовать блок в структурированную таблицу",
  "Перестроить слайд в сравнение «До / После»",
  "Добавить итоговый слайд с ключевыми KPI",
];

export function AiCommandPanel({
  deck,
  slideIndex,
  selectedElement,
  provider,
  groqModelName = "openai/gpt-oss-120b",
  geminiModelName = "gemini-4-hydrogen",
  onProviderChange,
  onProposalReady,
}: AiCommandPanelProps) {
  const [scope, setScope] = useState<AiEditScope>("slide");
  const [instruction, setInstruction] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorState, setErrorState] = useState<{
    code?: string;
    message: string;
  } | null>(null);

  const effectiveScope: AiEditScope =
    scope === "element" && !selectedElement ? "slide" : scope;

  const runEdit = async (allowOfflineEdit = false) => {
    const trimmed = instruction.trim();
    if (trimmed.length < 2) {
      setErrorState({ message: "Введите команду для AI-редактора." });
      return;
    }

    setLoading(true);
    setErrorState(null);

    try {
      const res = await fetch("/api/ai/edit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scope: effectiveScope,
          instruction: trimmed,
          provider,
          theme: deck.themeSnapshot,
          slides: deck.slides,
          slideIndex,
          elementId:
            effectiveScope === "element" ? selectedElement?.id : undefined,
          allowOfflineEdit,
        }),
      });

      const data = (await res.json()) as AiEditProposalPayload & {
        code?: string;
        error?: string;
      };

      if (!res.ok) {
        setErrorState({
          code: data.code,
          message: data.error ?? `Ошибка HTTP ${res.status}`,
        });
        return;
      }

      onProposalReady(data);
    } catch (err) {
      setErrorState({
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
          <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          AI-редактор в свободной форме
        </div>
        <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
          Перед применением изменений откроется сравнение «До / После» с
          подтверждением.
        </p>
      </div>

      <div className="space-y-1.5">
        <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
          Область действия
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              {
                id: "element",
                label: "Блок",
                disabled: !selectedElement,
              },
              {
                id: "slide",
                label: `Слайд #${slideIndex + 1}`,
                disabled: false,
              },
              {
                id: "deck",
                label: `Вся (${deck.slides.length})`,
                disabled: false,
              },
            ] as const
          ).map((item) => {
            const active = effectiveScope === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={item.disabled}
                data-testid={`ai-scope-${item.id}`}
                onClick={() => setScope(item.id)}
                className={`py-1.5 px-2 rounded-lg border text-[11px] font-semibold transition-colors ${
                  active
                    ? "bg-[var(--text-primary)] text-white border-[var(--text-primary)]"
                    : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                } disabled:opacity-40`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1.5">
        <span className="inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
          <Cpu className="w-3 h-3" />
          Модель для правок
        </span>
        <select
          value={provider}
          onChange={(e) => onProviderChange(e.target.value as AiProviderId)}
          aria-label="Выбор модели для AI-правок"
          className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs"
        >
          <option value="auto">
            Авто (Groq {groqModelName} → Gemini fallback)
          </option>
          <option value="groq">Groq ({groqModelName})</option>
          <option value="gemini">Gemini ({geminiModelName})</option>
        </select>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="ai-edit-command"
          className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)] block"
        >
          Команда
        </label>
        <textarea
          id="ai-edit-command"
          rows={3}
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          data-testid="ai-command-input"
          placeholder="Например: сократи текст вдвое, переведи на английский или преврати тезисы в график..."
          className="w-full px-3 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
        />
      </div>

      <button
        type="button"
        disabled={loading}
        onClick={() => void runEdit(false)}
        data-testid="btn-run-ai-edit"
        className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--text-primary)] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50"
      >
        {loading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Wand2 className="w-3.5 h-3.5 text-[#f4a261]" />
        )}
        Подготовить правку «До / После»
      </button>

      {errorState ? (
        <div className="rounded-xl border border-[#c84b31]/30 bg-[#fdf2ef] p-3 space-y-2.5 text-xs text-[#9b2c19]">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="leading-snug">{errorState.message}</p>
          </div>
          {errorState.code === "NO_API_KEYS" ? (
            <button
              type="button"
              disabled={loading}
              onClick={() => void runEdit(true)}
              data-testid="btn-run-offline-ai-edit"
              className="w-full py-1.5 px-3 rounded-lg bg-[var(--text-primary)] text-white text-[11px] font-semibold hover:opacity-90"
            >
              Применить локально (без API-ключей)
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="space-y-1.5 pt-2 border-t border-[var(--border-hairline)]">
        <span className="text-[11px] font-medium text-[var(--text-muted)]">
          Быстрые команды
        </span>
        <div className="flex flex-col gap-1.5">
          {PRESET_COMMANDS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setInstruction(preset)}
              className="text-left px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]"
            >
              {preset}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
