"use client";

import { useEffect, useRef, useState } from "react";
import type { Slide, SlideElement, ThemeDesignTokens } from "@/lib/types";
import { ChartView } from "@/components/slides/ChartView";
import { DiagramView } from "@/components/slides/DiagramView";
import { SlideDecor } from "@/components/slides/SlideDecor";
import { TableView } from "@/components/slides/TableView";

interface SlideRendererProps {
  slide: Slide;
  theme: ThemeDesignTokens;
  slideIndex?: number;
  totalSlides?: number;
  interactive?: boolean;
  className?: string;
}

const LOGICAL_W = 1280;
const LOGICAL_H = 720;

function renderElement(
  el: SlideElement,
  theme: ThemeDesignTokens,
  interactive: boolean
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
          className="w-full h-full"
          style={{ objectFit: el.fit }}
        />
      </div>
    );
  }

  if (el.type === "table") {
    return <TableView element={el} theme={theme} />;
  }

  if (el.type === "chart") {
    return (
      <ChartView element={el} theme={theme} interactive={interactive} />
    );
  }

  if (el.type === "diagram") {
    return <DiagramView element={el} theme={theme} />;
  }

  return null;
}

export function SlideRenderer({
  slide,
  theme,
  slideIndex = 0,
  totalSlides = 1,
  interactive = false,
  className = "",
}: SlideRendererProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0.5);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    const updateScale = () => {
      const width = node.clientWidth;
      if (width > 0) {
        setScale(width / LOGICAL_W);
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(node);

    return () => observer.disconnect();
  }, []);

  const sortedElements = [...slide.elements].sort(
    (a, b) => a.zIndex - b.zIndex
  );

  return (
    <div
      ref={containerRef}
      className={`relative w-full aspect-[16/9] overflow-hidden select-none ${className}`}
      style={{
        backgroundColor: slide.backgroundColor ?? theme.background,
      }}
    >
      <div
        className="absolute top-0 left-0 origin-top-left"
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

        {sortedElements.map((el) => (
          <div
            key={el.id}
            style={{
              position: "absolute",
              left: `${el.x}px`,
              top: `${el.y}px`,
              width: `${el.w}px`,
              height: `${el.h}px`,
              zIndex: el.zIndex,
              transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
            }}
          >
            {renderElement(el, theme, interactive)}
          </div>
        ))}
      </div>
    </div>
  );
}
