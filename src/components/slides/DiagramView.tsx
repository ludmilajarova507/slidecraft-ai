import { ArrowRight } from "lucide-react";
import type { DiagramElement, ThemeDesignTokens } from "@/lib/types";

interface DiagramViewProps {
  element: DiagramElement;
  theme: ThemeDesignTokens;
}

export function DiagramView({ element, theme }: DiagramViewProps) {
  const nodes = element.nodes;
  const accent = element.accentColor || theme.accent;
  const boxShadow =
    theme.shadowStyle === "brutal"
      ? `4px 4px 0px ${theme.border}`
      : theme.shadowStyle === "soft"
        ? "0 6px 20px rgba(20, 20, 19, 0.06)"
        : "none";

  if (element.variant === "timeline") {
    return (
      <div
        className="w-full h-full flex flex-col justify-center px-2"
        style={{ fontFamily: theme.typography.bodyFont }}
      >
        <div className="relative flex items-stretch justify-between gap-4">
          <div
            className="absolute left-6 right-6 top-6 h-[2px]"
            style={{ backgroundColor: theme.border }}
          />
          {nodes.map((node, idx) => (
            <div
              key={node.id}
              className="relative flex-1 flex flex-col items-start pt-1"
            >
              <div
                className="relative z-10 h-10 w-10 rounded-full flex items-center justify-center text-sm font-bold mb-4"
                style={{
                  backgroundColor: accent,
                  color: "#FFFFFF",
                  fontFamily: theme.typography.monoFont,
                }}
              >
                0{idx + 1}
              </div>
              <div
                className="w-full flex-1 p-4 slide-text-safe"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  borderWidth: `${theme.borderWidth}px`,
                  borderStyle: "solid",
                  borderRadius: `${theme.borderRadius}px`,
                  boxShadow,
                }}
              >
                <div
                  className="font-semibold text-base mb-1.5"
                  style={{
                    color: theme.textPrimary,
                    fontFamily: theme.typography.headingFont,
                  }}
                >
                  {node.title}
                </div>
                {node.description ? (
                  <p
                    className="text-sm leading-relaxed"
                    style={{ color: theme.textSecondary }}
                  >
                    {node.description}
                  </p>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (element.variant === "hierarchy") {
    const [root, ...children] = nodes;
    return (
      <div
        className="w-full h-full flex flex-col justify-between gap-6"
        style={{ fontFamily: theme.typography.bodyFont }}
      >
        {root ? (
          <div className="flex justify-center">
            <div
              className="px-6 py-4 max-w-md w-full text-center slide-text-safe"
              style={{
                backgroundColor: accent,
                color: "#FFFFFF",
                borderRadius: `${theme.borderRadius}px`,
                boxShadow,
              }}
            >
              <div
                className="font-bold text-lg"
                style={{ fontFamily: theme.typography.headingFont }}
              >
                {root.title}
              </div>
              {root.description ? (
                <div className="text-sm opacity-90 mt-1">{root.description}</div>
              ) : null}
            </div>
          </div>
        ) : null}

        {children.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-1">
            {children.map((node) => (
              <div
                key={node.id}
                className="p-4 flex flex-col justify-center slide-text-safe"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  borderWidth: `${theme.borderWidth}px`,
                  borderStyle: "solid",
                  borderRadius: `${theme.borderRadius}px`,
                  boxShadow,
                }}
              >
                <div
                  className="font-semibold text-base mb-1"
                  style={{
                    color: theme.textPrimary,
                    fontFamily: theme.typography.headingFont,
                  }}
                >
                  {node.title}
                </div>
                {node.description ? (
                  <p
                    className="text-sm leading-relaxed"
                    style={{ color: theme.textSecondary }}
                  >
                    {node.description}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div
      className="w-full h-full flex items-stretch gap-2"
      style={{ fontFamily: theme.typography.bodyFont }}
    >
      {nodes.map((node, idx) => (
        <div key={node.id} className="flex-1 flex items-center gap-2 min-w-0">
          <div
            className="flex-1 h-full p-5 flex flex-col justify-between slide-text-safe"
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.border,
              borderWidth: `${theme.borderWidth}px`,
              borderStyle: "solid",
              borderRadius: `${theme.borderRadius}px`,
              boxShadow,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-xs font-semibold px-2 py-0.5 rounded"
                style={{
                  backgroundColor: theme.accentMuted,
                  color: accent,
                  fontFamily: theme.typography.monoFont,
                }}
              >
                ШАГ 0{idx + 1}
              </span>
            </div>

            <div className="my-auto py-3">
              <div
                className="text-lg font-bold mb-2 leading-snug"
                style={{
                  color: theme.textPrimary,
                  fontFamily: theme.typography.headingFont,
                }}
              >
                {node.title}
              </div>
              {node.description ? (
                <p
                  className="text-sm leading-relaxed"
                  style={{ color: theme.textSecondary }}
                >
                  {node.description}
                </p>
              ) : null}
            </div>

            <div
              className="h-1 w-12 rounded-full"
              style={{ backgroundColor: accent }}
            />
          </div>

          {idx < nodes.length - 1 ? (
            <ArrowRight
              className="w-5 h-5 shrink-0"
              style={{ color: accent }}
            />
          ) : null}
        </div>
      ))}
    </div>
  );
}
