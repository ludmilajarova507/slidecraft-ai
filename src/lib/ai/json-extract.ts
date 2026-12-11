import { z } from "zod";

export function extractJsonString(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error("Пустой ответ от LLM");
  }

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  const firstObj = candidate.indexOf("{");
  const firstArr = candidate.indexOf("[");
  let start = -1;
  let openChar = "{";
  let closeChar = "}";

  if (firstObj !== -1 && (firstArr === -1 || firstObj < firstArr)) {
    start = firstObj;
    openChar = "{";
    closeChar = "}";
  } else if (firstArr !== -1) {
    start = firstArr;
    openChar = "[";
    closeChar = "]";
  }

  if (start === -1) {
    throw new Error("В ответе модели не найден JSON-объект или массив");
  }

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < candidate.length; i++) {
    const ch = candidate[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === "\\") {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;

    if (ch === openChar) {
      depth++;
    } else if (ch === closeChar) {
      depth--;
      if (depth === 0) {
        return candidate.slice(start, i + 1);
      }
    }
  }

  return candidate.slice(start);
}

export function parseWithSchema<T>(raw: string, schema: z.ZodType<T>): T {
  const jsonText = extractJsonString(raw);
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Ошибка разбора JSON от модели: ${msg}`);
  }

  const result = schema.safeParse(parsed);
  if (!result.success) {
    const issues = result.error.issues
      .slice(0, 4)
      .map((i) => `${i.path.join(".") || "root"}: ${i.message}`)
      .join("; ");
    throw new Error(`Ответ модели не соответствует схеме: ${issues}`);
  }
  return result.data;
}
