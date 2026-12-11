"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import type { Slide, ThemeDesignTokens } from "@/lib/types";
import { SlideRenderer } from "@/components/slides/SlideRenderer";

interface FullscreenPlayerProps {
  slides: Slide[];
  theme: ThemeDesignTokens;
  initialIndex: number;
  onClose: () => void;
}

export function FullscreenPlayer({
  slides,
  theme,
  initialIndex,
  onClose,
}: FullscreenPlayerProps) {
  const [index, setIndex] = useState(
    Math.max(0, Math.min(slides.length - 1, initialIndex))
  );
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter") {
        e.preventDefault();
        setIndex((i) => Math.min(slides.length - 1, i + 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setIndex((i) => Math.max(0, i - 1));
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [slides.length, onClose]);

  const current = slides[index] ?? slides[0];

  const handleBrowserFullscreen = () => {
    const el = rootRef.current;
    if (!el) return;
    if (!document.fullscreenElement && el.requestFullscreen) {
      void el.requestFullscreen().catch(() => {});
    } else if (document.fullscreenElement && document.exitFullscreen) {
      void document.exitFullscreen().catch(() => {});
    }
  };

  return (
    <div
      ref={rootRef}
      data-testid="fullscreen-player"
      className="fixed inset-0 z-50 bg-[#0b0c0e] flex flex-col items-center justify-center p-4 sm:p-8"
    >
      <div className="w-full max-w-6xl">
        <AnimatePresence mode="wait">
          {current ? (
            <motion.div
              key={current.id}
              initial={{ opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.985 }}
              transition={{ duration: 0.2 }}
              className="rounded-xl overflow-hidden shadow-2xl border border-white/10"
            >
              <SlideRenderer
                slide={current}
                theme={theme}
                slideIndex={index}
                totalSlides={slides.length}
                interactive
              />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <div className="mt-5 flex items-center gap-3 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md text-white text-xs">
        <button
          type="button"
          disabled={index === 0}
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          aria-label="Предыдущий слайд"
          className="p-1.5 rounded-full hover:bg-white/15 disabled:opacity-35"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="font-mono-code px-2">
          {index + 1} / {slides.length}
        </span>
        <button
          type="button"
          disabled={index === slides.length - 1}
          onClick={() => setIndex((i) => Math.min(slides.length - 1, i + 1))}
          aria-label="Следующий слайд"
          className="p-1.5 rounded-full hover:bg-white/15 disabled:opacity-35"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        <div className="w-px h-4 bg-white/20 mx-1" />
        <button
          type="button"
          onClick={handleBrowserFullscreen}
          title="На весь экран браузера"
          className="p-1.5 rounded-full hover:bg-white/15"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onClose}
          data-testid="btn-exit-fullscreen"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 font-medium"
        >
          <X className="w-3.5 h-3.5" />
          Выйти
        </button>
      </div>
    </div>
  );
}
