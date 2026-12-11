import type { TableElement, ThemeDesignTokens } from "@/lib/types";

interface TableViewProps {
  element: TableElement;
  theme: ThemeDesignTokens;
}

export function TableView({ element, theme }: TableViewProps) {
  const boxShadow =
    theme.shadowStyle === "brutal"
      ? `4px 4px 0px ${theme.border}`
      : theme.shadowStyle === "soft"
        ? "0 8px 24px rgba(20, 20, 19, 0.06)"
        : "none";

  return (
    <div
      className="w-full h-full overflow-hidden flex flex-col"
      style={{
        borderRadius: `${theme.borderRadius}px`,
        borderColor: element.borderColor || theme.border,
        borderWidth: `${theme.borderWidth}px`,
        borderStyle: "solid",
        boxShadow,
        backgroundColor: element.cellBg || theme.surface,
        fontFamily: theme.typography.bodyFont,
      }}
    >
      <table className="w-full h-full border-collapse table-fixed">
        <thead>
          <tr>
            {element.headers.map((header, idx) => (
              <th
                key={`th-${idx}`}
                className="text-left font-semibold px-4 py-3 slide-text-safe align-middle"
                style={{
                  backgroundColor: element.headerBg || theme.accent,
                  color: element.headerColor || "#FFFFFF",
                  fontSize: `${element.fontSize}px`,
                  borderBottom: `${theme.borderWidth}px solid ${element.borderColor || theme.border}`,
                  borderRight:
                    idx < element.headers.length - 1
                      ? `1px solid ${element.borderColor || theme.border}`
                      : undefined,
                }}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {element.rows.map((row, rIdx) => (
            <tr key={`tr-${rIdx}`}>
              {element.headers.map((_, cIdx) => {
                const cell = row[cIdx] ?? "";
                const isAlt = rIdx % 2 === 1;
                return (
                  <td
                    key={`td-${rIdx}-${cIdx}`}
                    className="px-4 py-2.5 slide-text-safe align-middle"
                    style={{
                      backgroundColor: isAlt
                        ? theme.surfaceAlt
                        : element.cellBg || theme.surface,
                      color: element.cellColor || theme.textPrimary,
                      fontSize: `${Math.max(13, element.fontSize - 1)}px`,
                      fontWeight: cIdx === 0 ? 600 : 400,
                      borderBottom:
                        rIdx < element.rows.length - 1
                          ? `1px solid ${element.borderColor || theme.border}`
                          : undefined,
                      borderRight:
                        cIdx < element.headers.length - 1
                          ? `1px solid ${element.borderColor || theme.border}`
                          : undefined,
                    }}
                  >
                    {cell}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
