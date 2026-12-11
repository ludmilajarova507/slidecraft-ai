"use client";

import { useCallback, useRef, useState } from "react";
import type { OverflowAdjustment } from "@/lib/layout/overflow-guard";
import type {
  AiProviderId,
  ProcessingMode,
  Slide,
  ThemeDesignTokens,
} from "@/lib/types";

export interface StreamMetaInfo {
  providerUsed: string;
  modelUsed: string;
  fallbackTriggered: boolean;
  fallbackReason?: string;
}

export interface GenerateStreamParams {
  prompt: string;
  sourceText?: string;
  slideCount: number;
  mode: ProcessingMode;
  themeId: string;
  customTheme?: ThemeDesignTokens;
  provider: AiProviderId;
  simulateFailureProvider?: "gemini" | "groq";
  allowOfflineDraft?: boolean;
}

export interface StreamDonePayload {
  title: string;
  description: string;
  slides: Slide[];
  adjustments: OverflowAdjustment[];
  meta: StreamMetaInfo;
}

export function useAiStream() {
  const [isStreaming, setIsStreaming] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [meta, setMeta] = useState<StreamMetaInfo | null>(null);
  const [slides, setSlides] = useState<Slide[]>([]);
  const [adjustments, setAdjustments] = useState<OverflowAdjustment[]>([]);
  const [error, setError] = useState<{ code?: string; message: string } | null>(
    null
  );
  const abortRef = useRef<AbortController | null>(null);

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
    setStatusMessage("Генерация остановлена пользователем.");
  }, []);

  const start = useCallback(
    async (params: GenerateStreamParams): Promise<StreamDonePayload | null> => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsStreaming(true);
      setError(null);
      setSlides([]);
      setAdjustments([]);
      setMeta(null);
      setStatusMessage("Инициализация потока...");

      let donePayload: StreamDonePayload | null = null;

      try {
        const res = await fetch("/api/ai/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(params),
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          const errBody = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          setError({
            message: errBody.error ?? `Ошибка HTTP ${res.status}`,
          });
          setIsStreaming(false);
          return null;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let buffer = "";

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const blocks = buffer.split(/\r?\n\r?\n/);
          buffer = blocks.pop() ?? "";

          for (const block of blocks) {
            const lines = block.split(/\r?\n/);
            let eventName = "message";
            const dataParts: string[] = [];

            for (const line of lines) {
              if (line.startsWith("event:")) {
                eventName = line.slice(6).trim();
              } else if (line.startsWith("data:")) {
                dataParts.push(line.slice(5).trim());
              }
            }

            if (dataParts.length === 0) continue;
            const jsonStr = dataParts.join("\n");

            try {
              const parsed = JSON.parse(jsonStr) as Record<string, unknown>;
              if (eventName === "status") {
                setStatusMessage(String(parsed.message ?? ""));
              } else if (eventName === "meta") {
                setMeta(parsed as unknown as StreamMetaInfo);
              } else if (eventName === "slide") {
                const incoming = parsed.slide as Slide | undefined;
                if (incoming) {
                  setSlides((prev) => [...prev, incoming]);
                }
              } else if (eventName === "overflow_adjusted") {
                const adj = parsed.adjustments as
                  | OverflowAdjustment[]
                  | undefined;
                if (Array.isArray(adj)) {
                  setAdjustments((prev) => [...prev, ...adj]);
                }
              } else if (eventName === "done") {
                donePayload = parsed as unknown as StreamDonePayload;
                setSlides(donePayload.slides);
                setAdjustments(donePayload.adjustments ?? []);
                setMeta(donePayload.meta ?? null);
                setStatusMessage("Генерация завершена");
              } else if (eventName === "error") {
                setError({
                  code:
                    typeof parsed.code === "string" ? parsed.code : undefined,
                  message: String(parsed.message ?? "Ошибка генерации"),
                });
              }
            } catch {
              // Пропуск битого SSE-события
            }
          }
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError({
            message: err instanceof Error ? err.message : String(err),
          });
        }
      } finally {
        setIsStreaming(false);
        abortRef.current = null;
      }

      return donePayload;
    },
    []
  );

  return {
    isStreaming,
    statusMessage,
    meta,
    slides,
    adjustments,
    error,
    start,
    cancel,
  };
}
