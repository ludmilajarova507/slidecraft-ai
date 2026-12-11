"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Sparkles } from "lucide-react";
import { BUILTIN_THEMES } from "@/lib/styles/themes";
import { createBlankPresentation } from "@/lib/styles/demo-deck";
import { savePresentation } from "@/lib/storage/db";

export default function CreatePresentationPage() {
  const router = useRouter();
  const [title, setTitle] = useState("Новая презентация");
  const [selectedThemeId, setSelectedThemeId] = useState(BUILTIN_THEMES[0].id);

  const selectedTheme =
    BUILTIN_THEMES.find((t) => t.id === selectedThemeId) ?? BUILTIN_THEMES[0];

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const deck = createBlankPresentation(title, selectedTheme);
    await savePresentation(deck);
    router.push(`/editor/${deck.id}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)]">
      <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="w-4 h-4" />
          Назад к проектам
        </Link>
        <span className="text-xs font-mono-code text-[var(--text-muted)]">
          AI-генерация и импорт: Шаги 3–4
        </span>
      </header>

      <main className="flex-1 mx-auto w-full max-w-3xl px-4 sm:px-6 py-10 sm:py-14">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono-code uppercase tracking-wider text-[var(--accent-primary)]">
              <Sparkles className="w-3.5 h-3.5" />
              Мастер создания презентации
            </div>
            <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
              Быстрый старт в выбранном стиле
            </h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Потоковая AI-генерация (Gemini Hydrogen + Groq), импорт DOCX / PDF /
              PPTX и генерация пользовательских стилей будут подключены на
              следующих этапах (Шаги 3 и 4). Сейчас можно создать проект в одном
              из 5 встроенных стилей и открыть его в предпросмотре.
            </p>
          </div>

          <form
            onSubmit={(e) => void handleQuickCreate(e)}
            className="space-y-5"
          >
            <div>
              <label
                htmlFor="quick-title"
                className="block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)] mb-1.5"
              >
                Название презентации
              </label>
              <input
                id="quick-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {BUILTIN_THEMES.map((theme) => {
                const active = theme.id === selectedThemeId;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setSelectedThemeId(theme.id)}
                    className={`text-left p-3.5 rounded-xl border transition-all ${
                      active
                        ? "border-[var(--text-primary)] bg-[var(--bg-canvas)] ring-1 ring-[var(--text-primary)]"
                        : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--text-primary)]">
                        {theme.name}
                      </span>
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: theme.accent }}
                      />
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] mt-1">
                      {theme.tagline}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--text-primary)] text-white text-xs font-semibold hover:opacity-90"
              >
                Создать и перейти к слайдам
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
