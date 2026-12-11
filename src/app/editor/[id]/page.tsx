"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import type {
  AiProviderId,
  Slide,
  SlideElement,
  SlideLayoutId,
  ThemeDesignTokens,
} from "@/lib/types";
import {
  getPresentation,
  listCustomStyles,
  savePresentation,
} from "@/lib/storage/db";
import {
  applyThemeToPresentation,
  BUILTIN_THEMES,
} from "@/lib/styles/themes";
import { convertSlideLayout } from "@/lib/layouts/templates";
import { useHistory } from "@/hooks/useHistory";
import {
  AiDiffModal,
  type AiEditProposalPayload,
} from "@/components/editor/AiDiffModal";
import { EditableCanvas } from "@/components/editor/EditableCanvas";
import { EditorToolbar } from "@/components/editor/EditorToolbar";
import { ExportModal } from "@/components/editor/ExportModal";
import { FullscreenPlayer } from "@/components/editor/FullscreenPlayer";
import {
  InspectorPanel,
  type InspectorTab,
} from "@/components/editor/InspectorPanel";
import { SlideSidebar } from "@/components/editor/SlideSidebar";
import {
  createDefaultChartElement,
  createDefaultDiagramElement,
  createDefaultImageElement,
  createDefaultShapeElement,
  createDefaultTableElement,
  createDefaultTextElement,
  createEmptySlide,
} from "@/components/editor/element-factory";

type MobilePane = "slides" | "canvas" | "inspector";

