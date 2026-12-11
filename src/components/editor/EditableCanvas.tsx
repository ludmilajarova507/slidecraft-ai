"use client";

import { useEffect, useRef, useState } from "react";
import type {
  Slide,
  SlideElement,
  TextElement,
  ThemeDesignTokens,
} from "@/lib/types";
import { ChartView } from "@/components/slides/ChartView";
import { DiagramView } from "@/components/slides/DiagramView";
import { SlideDecor } from "@/components/slides/SlideDecor";
import { TableView } from "@/components/slides/TableView";

const LOGICAL_W = 1280;
const LOGICAL_H = 720;

type ResizeHandle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";

interface InteractionSession {
  mode: "drag" | "resize";
  handle?: ResizeHandle;
  elementId: string;
  startClientX: number;
  startClientY: number;
  baseElement: SlideElement;
  latestElement: SlideElement;
}

interface SnapGuides {
  x: number | null;
  y: number | null;
}

interface EditableCanvasProps {
  slide: Slide;
  theme: ThemeDesignTokens;
  slideIndex: number;
  totalSlides: number;
  selectedElementId: string | null;
  editingTextId: string | null;
  onSelectElement: (id: string | null) => void;
  onStartEditText: (id: string) => void;
  onStopEditText: () => void;
  onPreviewElement: (element: SlideElement) => void;
  onCommitElementChange: (
    baseElement: SlideElement,
    nextElement: SlideElement,
    label: string
  ) => void;
}

const HANDLES: Array<{
  id: ResizeHandle;
  style: React.CSSProperties;
  cursor: string;
}> = [
  { id: "nw", style: { top: -5, left: -5 }, cursor: "nwse-resize" },
  {
    id: "n",
    style: { top: -5, left: "50%", transform: "translateX(-50%)" },
    cursor: "ns-resize",
  },
  { id: "ne", style: { top: -5, right: -5 }, cursor: "nesw-resize" },
  {
    id: "e",
    style: { top: "50%", right: -5, transform: "translateY(-50%)" },
    cursor: "ew-resize",
  },
  { id: "se", style: { bottom: -5, right: -5 }, cursor: "nwse-resize" },
  {
    id: "s",
    style: { bottom: -5, left: "50%", transform: "translateX(-50%)" },
    cursor: "ns-resize",
  },
  { id: "sw", style: { bottom: -5, left: -5 }, cursor: "nesw-resize" },
  {
    id: "w",
    style: { top: "50%", left: -5, transform: "translateY(-50%)" },
    cursor: "ew-resize",
  },
];

function snapPosition(
  rawX: number,
  rawY: number,
  w: number,
  h: number
): { x: number; y: number; guides: SnapGuides } {
  const threshold = 8;
  let x = Math.round(Math.max(-w + 40, Math.min(LOGICAL_W - 40, rawX)));
  let y = Math.round(Math.max(-h + 24, Math.min(LOGICAL_H - 24, rawY)));
  let guideX: number | null = null;
  let guideY: number | null = null;

  const xTargets = [84, 640 - w / 2, 1196 - w];
  const xGuideCoords = [84, 640, 1196];
  for (let i = 0; i < xTargets.length; i++) {
    if (Math.abs(x - xTargets[i]) <= threshold) {
      x = Math.round(xTargets[i]);
      guideX = xGuideCoords[i];
      break;
    }
  }

  const yTargets = [64, 360 - h / 2, 656 - h];
  const yGuideCoords = [64, 360, 656];
  for (let i = 0; i < yTargets.length; i++) {
    if (Math.abs(y - yTargets[i]) <= threshold) {
      y = Math.round(yTargets[i]);
      guideY = yGuideCoords[i];
      break;
    }
  }

  return { x, y, guides: { x: guideX, y: guideY } };
}

