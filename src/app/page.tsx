"use client";

import { motion } from "motion/react";
import {
  ArrowRight,
  Cpu,
  FileSpreadsheet,
  Layers,
  PenTool,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const architecturePillars = [
  {
    code: "01",
    title: "Два LLM-провайдера + Fallback",
    description:
      "Gemini Hydrogen для структуры, композиций и графиков; Groq (openai/gpt-oss-120b) для мгновенных AI-правок с автоматическим переключением при сбоях.",
    icon: Cpu,
  },
  {
    code: "02",
    title: "Контроль переполнения",
    description:
      "Адаптация кегля, автоматическая смена композиции и перенос избыточных тезисов на следующий слайд без обрезания текста и разрыва слов.",
    icon: Layers,
  },
  {
    code: "03",
    title: "Редактор уровня Google Slides",
    description:
      "Inline-редактирование, drag-and-drop, таблицы, схемы, интерактивные диаграммы, AI-сравнение «до/после» и атомарный Undo/Redo.",
    icon: PenTool,
  },
  {
    code: "04",
    title: "Векторный экспорт PDF и PPTX",
    description:
      "Программная генерация PDF с выделяемым кириллическим текстом и нативных слайдов PowerPoint без растровых скриншотов.",
    icon: FileSpreadsheet,
  },
];

const roadmapSteps = [
  { label: "Шаг 1. Инициализация и каркас", status: "Выполнен" },
  { label: "Шаг 2. Хранилище IndexedDB и 5 стилей", status: "Далее" },
  { label: "Шаг 3. AI-роутер Gemini + Groq и Overflow Guard", status: "В плане" },
  { label: "Шаг 4. Генерация SSE и импорт DOCX / PDF / PPTX", status: "В плане" },
  { label: "Шаг 5–6. Визуальный и AI-редактор «до/после»", status: "В плане" },
  { label: "Шаг 7–8. Векторный PDF / PPTX и Playwright E2E", status: "В плане" },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/90 backdrop-blur-sm sticky top-0 z-30">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-md bg-[var(--text-primary)] text-white flex items-center justify-center font-mono-code text-xs font-medium tracking-tight">
              SC
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-semibold tracking-tight leading-none">
                SlideCraft AI
              </span>
              <span className="text-[11px] text-[var(--text-secondary)] mt-1">
                Editorial Presentation Studio
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 text-xs">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-secondary)]" />
              IndexedDB · Без авторизации
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--text-primary)] text-white font-mono-code">
              <Sparkles className="h-3 w-3 text-[#f4a261]" />
              v0.1 · Шаг 1
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 py-10 sm:py-16">
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 pb-12 border-b border-[var(--border-hairline)]"
        >
          <div className="lg:col-span-7 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-mono-code uppercase tracking-wider text-[var(--accent-primary)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)]" />
                Базовый каркас развёрнут
              </div>
              <h1 className="font-editorial text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.12] text-[var(--text-primary)]">
                Презентации с журнальной типографикой и точным векторным экспортом
              </h1>
              <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-2xl">
                Полноценный AI-редактор слайдов на Next.js App Router: потоковая
                генерация из текста и документов DOCX, PDF, PPTX, ручное
                редактирование уровня Google Slides и чистый экспорт в PDF и PPTX.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <span className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[var(--text-primary)] text-white text-sm font-medium">
                Следующий этап: Шаг 2 (IndexedDB и 5 стилей)
                <ArrowRight className="h-4 w-4" />
              </span>
              <span className="px-3.5 py-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-mono-code text-[var(--text-secondary)]">
                1280 × 720 px · 16:9 Vector Grid
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6 shadow-[0_1px_2px_rgba(20,20,19,0.04)]">
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-[var(--border-hairline)]">
                <span className="text-xs font-mono-code uppercase tracking-wider text-[var(--text-secondary)]">
                  Дорожная карта сборки
                </span>
                <span className="text-xs font-medium text-[var(--accent-primary)]">
                  Этап 1 / 8
                </span>
              </div>
              <ul className="space-y-2.5">
                {roadmapSteps.map((step, index) => (
                  <li
                    key={step.label}
                    className="flex items-center justify-between gap-3 text-sm py-1.5 border-b border-[var(--border-hairline)] last:border-none"
                  >
                    <span className="text-[var(--text-primary)] font-medium leading-snug">
                      {step.label}
                    </span>
                    <span
                      className={
                        index === 0
                          ? "shrink-0 text-[11px] font-mono-code px-2 py-0.5 rounded bg-[#e8f5e9] text-[#1b5e20]"
                          : index === 1
                            ? "shrink-0 text-[11px] font-mono-code px-2 py-0.5 rounded bg-[#fff3e0] text-[#b45309]"
                            : "shrink-0 text-[11px] font-mono-code px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                      }
                    >
                      {step.status}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </motion.section>

        <section className="pt-10 sm:pt-12">
          <div className="flex items-baseline justify-between mb-6">
            <h2 className="text-sm font-mono-code uppercase tracking-wider text-[var(--text-secondary)]">
              Архитектурные модули системы
            </h2>
            <span className="text-xs text-[var(--text-muted)]">
              Кириллица · Next.js 16 · Tailwind v4
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {architecturePillars.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <motion.article
                  key={pillar.code}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.06 * idx }}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6 hover:border-[var(--border-strong)] transition-colors"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono-code text-xs text-[var(--text-muted)]">
                      {pillar.code}
                    </span>
                    <div className="h-8 w-8 rounded-lg bg-[var(--bg-subtle)] flex items-center justify-center text-[var(--text-primary)]">
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <h3 className="text-base font-semibold text-[var(--text-primary)] mb-1.5">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    {pillar.description}
                  </p>
                </motion.article>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] py-5">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <span>SlideCraft AI — локальное хранение проектов в браузере</span>
          <span className="font-mono-code">
            Gemini Hydrogen (gemini-4-hydrogen) + Groq (openai/gpt-oss-120b)
          </span>
        </div>
      </footer>
    </div>
  );
}