export default function EditorPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";

  const history = useHistory();
  const {
    deck,
    canUndo,
    canRedo,
    init: initHistory,
    preview,
    commit,
    commitFromBase,
    undo,
    redo,
  } = history;

  const [customStyles, setCustomStyles] = useState<ThemeDesignTokens[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSlideIndex, setSelectedSlideIndex] = useState(0);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(
    null
  );
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving">("saved");
  const [isPresenting, setIsPresenting] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [mobilePane, setMobilePane] = useState<MobilePane>("canvas");
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("element");
  const [aiProvider, setAiProvider] = useState<AiProviderId>("auto");
  const [pendingProposal, setPendingProposal] =
    useState<AiEditProposalPayload | null>(null);
  const [aiModels, setAiModels] = useState<{
    gemini: string;
    groq: string;
  }>({ gemini: "gemini-4-hydrogen", groq: "openai/gpt-oss-120b" });

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!id) {
        if (active) setLoading(false);
        return;
      }
      const [loadedDeck, styles, statusRes] = await Promise.all([
        getPresentation(id),
        listCustomStyles(),
        fetch("/api/ai/status")
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
      ]);
      if (!active) return;
      if (loadedDeck) {
        initHistory(loadedDeck);
      }
      if (statusRes?.providers) {
        setAiModels({
          gemini: statusRes.providers.gemini?.model ?? "gemini-4-hydrogen",
          groq: statusRes.providers.groq?.model ?? "openai/gpt-oss-120b",
        });
      }
      setCustomStyles(styles);
      setLoading(false);
    };
    void load();
    return () => {
      active = false;
    };
  }, [id, initHistory]);

  // Автосохранение в IndexedDB при каждом изменении
  useEffect(() => {
    if (!deck) return;
    const timer = setTimeout(() => {
      setSaveStatus("saving");
      void savePresentation(deck).then(() => {
        setSaveStatus("saved");
      });
    }, 400);
    return () => clearTimeout(timer);
  }, [deck]);

  const safeSlideIndex = deck
    ? Math.max(0, Math.min(deck.slides.length - 1, selectedSlideIndex))
    : 0;
  const currentSlide = deck?.slides[safeSlideIndex] ?? null;

  const handleDeleteElement = useCallback(
    (elementId: string) => {
      if (!deck || !currentSlide) return;
      const nextSlides = deck.slides.map((s, idx) =>
        idx === safeSlideIndex
          ? { ...s, elements: s.elements.filter((el) => el.id !== elementId) }
          : s
      );
      commit({ ...deck, slides: nextSlides }, "Удаление элемента");
      setSelectedElementId(null);
      setEditingTextId(null);
    },
    [deck, currentSlide, safeSlideIndex, commit]
  );

  // Горячие клавиши Undo / Redo / Delete
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isPresenting) return;
      const target = e.target as HTMLElement | null;
      const isFormControl =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        if (editingTextId) return;
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        if (editingTextId) return;
        e.preventDefault();
        redo();
        return;
      }

      if (
        (e.key === "Delete" || e.key === "Backspace") &&
        selectedElementId &&
        !isFormControl
      ) {
        e.preventDefault();
        handleDeleteElement(selectedElementId);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    isPresenting,
    editingTextId,
    selectedElementId,
    undo,
    redo,
    handleDeleteElement,
  ]);

  const handleManualSave = async () => {
    if (!deck) return;
    setSaveStatus("saving");
    await savePresentation(deck);
    setSaveStatus("saved");
  };

  const handlePreviewElement = useCallback(
    (updatedEl: SlideElement) => {
      if (!deck) return;
      const nextSlides = deck.slides.map((s, idx) =>
        idx === safeSlideIndex
          ? {
              ...s,
              elements: s.elements.map((el) =>
                el.id === updatedEl.id ? updatedEl : el
              ),
            }
          : s
      );
      preview({ ...deck, slides: nextSlides });
    },
    [deck, safeSlideIndex, preview]
  );

  const handleCommitElementChange = useCallback(
    (baseEl: SlideElement, nextEl: SlideElement, label: string) => {
      if (!deck) return;
      const baseSlides = deck.slides.map((s, idx) =>
        idx === safeSlideIndex
          ? {
              ...s,
              elements: s.elements.map((el) =>
                el.id === baseEl.id ? baseEl : el
              ),
            }
          : s
      );
      const nextSlides = deck.slides.map((s, idx) =>
        idx === safeSlideIndex
          ? {
              ...s,
              elements: s.elements.map((el) =>
                el.id === nextEl.id ? nextEl : el
              ),
            }
          : s
      );
      commitFromBase(
        { ...deck, slides: baseSlides },
        { ...deck, slides: nextSlides },
        label
      );
    },
    [deck, safeSlideIndex, commitFromBase]
  );

  const handleUpdateElementFromInspector = (
    nextEl: SlideElement,
    label: string
  ) => {
    if (!deck) return;
    const nextSlides = deck.slides.map((s, idx) =>
      idx === safeSlideIndex
        ? {
            ...s,
            elements: s.elements.map((el) =>
              el.id === nextEl.id ? nextEl : el
            ),
          }
        : s
    );
    commit({ ...deck, slides: nextSlides }, label);
  };

  const handleAddElement = (
    kind: "text" | "image" | "table" | "chart" | "diagram" | "shape"
  ) => {
    if (!deck || !currentSlide) return;
    const maxZ = currentSlide.elements.reduce(
      (acc, el) => Math.max(acc, el.zIndex),
      1
    );
    const nextZ = maxZ + 1;
    const theme = deck.themeSnapshot;

    const newEl: SlideElement =
      kind === "text"
        ? createDefaultTextElement(theme, nextZ)
        : kind === "image"
          ? createDefaultImageElement(theme, nextZ)
          : kind === "table"
            ? createDefaultTableElement(theme, nextZ)
            : kind === "chart"
              ? createDefaultChartElement(theme, nextZ)
              : kind === "diagram"
                ? createDefaultDiagramElement(theme, nextZ)
                : createDefaultShapeElement(theme, nextZ);

    const nextSlides = deck.slides.map((s, idx) =>
      idx === safeSlideIndex ? { ...s, elements: [...s.elements, newEl] } : s
    );
    commit({ ...deck, slides: nextSlides }, `Добавление (${kind})`);
    setSelectedElementId(newEl.id);
    setEditingTextId(null);
  };

  const handleDuplicateElement = (elementId: string) => {
    if (!deck || !currentSlide) return;
    const source = currentSlide.elements.find((e) => e.id === elementId);
    if (!source) return;
    const cloned: SlideElement = {
      ...structuredClone(source),
      id: crypto.randomUUID(),
      x: source.x + 24,
      y: source.y + 24,
      zIndex: source.zIndex + 1,
    };
    const nextSlides = deck.slides.map((s, idx) =>
      idx === safeSlideIndex ? { ...s, elements: [...s.elements, cloned] } : s
    );
    commit({ ...deck, slides: nextSlides }, "Дублирование элемента");
    setSelectedElementId(cloned.id);
  };

  const handleChangeZOrder = (elementId: string, delta: -1 | 1) => {
    if (!deck || !currentSlide) return;
    const nextSlides = deck.slides.map((s, idx) =>
      idx === safeSlideIndex
        ? {
            ...s,
            elements: s.elements.map((el) =>
              el.id === elementId
                ? { ...el, zIndex: Math.max(1, el.zIndex + delta) }
                : el
            ),
          }
        : s
    );
    commit({ ...deck, slides: nextSlides }, "Изменение порядка слоёв");
  };

  const handleAddSlide = () => {
    if (!deck || deck.slides.length >= 20) return;
    const newSlide = createEmptySlide(deck.themeSnapshot, deck.slides.length);
    const nextSlides = [...deck.slides, newSlide];
    commit({ ...deck, slides: nextSlides }, "Добавление слайда");
    setSelectedSlideIndex(nextSlides.length - 1);
    setSelectedElementId(null);
  };

  const handleDuplicateSlide = (index: number) => {
    if (!deck || deck.slides.length >= 20) return;
    const source = deck.slides[index];
    if (!source) return;
    const cloned: Slide = {
      ...structuredClone(source),
      id: crypto.randomUUID(),
      elements: source.elements.map((el) => ({
        ...structuredClone(el),
        id: crypto.randomUUID(),
      })),
    };
    const nextSlides = [
      ...deck.slides.slice(0, index + 1),
      cloned,
      ...deck.slides.slice(index + 1),
    ].map((s, i) => ({ ...s, order: i }));
    commit({ ...deck, slides: nextSlides }, "Дублирование слайда");
    setSelectedSlideIndex(index + 1);
  };

  const handleMoveSlide = (index: number, direction: -1 | 1) => {
    if (!deck) return;
    const target = index + direction;
    if (target < 0 || target >= deck.slides.length) return;
    const copy = [...deck.slides];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    const nextSlides = copy.map((s, i) => ({ ...s, order: i }));
    commit({ ...deck, slides: nextSlides }, "Перестановка слайдов");
    setSelectedSlideIndex(target);
  };

  const handleDeleteSlide = (index: number) => {
    if (!deck || deck.slides.length <= 1) return;
    const nextSlides = deck.slides
      .filter((_, i) => i !== index)
      .map((s, i) => ({ ...s, order: i }));
    commit({ ...deck, slides: nextSlides }, "Удаление слайда");
    setSelectedSlideIndex(Math.min(index, nextSlides.length - 1));
    setSelectedElementId(null);
  };

  const handleSwitchLayout = (layoutId: SlideLayoutId) => {
    if (!deck || !currentSlide) return;
    const converted = convertSlideLayout(
      currentSlide,
      layoutId,
      deck.themeSnapshot
    );
    const nextSlides = deck.slides.map((s, idx) =>
      idx === safeSlideIndex ? converted : s
    );
    commit({ ...deck, slides: nextSlides }, "Смена макета слайда");
    setSelectedElementId(null);
  };

  const handleUpdateSlideMeta = (patch: {
    backgroundColor?: string;
    notes?: string;
  }) => {
    if (!deck || !currentSlide) return;
    const nextSlides = deck.slides.map((s, idx) =>
      idx === safeSlideIndex ? { ...s, ...patch } : s
    );
    commit({ ...deck, slides: nextSlides }, "Настройка слайда");
  };

  const handleSwitchTheme = (theme: ThemeDesignTokens) => {
    if (!deck) return;
    const updated = applyThemeToPresentation(deck, theme);
    commit(updated, `Смена стиля: ${theme.name}`);
  };

  const handleConfirmAiProposal = (proposal: AiEditProposalPayload) => {
    if (!deck) return;
    // Атомарная фиксация массовой AI-правки: вся операция отменяется одним нажатием Undo
    commit(
      { ...deck, slides: proposal.afterSlides },
      `AI-правка: ${proposal.summary}`
    );
    setSelectedSlideIndex((prev) =>
      Math.max(0, Math.min(proposal.afterSlides.length - 1, prev))
    );
    setSelectedElementId(null);
    setEditingTextId(null);
    setPendingProposal(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-[var(--text-secondary)]">
        Загрузка редактора...
      </div>
    );
  }

  if (!deck || !currentSlide) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-xl font-semibold text-[var(--text-primary)]">
          Презентация не найдена
        </h1>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--text-primary)] text-white text-xs font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Вернуться к проектам
        </Link>
      </div>
    );
  }

  const allThemes = [...BUILTIN_THEMES, ...customStyles];
  const selectedElement =
    currentSlide.elements.find((e) => e.id === selectedElementId) ?? null;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] overflow-x-hidden">
      <EditorToolbar
        title={deck.title}
        canUndo={canUndo}
        canRedo={canRedo}
        saveStatus={saveStatus}
        onTitleChange={(nextTitle) => preview({ ...deck, title: nextTitle })}
        onTitleCommit={() => commit(deck, "Переименование презентации")}
        onUndo={() => {
          undo();
          setSelectedElementId(null);
          setEditingTextId(null);
        }}
        onRedo={() => {
          redo();
          setSelectedElementId(null);
          setEditingTextId(null);
        }}
        onAddElement={handleAddElement}
        onOpenAiPanel={() => {
          setInspectorTab("ai");
          setMobilePane("inspector");
        }}
        onOpenExport={() => setExportOpen(true)}
        onSave={() => void handleManualSave()}
        onPresent={() => setIsPresenting(true)}
      />

      {/* Мобильный переключатель областей */}
      <div className="lg:hidden border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 grid grid-cols-3 gap-1.5">
        {(
          [
            { id: "slides", label: `Слайды (${deck.slides.length})` },
            { id: "canvas", label: "Холст" },
            { id: "inspector", label: "Свойства" },
          ] as const
        ).map((pane) => (
          <button
            key={pane.id}
            type="button"
            onClick={() => setMobilePane(pane.id)}
            className={`py-1.5 rounded-lg text-xs font-semibold ${
              mobilePane === pane.id
                ? "bg-[var(--text-primary)] text-white"
                : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
            }`}
          >
            {pane.label}
          </button>
        ))}
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        <aside
          className={`lg:col-span-2 border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] lg:h-[calc(100vh-57px)] ${
            mobilePane === "slides" ? "block" : "hidden lg:block"
          }`}
        >
          <SlideSidebar
            slides={deck.slides}
            theme={deck.themeSnapshot}
            selectedIndex={safeSlideIndex}
            onSelect={(idx) => {
              setSelectedSlideIndex(idx);
              setSelectedElementId(null);
              setEditingTextId(null);
              setMobilePane("canvas");
            }}
            onAddSlide={handleAddSlide}
            onDuplicateSlide={handleDuplicateSlide}
            onMoveSlide={handleMoveSlide}
            onDeleteSlide={handleDeleteSlide}
          />
        </aside>

        <main
          className={`lg:col-span-7 p-4 sm:p-8 flex flex-col items-center justify-center bg-[var(--bg-canvas)] ${
            mobilePane === "canvas" ? "flex" : "hidden lg:flex"
          }`}
        >
          <div className="w-full max-w-4xl space-y-2.5">
            <EditableCanvas
              slide={currentSlide}
              theme={deck.themeSnapshot}
              slideIndex={safeSlideIndex}
              totalSlides={deck.slides.length}
              selectedElementId={selectedElementId}
              editingTextId={editingTextId}
              onSelectElement={setSelectedElementId}
              onStartEditText={setEditingTextId}
              onStopEditText={() => setEditingTextId(null)}
              onPreviewElement={handlePreviewElement}
              onCommitElementChange={handleCommitElementChange}
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)] px-1">
              <span>
                Двойной клик по тексту — редактирование · Перетаскивайте и тяните за углы
              </span>
              <span className="font-mono-code">
                Слайд {safeSlideIndex + 1} / {deck.slides.length} ·{" "}
                {currentSlide.layoutId}
              </span>
            </div>
          </div>
        </main>

        <aside
          className={`lg:col-span-3 border-l border-[var(--border-hairline)] bg-[var(--bg-surface)] lg:h-[calc(100vh-57px)] ${
            mobilePane === "inspector" ? "block" : "hidden lg:block"
          }`}
        >
          <InspectorPanel
            deck={deck}
            slideIndex={safeSlideIndex}
            slide={currentSlide}
            selectedElement={selectedElement}
            themes={allThemes}
            currentThemeId={deck.themeId}
            controlledTab={inspectorTab}
            aiProvider={aiProvider}
            groqModelName={aiModels.groq}
            geminiModelName={aiModels.gemini}
            onControlledTabChange={setInspectorTab}
            onAiProviderChange={setAiProvider}
            onAiProposalReady={(proposal) => setPendingProposal(proposal)}
            onUpdateElement={handleUpdateElementFromInspector}
            onDeleteElement={handleDeleteElement}
            onDuplicateElement={handleDuplicateElement}
            onChangeZOrder={handleChangeZOrder}
            onSwitchLayout={handleSwitchLayout}
            onUpdateSlideMeta={handleUpdateSlideMeta}
            onSwitchTheme={handleSwitchTheme}
          />
        </aside>
      </div>

      <AiDiffModal
        proposal={pendingProposal}
        theme={deck.themeSnapshot}
        onConfirm={handleConfirmAiProposal}
        onReject={() => setPendingProposal(null)}
      />

      <ExportModal
        open={exportOpen}
        presentation={deck}
        onClose={() => setExportOpen(false)}
      />

      {isPresenting ? (
        <FullscreenPlayer
          slides={deck.slides}
          theme={deck.themeSnapshot}
          initialIndex={safeSlideIndex}
          onClose={() => setIsPresenting(false)}
        />
      ) : null}
    </div>
  );
}
