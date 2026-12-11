import type { ThemeDesignTokens } from "@/lib/types";

interface SlideDecorProps {
  theme: ThemeDesignTokens;
  slideIndex: number;
  totalSlides: number;
}

export function SlideDecor({
  theme,
  slideIndex,
  totalSlides,
}: SlideDecorProps) {
  const numLabel = `${String(slideIndex + 1).padStart(2, "0")} / ${String(totalSlides).padStart(2, "0")}`;

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {theme.decorStyle === "editorial-lines" ? (
        <>
          <div
            className="absolute left-[84px] right-[84px] top-[38px] h-[1px]"
            style={{ backgroundColor: theme.border }}
          />
          <div
            className="absolute left-[84px] top-[34px] w-16 h-[3px]"
            style={{ backgroundColor: theme.accent }}
          />
          <div
            className="absolute left-[84px] right-[84px] bottom-[38px] h-[1px]"
            style={{ backgroundColor: theme.border }}
          />
        </>
      ) : null}

      {theme.decorStyle === "grid-tech" ? (
        <svg
          className="absolute inset-0 w-full h-full opacity-35"
          viewBox="0 0 1280 720"
          aria-hidden="true"
        >
          <defs>
            <pattern
              id={`tech-grid-${theme.id}`}
              width="64"
              height="64"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 64 0 L 0 0 0 64"
                fill="none"
                stroke={theme.border}
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect
            width="1280"
            height="720"
            fill={`url(#tech-grid-${theme.id})`}
          />
          <rect x="84" y="34" width="24" height="3" fill={theme.accent} />
        </svg>
      ) : null}

      {theme.decorStyle === "serif-ornament" ? (
        <>
          <div
            className="absolute inset-[28px] border"
            style={{ borderColor: theme.border }}
          />
          <div
            className="absolute left-[84px] top-[28px] w-20 h-[3px]"
            style={{ backgroundColor: theme.accent }}
          />
        </>
      ) : null}

      {theme.decorStyle === "brutal-blocks" ? (
        <>
          <div
            className="absolute top-[24px] left-[84px] w-28 h-[8px]"
            style={{ backgroundColor: theme.accent }}
          />
          <div
            className="absolute top-[24px] left-[204px] w-8 h-[8px]"
            style={{ backgroundColor: "#FFD166" }}
          />
          <div
            className="absolute bottom-[28px] left-[84px] right-[84px] h-[3px]"
            style={{ backgroundColor: theme.border }}
          />
        </>
      ) : null}

      {theme.decorStyle === "organic-pill" ? (
        <svg
          className="absolute inset-0 w-full h-full"
          viewBox="0 0 1280 720"
          aria-hidden="true"
        >
          <circle
            cx="1210"
            cy="80"
            r="150"
            fill={theme.accentMuted}
            opacity="0.55"
          />
          <circle
            cx="70"
            cy="680"
            r="110"
            fill={theme.surfaceAlt}
            opacity="0.7"
          />
        </svg>
      ) : null}

      <div
        className="absolute right-[84px] bottom-[14px] text-[12px] font-medium"
        style={{
          color: theme.textSecondary,
          fontFamily: theme.typography.monoFont,
        }}
      >
        {numLabel}
      </div>
    </div>
  );
}