function renderStaticContent(
  el: SlideElement,
  theme: ThemeDesignTokens
) {
  if (el.type === "shape") {
    if (el.shapeType === "line") {
      return (
        <div
          className="w-full h-0"
          style={{
            borderTop: `${Math.max(1, el.strokeWidth)}px solid ${el.stroke}`,
          }}
        />
      );
    }

    const boxShadow =
      theme.shadowStyle === "brutal"
        ? `5px 5px 0px ${theme.border}`
        : theme.shadowStyle === "soft"
          ? "0 10px 28px rgba(20, 20, 19, 0.06)"
          : "none";

    return (
      <div
        className="w-full h-full"
        style={{
          backgroundColor: el.fill,
          borderColor: el.stroke,
          borderWidth: `${el.strokeWidth}px`,
          borderStyle: el.strokeWidth > 0 ? "solid" : "none",
          borderRadius:
            el.shapeType === "ellipse"
              ? "9999px"
              : el.shapeType === "roundRect"
                ? `${theme.borderRadius}px`
                : "0px",
          boxShadow,
        }}
      />
    );
  }

  if (el.type === "text") {
    return (
      <div
        className="w-full h-full whitespace-pre-wrap slide-text-safe"
        style={{
          fontSize: `${el.fontSize}px`,
          fontFamily: el.fontFamily ?? theme.typography.bodyFont,
          fontWeight: el.fontWeight,
          fontStyle: el.fontStyle ?? "normal",
          textDecoration: el.textDecoration ?? "none",
          color: el.color,
          backgroundColor: el.backgroundColor,
          textAlign: el.align,
          lineHeight: el.lineHeight,
          letterSpacing:
            el.role === "title" ? theme.typography.letterSpacing : undefined,
        }}
      >
        {el.content}
      </div>
    );
  }

  if (el.type === "image") {
    return (
      <div
        className="w-full h-full overflow-hidden"
        style={{
          borderRadius: `${el.borderRadius ?? theme.borderRadius}px`,
          border: `${theme.borderWidth}px solid ${theme.border}`,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={el.src}
          alt={el.alt}
          draggable={false}
          className="w-full h-full pointer-events-none"
          style={{ objectFit: el.fit }}
        />
      </div>
    );
  }

  if (el.type === "table") {
    return <TableView element={el} theme={theme} />;
  }

  if (el.type === "chart") {
    return <ChartView element={el} theme={theme} interactive />;
  }

  if (el.type === "diagram") {
    return <DiagramView element={el} theme={theme} />;
  }

  return null;
}

export function EditableCanvas({
  slide,
  theme,
  slideIndex,
  totalSlides,
  selectedElementId,
  editingTextId,
  onSelectElement,
  onStartEditText,
  onStopEditText,
  onPreviewElement,
  onCommitElementChange,
}: EditableCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0.65);
  const [session, setSession] = useState<InteractionSession | null>(null);
  const [guides, setGuides] = useState<SnapGuides>({ x: null, y: null });
  const [textEditBase, setTextEditBase] = useState<TextElement | null>(null);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const update = () => {
      if (node.clientWidth > 0) {
        setScale(node.clientWidth / LOGICAL_W);
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(node);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!session) return;

    const handleMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - session.startClientX) / scale;
      const dy = (ev.clientY - session.startClientY) / scale;
      const base = session.baseElement;

      let nextElement: SlideElement;
      if (session.mode === "drag") {
        const snapped = snapPosition(base.x + dx, base.y + dy, base.w, base.h);
        setGuides(snapped.guides);
        nextElement = {
          ...base,
          x: snapped.x,
          y: snapped.y,
        };
      } else {
        const handle = session.handle ?? "se";
        let nx = base.x;
        let ny = base.y;
        let nw = base.w;
        let nh = base.h;

        if (handle.includes("e")) nw = Math.max(48, Math.round(base.w + dx));
        if (handle.includes("s")) nh = Math.max(28, Math.round(base.h + dy));
        if (handle.includes("w")) {
          const candW = Math.max(48, Math.round(base.w - dx));
          nx = Math.round(base.x + (base.w - candW));
          nw = candW;
        }
        if (handle.includes("n")) {
          const candH = Math.max(28, Math.round(base.h - dy));
          ny = Math.round(base.y + (base.h - candH));
          nh = candH;
        }

        nextElement = {
          ...base,
          x: nx,
          y: ny,
          w: nw,
          h: nh,
        };
      }

      session.latestElement = nextElement;
      onPreviewElement(nextElement);
    };

    const handleUp = () => {
      const base = session.baseElement;
      const fin = session.latestElement;
      const changed =
        base.x !== fin.x ||
        base.y !== fin.y ||
        base.w !== fin.w ||
        base.h !== fin.h;

      if (changed) {
        onCommitElementChange(
          base,
          fin,
          session.mode === "drag" ? "Перемещение элемента" : "Изменение размера"
        );
      }

      setSession(null);
      setGuides({ x: null, y: null });
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };
  }, [session, scale, onPreviewElement, onCommitElementChange]);

  const sorted = [...slide.elements].sort((a, b) => a.zIndex - b.zIndex);

  return (
    <div
      ref={containerRef}
      data-testid="editor-canvas"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) {
          onSelectElement(null);
          onStopEditText();
        }
      }}
      className="relative w-full aspect-[16/9] rounded-xl overflow-hidden border border-[var(--border-strong)] shadow-lg select-none"
      style={{
        backgroundColor: slide.backgroundColor ?? theme.background,
      }}
    >
      <div
        className="absolute top-0 left-0 origin-top-left"
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) {
            onSelectElement(null);
            onStopEditText();
          }
        }}
        style={{
          width: `${LOGICAL_W}px`,
          height: `${LOGICAL_H}px`,
          transform: `scale(${scale})`,
          backgroundColor: slide.backgroundColor ?? theme.background,
          color: theme.textPrimary,
        }}
      >
        <SlideDecor
          theme={theme}
          slideIndex={slideIndex}
          totalSlides={totalSlides}
        />

        {guides.x !== null ? (
          <div
            className="absolute top-0 bottom-0 w-[1.5px] pointer-events-none z-40"
            style={{ left: `${guides.x}px`, backgroundColor: "#C84B31" }}
          />
        ) : null}
        {guides.y !== null ? (
          <div
            className="absolute left-0 right-0 h-[1.5px] pointer-events-none z-40"
            style={{ top: `${guides.y}px`, backgroundColor: "#C84B31" }}
          />
        ) : null}

        {sorted.map((el) => {
          const isSelected = el.id === selectedElementId;
          const isEditing = el.id === editingTextId && el.type === "text";

          return (
            <div
              key={el.id}
              data-testid={`canvas-element-${el.id}`}
              data-element-type={el.type}
              onPointerDown={(e) => {
                e.stopPropagation();
                onSelectElement(el.id);
                if (isEditing) return;

                if (editingTextId && editingTextId !== el.id) {
                  onStopEditText();
                }

                const cloned = structuredClone(el);
                setSession({
                  mode: "drag",
                  elementId: el.id,
                  startClientX: e.clientX,
                  startClientY: e.clientY,
                  baseElement: cloned,
                  latestElement: cloned,
                });
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                if (el.type === "text") {
                  setTextEditBase(structuredClone(el));
                  onStartEditText(el.id);
                }
              }}
              style={{
                position: "absolute",
                left: `${el.x}px`,
                top: `${el.y}px`,
                width: `${el.w}px`,
                height: `${el.h}px`,
                zIndex: isSelected ? el.zIndex + 50 : el.zIndex,
                cursor: isEditing ? "text" : "move",
                outline: isSelected ? "2px solid #2563EB" : undefined,
                outlineOffset: isSelected ? "2px" : undefined,
              }}
            >
              {isEditing && el.type === "text" ? (
                <textarea
                  value={el.content}
                  autoFocus
                  data-testid="inline-text-editor"
                  onPointerDown={(e) => e.stopPropagation()}
                  onChange={(e) => {
                    onPreviewElement({
                      ...el,
                      content: e.target.value,
                    });
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      e.currentTarget.blur();
                    }
                  }}
                  onBlur={() => {
                    if (
                      textEditBase &&
                      textEditBase.id === el.id &&
                      textEditBase.content !== el.content
                    ) {
                      onCommitElementChange(
                        textEditBase,
                        el,
                        "Редактирование текста"
                      );
                    }
                    setTextEditBase(null);
                    onStopEditText();
                  }}
                  className="w-full h-full resize-none bg-transparent focus:outline-none p-0 m-0 border-0 slide-text-safe"
                  style={{
                    fontSize: `${el.fontSize}px`,
                    fontFamily: el.fontFamily ?? theme.typography.bodyFont,
                    fontWeight: el.fontWeight,
                    fontStyle: el.fontStyle ?? "normal",
                    textDecoration: el.textDecoration ?? "none",
                    color: el.color,
                    backgroundColor: el.backgroundColor,
                    textAlign: el.align,
                    lineHeight: el.lineHeight,
                  }}
                />
              ) : (
                renderStaticContent(el, theme)
              )}

              {isSelected && !isEditing
                ? HANDLES.map((h) => (
                    <div
                      key={h.id}
                      data-testid={`resize-handle-${h.id}`}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        const cloned = structuredClone(el);
                        setSession({
                          mode: "resize",
                          handle: h.id,
                          elementId: el.id,
                          startClientX: e.clientX,
                          startClientY: e.clientY,
                          baseElement: cloned,
                          latestElement: cloned,
                        });
                      }}
                      style={{
                        position: "absolute",
                        width: "10px",
                        height: "10px",
                        backgroundColor: "#FFFFFF",
                        border: "2px solid #2563EB",
                        borderRadius: "2px",
                        cursor: h.cursor,
                        zIndex: 60,
                        ...h.style,
                      }}
                    />
                  ))
                : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
