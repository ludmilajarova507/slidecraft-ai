"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpDown,
  FolderOpen,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { Presentation, ThemeDesignTokens } from "@/lib/types";
import {
  deletePresentation,
  duplicatePresentation,
  ensureInitialSeed,
  listPresentations,
  renamePresentation,
  savePresentation,
} from "@/lib/storage/db";
import {
  createBlankPresentation,
  createDemoPresentation,
} from "@/lib/styles/demo-deck";
import { ProjectCard } from "@/components/home/ProjectCard";
import { NewPresentationModal } from "@/components/home/NewPresentationModal";
import { StyleShowcaseStrip } from "@/components/home/StyleShowcaseStrip";

type SortMode = "updated" | "title" | "slides";

export default function HomePage() {
  const router = useRouter();
  const [presentations, setPresentations] = useState<Presentation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("updated");
  const [modalOpen, setModalOpen] = useState(false);

  const loadProjects = useCallback(async () => {
    await ensureInitialSeed();
    const list = await listPresentations();
    setPresentations(list);
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      await ensureInitialSeed();
      const list = await listPresentations();
      if (active) {
        setPresentations(list);
        setLoading(false);
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base = q
      ? presentations.filter((p) => p.title.toLowerCase().includes(q))
      : presentations;

    const sorted = [...base];
    if (sortMode === "title") {
      sorted.sort((a, b) => a.title.localeCompare(b.title, "ru"));
    } else if (sortMode === "slides") {
      sorted.sort((a, b) => b.slides.length - a.slides.length);
    } else {
      sorted.sort((a, b) => b.updatedAt - a.updatedAt);
    }
    return sorted;
  }, [presentations, searchQuery, sortMode]);

  const handleRename = async (id: string, nextTitle: string) => {
    await renamePresentation(id, nextTitle);
    await loadProjects();
  };

  const handleDuplicate = async (id: string) => {
    await duplicatePresentation(id);
    await loadProjects();
  };

  const handleDelete = async (id: string) => {
    await deletePresentation(id);
    await loadProjects();
  };

  const handleCreateBlank = async (title: string, theme: ThemeDesignTokens) => {
    const deck = createBlankPresentation(title, theme);
    await savePresentation(deck);
    setModalOpen(false);
    router.push(`/editor/${deck.id}`);
  };

  const handleAddDemo = async () => {
    const demo = createDemoPresentation();
    await savePresentation(demo);
    await loadProjects();
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/92 backdrop-blur-sm sticky top-0 z-30">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-8 w-8 rounded-md bg-[var(--text-primary)] text-white flex items-center justify-center font-mono-code text-xs font-semibold shrink-0">
              SC
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold tracking-tight leading-none truncate">
                SlideCraft AI
              </div>
              <div className="text-[11px] text-[var(--text-secondary)] mt-1 hidden sm:block">
                Профессиональные презентации без авторизации
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs text-[var(--text-secondary)]">
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent-secondary)]" />
              IndexedDB
            </span>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Пустая</span>
            </button>
            <Link
              href="/create"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--text-primary)] text-white text-xs font-semibold hover:opacity-90 transition-opacity"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#f4a261]" />
              Создать с AI
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 py-8 sm:py-12 space-y-10">
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[var(--border-hairline)]">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-mono-code uppercase tracking-wider text-[var(--accent-primary)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)]" />
              Рабочее пространство проектов
            </div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight leading-tight text-[var(--text-primary)]">
              Ваши презентации и история проектов
            </h1>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
              Открывайте, переименовывайте, дублируйте или создавайте новые
              презентации. Все проекты сохраняются локально в вашем браузере.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleAddDemo()}
              className="px-3.5 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
            >
              + Демо-презентация
            </button>
          </div>
        </section>

        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Поиск презентаций по названию..."
                aria-label="Поиск презентаций"
                className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-strong)]"
              />
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3">
              <span className="text-xs text-[var(--text-muted)] font-mono-code">
                Проектов: {filtered.length}
              </span>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                <ArrowUpDown className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                <select
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  aria-label="Сортировка проектов"
                  className="text-xs font-medium bg-transparent text-[var(--text-primary)] focus:outline-none"
                >
                  <option value="updated">Сначала недавние</option>
                  <option value="title">По названию (А–Я)</option>
                  <option value="slides">По числу слайдов</option>
                </select>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden animate-pulse"
                >
                  <div className="aspect-[16/9] bg-[var(--bg-subtle)]" />
                  <div className="p-4 space-y-2.5">
                    <div className="h-4 w-3/4 bg-[var(--bg-subtle)] rounded" />
                    <div className="h-3 w-1/2 bg-[var(--bg-subtle)] rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center space-y-4">
              <div className="mx-auto w-11 h-11 rounded-xl bg-[var(--bg-subtle)] flex items-center justify-center text-[var(--text-secondary)]">
                <FolderOpen className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  {searchQuery
                    ? "Ничего не найдено по вашему запросу"
                    : "Пока нет сохранённых презентаций"}
                </h2>
                <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
                  {searchQuery
                    ? "Попробуйте изменить запрос или сбросить фильтр."
                    : "Создайте пустую презентацию, загрузите демо-пример или сгенерируйте новую с помощью AI."}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--text-primary)] text-white text-xs font-semibold hover:opacity-90"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Создать презентацию
                </button>
                <button
                  type="button"
                  onClick={() => void handleAddDemo()}
                  className="px-4 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                >
                  Загрузить демо-презентацию
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filtered.map((item, idx) => (
                <ProjectCard
                  key={item.id}
                  presentation={item}
                  index={idx}
                  onRename={handleRename}
                  onDuplicate={handleDuplicate}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )}
        </section>

        <StyleShowcaseStrip />
      </main>

      <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] py-5">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <span>SlideCraft AI — хранение проектов в IndexedDB браузера</span>
          <span className="font-mono-code">
            5 встроенных стилей · 1280 × 720 Vector Canvas
          </span>
        </div>
      </footer>

      <NewPresentationModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreate={handleCreateBlank}
      />
    </div>
  );
}
