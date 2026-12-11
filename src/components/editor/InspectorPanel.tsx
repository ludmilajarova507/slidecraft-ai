"use client";

import { useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  Copy,
  Italic,
  LayoutGrid,
  Palette,
  Plus,
  Sliders,
  Sparkles,
  Trash2,
  Underline,
  Upload,
} from "lucide-react";
import type {
  AiProviderId,
  ChartKind,
  DiagramVariant,
  FontFamilyId,
  Presentation,
  ShapeKind,
  Slide,
  SlideElement,
  SlideLayoutId,
  ThemeDesignTokens,
} from "@/lib/types";
import { LAYOUT_GALLERY } from "@/lib/layouts/templates";
import { AiCommandPanel } from "@/components/editor/AiCommandPanel";
import type { AiEditProposalPayload } from "@/components/editor/AiDiffModal";

export type InspectorTab = "element" | "layout" | "style" | "ai";

interface InspectorPanelProps {
  deck: Presentation;
  slideIndex: number;
  slide: Slide;
  selectedElement: SlideElement | null;
  themes: ThemeDesignTokens[];
  currentThemeId: string;
  controlledTab?: InspectorTab;
  aiProvider: AiProviderId;
  groqModelName?: string;
  geminiModelName?: string;
  onControlledTabChange?: (tab: InspectorTab) => void;
  onAiProviderChange: (provider: AiProviderId) => void;
  onAiProposalReady: (proposal: AiEditProposalPayload) => void;
  onUpdateElement: (nextElement: SlideElement, label: string) => void;
  onDeleteElement: (id: string) => void;
  onDuplicateElement: (id: string) => void;
  onChangeZOrder: (id: string, delta: -1 | 1) => void;
  onSwitchLayout: (layoutId: SlideLayoutId) => void;
  onUpdateSlideMeta: (patch: { backgroundColor?: string; notes?: string }) => void;
  onSwitchTheme: (theme: ThemeDesignTokens) => void;
}

const FONT_OPTIONS: FontFamilyId[] = [
  "Manrope",
  "Inter",
  "Playfair Display",
  "JetBrains Mono",
];

export function InspectorPanel({
  deck,
  slideIndex,
  slide,
  selectedElement,
  themes,
  currentThemeId,
  controlledTab,
  aiProvider,
  groqModelName,
  geminiModelName,
  onControlledTabChange,
  onAiProviderChange,
  onAiProposalReady,
  onUpdateElement,
  onDeleteElement,
  onDuplicateElement,
  onChangeZOrder,
  onSwitchLayout,
  onUpdateSlideMeta,
  onSwitchTheme,
}: InspectorPanelProps) {
  const [internalTab, setInternalTab] = useState<InspectorTab>("element");
  const tab = controlledTab ?? internalTab;
  const setTab = (next: InspectorTab) => {
    setInternalTab(next);
    onControlledTabChange?.(next);
  };

  const activeTab: InspectorTab =
    !selectedElement && tab === "element" ? "layout" : tab;

  const currentTheme =
    themes.find((t) => t.id === currentThemeId) ?? themes[0];

  const handleImageFile = (file: File | undefined) => {
    if (!file || !selectedElement || selectedElement.type !== "image") return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onUpdateElement(
          { ...selectedElement, src: reader.result, alt: file.name },
          "Загрузка изображения"
        );
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="h-full flex flex-col">
      <div className="p-2 border-b border-[var(--border-hairline)] grid grid-cols-4 gap-1 bg-[var(--bg-surface)]">
        {(
          [
            { id: "element", label: "Блок", icon: Sliders },
            { id: "layout", label: "Макет", icon: LayoutGrid },
            { id: "style", label: "Стиль", icon: Palette },
            { id: "ai", label: "AI", icon: Sparkles },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const isCurrent = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors ${
                isCurrent
                  ? "bg-[var(--text-primary)] text-white"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {activeTab === "element" ? (
          selectedElement ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-hairline)]">
                <span className="text-xs font-mono-code uppercase text-[var(--text-secondary)]">
                  {selectedElement.type}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onChangeZOrder(selectedElement.id, 1)}
                    title="На передний план"
                    className="p-1.5 rounded border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeZOrder(selectedElement.id, -1)}
                    title="На задний план"
                    className="p-1.5 rounded border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateElement(selectedElement.id)}
                    title="Дублировать элемент"
                    className="p-1.5 rounded border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteElement(selectedElement.id)}
                    data-testid="btn-delete-element"
                    title="Удалить элемент"
                    className="p-1.5 rounded border border-[var(--border-hairline)] text-[#c84b31] hover:bg-[#fdf2ef]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5 text-[11px]">
                {(
                  [
                    { k: "x", label: "X", val: selectedElement.x },
                    { k: "y", label: "Y", val: selectedElement.y },
                    { k: "w", label: "W", val: selectedElement.w },
                    { k: "h", label: "H", val: selectedElement.h },
                  ] as const
                ).map((coord) => (
                  <label key={coord.k} className="space-y-1">
                    <span className="text-[var(--text-muted)] font-mono-code">
                      {coord.label}
                    </span>
                    <input
                      type="number"
                      value={Math.round(coord.val)}
                      onChange={(e) => {
                        const num = Number(e.target.value) || 0;
                        const clamped =
                          coord.k === "w"
                            ? Math.max(40, num)
                            : coord.k === "h"
                              ? Math.max(24, num)
                              : num;
                        onUpdateElement(
                          { ...selectedElement, [coord.k]: clamped },
                          "Геометрия элемента"
                        );
                      }}
                      className="w-full px-2 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono-code text-[11px]"
                    />
                  </label>
                ))}
              </div>

              {selectedElement.type === "text" ? (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--text-secondary)]">
                        Размер шрифта
                      </span>
                      <span className="font-mono-code font-semibold">
                        {selectedElement.fontSize}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={12}
                      max={96}
                      value={selectedElement.fontSize}
                      data-testid="font-size-slider"
                      onChange={(e) =>
                        onUpdateElement(
                          {
                            ...selectedElement,
                            fontSize: Number(e.target.value),
                          },
                          "Размер шрифта"
                        )
                      }
                      className="w-full accent-[var(--accent-primary)]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-xs text-[var(--text-secondary)]">
                      Гарнитура и начертание
                    </span>
                    <select
                      value={
                        selectedElement.fontFamily ??
                        currentTheme.typography.bodyFont
                      }
                      onChange={(e) =>
                        onUpdateElement(
                          {
                            ...selectedElement,
                            fontFamily: e.target.value as FontFamilyId,
                          },
                          "Смена шрифта"
                        )
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs"
                    >
                      {FONT_OPTIONS.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center justify-between gap-1.5 pt-1">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateElement(
                              {
                                ...selectedElement,
                                fontWeight:
                                  selectedElement.fontWeight >= 700 ? 400 : 700,
                              },
                              "Жирный шрифт"
                            )
                          }
                          className={`p-1.5 rounded border ${
                            selectedElement.fontWeight >= 700
                              ? "bg-[var(--text-primary)] text-white border-[var(--text-primary)]"
                              : "border-[var(--border-hairline)]"
                          }`}
                        >
                          <Bold className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateElement(
                              {
                                ...selectedElement,
                                fontStyle:
                                  selectedElement.fontStyle === "italic"
                                    ? "normal"
                                    : "italic",
                              },
                              "Курсив"
                            )
                          }
                          className={`p-1.5 rounded border ${
                            selectedElement.fontStyle === "italic"
                              ? "bg-[var(--text-primary)] text-white border-[var(--text-primary)]"
                              : "border-[var(--border-hairline)]"
                          }`}
                        >
                          <Italic className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateElement(
                              {
                                ...selectedElement,
                                textDecoration:
                                  selectedElement.textDecoration === "underline"
                                    ? "none"
                                    : "underline",
                              },
                              "Подчёркивание"
                            )
                          }
                          className={`p-1.5 rounded border ${
                            selectedElement.textDecoration === "underline"
                              ? "bg-[var(--text-primary)] text-white border-[var(--text-primary)]"
                              : "border-[var(--border-hairline)]"
                          }`}
                        >
                          <Underline className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        {(
                          [
                            { id: "left", icon: AlignLeft },
                            { id: "center", icon: AlignCenter },
                            { id: "right", icon: AlignRight },
                          ] as const
                        ).map((al) => {
                          const Icon = al.icon;
                          return (
                            <button
                              key={al.id}
                              type="button"
                              onClick={() =>
                                onUpdateElement(
                                  { ...selectedElement, align: al.id },
                                  "Выравнивание текста"
                                )
                              }
                              className={`p-1.5 rounded border ${
                                selectedElement.align === al.id
                                  ? "bg-[var(--text-primary)] text-white border-[var(--text-primary)]"
                                  : "border-[var(--border-hairline)]"
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="space-y-1 text-xs">
                      <span className="text-[var(--text-secondary)]">
                        Цвет текста
                      </span>
                      <input
                        type="color"
                        value={selectedElement.color}
                        onChange={(e) =>
                          onUpdateElement(
                            { ...selectedElement, color: e.target.value },
                            "Цвет текста"
                          )
                        }
                        className="w-full h-8 rounded border border-[var(--border-hairline)] cursor-pointer"
                      />
                    </label>
                    <div className="space-y-1 text-xs">
                      <span className="text-[var(--text-secondary)]">
                        Интервал ({selectedElement.lineHeight.toFixed(2)})
                      </span>
                      <input
                        type="range"
                        min={1}
                        max={2}
                        step={0.05}
                        value={selectedElement.lineHeight}
                        onChange={(e) =>
                          onUpdateElement(
                            {
                              ...selectedElement,
                              lineHeight: Number(e.target.value),
                            },
                            "Межстрочный интервал"
                          )
                        }
                        className="w-full accent-[var(--accent-primary)] mt-2"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-xs text-[var(--text-secondary)]">
                      Текст блока
                    </span>
                    <textarea
                      rows={4}
                      value={selectedElement.content}
                      onChange={(e) =>
                        onUpdateElement(
                          { ...selectedElement, content: e.target.value },
                          "Редактирование текста"
                        )
                      }
                      className="w-full px-2.5 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs"
                    />
                  </div>
                </div>
              ) : null}

              {selectedElement.type === "image" ? (
                <div className="space-y-3 text-xs">
                  <label className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] cursor-pointer hover:border-[var(--accent-primary)]">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Загрузить файл изображения</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageFile(e.target.files?.[0])}
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[var(--text-secondary)]">URL изображения</span>
                    <input
                      type="text"
                      value={selectedElement.src}
                      onChange={(e) =>
                        onUpdateElement(
                          { ...selectedElement, src: e.target.value },
                          "Источник изображения"
                        )
                      }
                      className="w-full px-2.5 py-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs"
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateElement(
                          { ...selectedElement, fit: "cover" },
                          "Режим обрезки"
                        )
                      }
                      className={`py-1.5 rounded border font-medium ${
                        selectedElement.fit === "cover"
                          ? "bg-[var(--text-primary)] text-white"
                          : "border-[var(--border-hairline)]"
                      }`}
                    >
                      Заполнить
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateElement(
                          { ...selectedElement, fit: "contain" },
                          "Режим вписывания"
                        )
                      }
                      className={`py-1.5 rounded border font-medium ${
                        selectedElement.fit === "contain"
                          ? "bg-[var(--text-primary)] text-white"
                          : "border-[var(--border-hairline)]"
                      }`}
                    >
                      Вписать
                    </button>
                  </div>
                </div>
              ) : null}

              {selectedElement.type === "table" ? (
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateElement(
                          {
                            ...selectedElement,
                            rows: [
                              ...selectedElement.rows,
                              selectedElement.headers.map(() => "Значение"),
                            ],
                          },
                          "Добавление строки таблицы"
                        )
                      }
                      className="flex-1 py-1.5 rounded border border-[var(--border-strong)] font-medium hover:bg-[var(--bg-subtle)]"
                    >
                      + Строка
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateElement(
                          {
                            ...selectedElement,
                            headers: [
                              ...selectedElement.headers,
                              `Колонка ${selectedElement.headers.length + 1}`,
                            ],
                            rows: selectedElement.rows.map((r) => [...r, "—"]),
                          },
                          "Добавление столбца таблицы"
                        )
                      }
                      className="flex-1 py-1.5 rounded border border-[var(--border-strong)] font-medium hover:bg-[var(--bg-subtle)]"
                    >
                      + Столбец
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[var(--text-secondary)] font-medium">
                      Заголовки
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {selectedElement.headers.map((h, cIdx) => (
                        <input
                          key={`h-${cIdx}`}
                          type="text"
                          value={h}
                          onChange={(e) => {
                            const nextHeaders = [...selectedElement.headers];
                            nextHeaders[cIdx] = e.target.value;
                            onUpdateElement(
                              { ...selectedElement, headers: nextHeaders },
                              "Редактирование таблицы"
                            );
                          }}
                          className="px-2 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11px]"
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="text-[var(--text-secondary)] font-medium">
                      Строки ({selectedElement.rows.length})
                    </span>
                    {selectedElement.rows.map((row, rIdx) => (
                      <div
                        key={`row-${rIdx}`}
                        className="p-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] space-y-1"
                      >
                        <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                          <span>Строка {rIdx + 1}</span>
                          {selectedElement.rows.length > 1 ? (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateElement(
                                  {
                                    ...selectedElement,
                                    rows: selectedElement.rows.filter(
                                      (_, i) => i !== rIdx
                                    ),
                                  },
                                  "Удаление строки"
                                )
                              }
                              className="text-[#c84b31]"
                            >
                              Удалить
                            </button>
                          ) : null}
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                          {selectedElement.headers.map((_, cIdx) => (
                            <input
                              key={`cell-${rIdx}-${cIdx}`}
                              type="text"
                              value={row[cIdx] ?? ""}
                              onChange={(e) => {
                                const nextRows = selectedElement.rows.map(
                                  (r, ri) =>
                                    ri === rIdx
                                      ? r.map((cell, ci) =>
                                          ci === cIdx ? e.target.value : cell
                                        )
                                      : r
                                );
                                onUpdateElement(
                                  { ...selectedElement, rows: nextRows },
                                  "Редактирование ячейки"
                                );
                              }}
                              className="px-2 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px]"
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {selectedElement.type === "chart" ? (
                <div className="space-y-3 text-xs">
                  <label className="block space-y-1">
                    <span className="text-[var(--text-secondary)]">
                      Тип диаграммы
                    </span>
                    <select
                      value={selectedElement.chartType}
                      onChange={(e) =>
                        onUpdateElement(
                          {
                            ...selectedElement,
                            chartType: e.target.value as ChartKind,
                          },
                          "Тип диаграммы"
                        )
                      }
                      className="w-full px-2.5 py-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
                    >
                      <option value="bar">Столбчатая (Bar)</option>
                      <option value="line">Линейная (Line)</option>
                      <option value="pie">Круговая (Pie)</option>
                      <option value="donut">Кольцевая (Donut)</option>
                    </select>
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[var(--text-secondary)]">
                      Заголовок графика
                    </span>
                    <input
                      type="text"
                      value={selectedElement.title}
                      onChange={(e) =>
                        onUpdateElement(
                          { ...selectedElement, title: e.target.value },
                          "Заголовок диаграммы"
                        )
                      }
                      className="w-full px-2.5 py-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
                    />
                  </label>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--text-secondary)] font-medium">
                        Категории и данные
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateElement(
                            {
                              ...selectedElement,
                              labels: [
                                ...selectedElement.labels,
                                `П${selectedElement.labels.length + 1}`,
                              ],
                              series: selectedElement.series.map((s) => ({
                                ...s,
                                values: [...s.values, 25],
                              })),
                            },
                            "Добавление точки графика"
                          )
                        }
                        className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[var(--accent-primary)]"
                      >
                        <Plus className="w-3 h-3" /> Точка
                      </button>
                    </div>

                    {selectedElement.labels.map((lbl, lIdx) => (
                      <div
                        key={`chart-pt-${lIdx}`}
                        className="flex items-center gap-1.5"
                      >
                        <input
                          type="text"
                          value={lbl}
                          onChange={(e) => {
                            const nextLabels = [...selectedElement.labels];
                            nextLabels[lIdx] = e.target.value;
                            onUpdateElement(
                              { ...selectedElement, labels: nextLabels },
                              "Редактирование графика"
                            );
                          }}
                          className="w-20 px-2 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11px]"
                        />
                        {selectedElement.series.map((s, sIdx) => (
                          <input
                            key={`val-${sIdx}-${lIdx}`}
                            type="number"
                            value={s.values[lIdx] ?? 0}
                            onChange={(e) => {
                              const num = Number(e.target.value) || 0;
                              const nextSeries = selectedElement.series.map(
                                (ser, si) =>
                                  si === sIdx
                                    ? {
                                        ...ser,
                                        values: ser.values.map((v, vi) =>
                                          vi === lIdx ? num : v
                                        ),
                                      }
                                    : ser
                              );
                              onUpdateElement(
                                { ...selectedElement, series: nextSeries },
                                "Редактирование значений графика"
                              );
                            }}
                            className="flex-1 min-w-0 px-2 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono-code text-[11px]"
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {selectedElement.type === "diagram" ? (
                <div className="space-y-3 text-xs">
                  <label className="block space-y-1">
                    <span className="text-[var(--text-secondary)]">
                      Вид схемы
                    </span>
                    <select
                      value={selectedElement.variant}
                      onChange={(e) =>
                        onUpdateElement(
                          {
                            ...selectedElement,
                            variant: e.target.value as DiagramVariant,
                          },
                          "Вид схемы"
                        )
                      }
                      className="w-full px-2.5 py-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
                    >
                      <option value="process">Процесс</option>
                      <option value="timeline">Таймлайн</option>
                      <option value="hierarchy">Иерархия</option>
                    </select>
                  </label>

                  <div className="flex items-center justify-between">
                    <span className="text-[var(--text-secondary)] font-medium">
                      Узлы ({selectedElement.nodes.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateElement(
                          {
                            ...selectedElement,
                            nodes: [
                              ...selectedElement.nodes,
                              {
                                id: crypto.randomUUID(),
                                title: `Шаг ${selectedElement.nodes.length + 1}`,
                                description: "Описание этапа",
                              },
                            ],
                          },
                          "Добавление узла схемы"
                        )
                      }
                      className="text-[11px] font-semibold text-[var(--accent-primary)]"
                    >
                      + Узел
                    </button>
                  </div>

                  {selectedElement.nodes.map((node, nIdx) => (
                    <div
                      key={node.id}
                      className="p-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] space-y-1.5"
                    >
                      <input
                        type="text"
                        value={node.title}
                        onChange={(e) => {
                          const nextNodes = selectedElement.nodes.map((n, i) =>
                            i === nIdx ? { ...n, title: e.target.value } : n
                          );
                          onUpdateElement(
                            { ...selectedElement, nodes: nextNodes },
                            "Редактирование узла"
                          );
                        }}
                        className="w-full px-2 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-medium"
                      />
                      <input
                        type="text"
                        value={node.description ?? ""}
                        onChange={(e) => {
                          const nextNodes = selectedElement.nodes.map((n, i) =>
                            i === nIdx
                              ? { ...n, description: e.target.value }
                              : n
                          );
                          onUpdateElement(
                            { ...selectedElement, nodes: nextNodes },
                            "Редактирование узла"
                          );
                        }}
                        placeholder="Описание..."
                        className="w-full px-2 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px]"
                      />
                    </div>
                  ))}
                </div>
              ) : null}

              {selectedElement.type === "shape" ? (
                <div className="space-y-3 text-xs">
                  <label className="block space-y-1">
                    <span className="text-[var(--text-secondary)]">Форма</span>
                    <select
                      value={selectedElement.shapeType}
                      onChange={(e) =>
                        onUpdateElement(
                          {
                            ...selectedElement,
                            shapeType: e.target.value as ShapeKind,
                          },
                          "Форма фигуры"
                        )
                      }
                      className="w-full px-2.5 py-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
                    >
                      <option value="roundRect">Скруглённый прямоугольник</option>
                      <option value="rect">Прямоугольник</option>
                      <option value="ellipse">Круг / Эллипс</option>
                      <option value="line">Линия</option>
                    </select>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="text-[var(--text-secondary)]">Заливка</span>
                      <input
                        type="color"
                        value={
                          selectedElement.fill.startsWith("#")
                            ? selectedElement.fill
                            : "#ffffff"
                        }
                        onChange={(e) =>
                          onUpdateElement(
                            { ...selectedElement, fill: e.target.value },
                            "Цвет заливки"
                          )
                        }
                        className="w-full h-8 rounded border border-[var(--border-hairline)]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[var(--text-secondary)]">Рамка</span>
                      <input
                        type="color"
                        value={
                          selectedElement.stroke.startsWith("#")
                            ? selectedElement.stroke
                            : "#cccccc"
                        }
                        onChange={(e) =>
                          onUpdateElement(
                            { ...selectedElement, stroke: e.target.value },
                            "Цвет рамки"
                          )
                        }
                        className="w-full h-8 rounded border border-[var(--border-hairline)]"
                      />
                    </label>
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[var(--border-strong)] p-5 text-center text-xs text-[var(--text-secondary)]">
              Выберите любой элемент на слайде или добавьте новый с верхней панели.
            </div>
          )
        ) : null}

        {activeTab === "layout" ? (
          <div className="space-y-4">
            <div className="text-xs font-medium text-[var(--text-secondary)]">
              Галерея композиций (12 макетов)
            </div>
            <div className="grid grid-cols-1 gap-2">
              {LAYOUT_GALLERY.map((layout) => {
                const active = slide.layoutId === layout.id;
                return (
                  <button
                    key={layout.id}
                    type="button"
                    onClick={() => onSwitchLayout(layout.id)}
                    className={`text-left p-3 rounded-xl border transition-all ${
                      active
                        ? "border-[var(--text-primary)] bg-[var(--bg-canvas)] ring-1 ring-[var(--text-primary)]"
                        : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--text-primary)]">
                        {layout.name}
                      </span>
                      <span className="text-[10px] font-mono-code px-1.5 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                        {layout.category}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] mt-1">
                      {layout.description}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-[var(--border-hairline)] space-y-2 text-xs">
              <label className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">
                  Фон этого слайда
                </span>
                <input
                  type="color"
                  value={slide.backgroundColor ?? currentTheme.background}
                  onChange={(e) =>
                    onUpdateSlideMeta({ backgroundColor: e.target.value })
                  }
                  className="w-10 h-7 rounded border border-[var(--border-hairline)]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[var(--text-secondary)]">
                  Заметки докладчика
                </span>
                <textarea
                  rows={3}
                  value={slide.notes ?? ""}
                  onChange={(e) => onUpdateSlideMeta({ notes: e.target.value })}
                  placeholder="Тезисы для выступления..."
                  className="w-full px-2.5 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs"
                />
              </label>
            </div>
          </div>
        ) : null}

        {activeTab === "style" ? (
          <div className="space-y-2.5">
            {themes.map((theme) => {
              const active = theme.id === currentThemeId;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onSwitchTheme(theme)}
                  className={`w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                    active
                      ? "border-[var(--text-primary)] bg-[var(--bg-canvas)]"
                      : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {theme.name}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] truncate">
                      {theme.typography.headingFont} + {theme.typography.bodyFont}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span
                      className="w-3.5 h-3.5 rounded-xs border"
                      style={{
                        backgroundColor: theme.background,
                        borderColor: theme.border,
                      }}
                    />
                    <span
                      className="w-3.5 h-3.5 rounded-xs"
                      style={{ backgroundColor: theme.accent }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        ) : null}

        {activeTab === "ai" ? (
          <AiCommandPanel
            deck={deck}
            slideIndex={slideIndex}
            selectedElement={selectedElement}
            provider={aiProvider}
            groqModelName={groqModelName}
            geminiModelName={geminiModelName}
            onProviderChange={onAiProviderChange}
            onProposalReady={onAiProposalReady}
          />
        ) : null}
      </div>
    </div>
  );
}
