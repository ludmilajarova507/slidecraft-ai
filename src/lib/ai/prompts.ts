import type { AiEditScope, ProcessingMode } from "@/lib/types";

export interface GenerateDeckPromptInput {
  prompt: string;
  sourceText?: string;
  slideCount: number;
  mode: ProcessingMode;
  themeName: string;
  language?: string;
}

const SLIDE_BLUEPRINT_GUIDE = `Доступные layoutId и их обязательные поля:
- "title-hero": title, subtitle, eyebrow
- "section-divider": eyebrow, title, subtitle
- "two-columns": title, columns (ровно 2 объекта {heading, body})
- "three-columns": title, columns (ровно 3 объекта {heading, body})
- "quote-spotlight": eyebrow, quote ({text, author})
- "big-numbers": title, metrics (2 или 3 объекта {value, label})
- "comparison-split": title, comparison ({leftTitle, leftPoints[], rightTitle, rightPoints[]})
- "timeline": title, diagram ({variant: "timeline", nodes: 3-4 объекта {title, description}})
- "chart-insights": title, chart ({chartType: "bar"|"line"|"pie"|"donut", title, labels[], series[{name, values[]}]}), bullets (2-4 вывода)
- "data-table": title, table ({headers[], rows[][]})
- "media-split": title, bullets (3-5 пунктов) или subtitle, mediaCaption
- "process-diagram": title, diagram ({variant: "process"|"hierarchy", nodes: 3-4 объекта {title, description}})`;

export function buildGenerateDeckPrompt(input: GenerateDeckPromptInput): {
  systemInstruction: string;
  prompt: string;
} {
  const modeRule =
    input.mode === "preserve"
      ? "РЕЖИМ СОХРАНЕНИЯ ФОРМУЛИРОВОК (preserve): максимально бережно сохраняй оригинальные формулировки, термины, цифры и авторские предложения из исходного текста. Не перефразируй смысл, а распределяй текст по слайдам и подходящим композициям."
      : "РЕЖИМ AI-ПЕРЕРАБОТКИ (ai-rewrite): преобразуй материал в ёмкие, структурированные слайды с сильными заголовками, конкретными тезисами, KPI-метриками, сравнительными таблицами и графиками без воды.";

  const systemInstruction = `Ты — ведущий арт-директор и редактор бизнес-презентаций SlideCraft AI.
Твоя задача — вернуть СТРОГО валидный JSON-объект без пояснений вне JSON, соответствующий схеме:
{
  "title": "string",
  "description": "string",
  "slides": [SlideBlueprint...]
}

Правила композиции:
1. Создай ровно ${input.slideCount} слайдов (не меньше 3 и не больше 20).
2. Первый слайд всегда должен иметь layoutId "title-hero".
3. Чередуй композиции (не ставь одинаковый layoutId на двух соседних слайдах подряд), включай данные (big-numbers, chart-insights, data-table, process-diagram, timeline) там, где есть цифры, этапы или сравнения.
4. ${modeRule}
5. Язык презентации: ${input.language ?? "русский"}.
6. Пиши чисто, без клише и лишнего пафоса. Числовые массивы в chart.series.values должны совпадать по длине с chart.labels.

${SLIDE_BLUEPRINT_GUIDE}`;

  const promptParts = [`Тема / задача пользователя:\n${input.prompt.trim()}`];
  if (input.sourceText && input.sourceText.trim().length > 0) {
    promptParts.push(
      `Исходный материал / документ:\n${input.sourceText.trim().slice(0, 28000)}`
    );
  }
  promptParts.push(
    `Целевой стиль: ${input.themeName}. Сформируй JSON из ${input.slideCount} слайдов.`
  );

  return {
    systemInstruction,
    prompt: promptParts.join("\n\n"),
  };
}

export function buildCustomStylePrompt(userPrompt: string): {
  systemInstruction: string;
  prompt: string;
} {
  const systemInstruction = `Ты — типограф и дизайнер дизайн-систем презентаций.
Верни СТРОГО валидный JSON-объект для темы презентации:
{
  "name": "Короткое название стиля (2-3 слова)",
  "tagline": "Краткая характеристика (до 60 символов)",
  "description": "Описание типографики, палитры и характера сетки",
  "background": "#HEX",
  "surface": "#HEX",
  "surfaceAlt": "#HEX",
  "textPrimary": "#HEX",
  "textSecondary": "#HEX",
  "accent": "#HEX",
  "accentSecondary": "#HEX",
  "accentMuted": "#HEX",
  "border": "#HEX",
  "borderWidth": 1 | 2 | 3,
  "borderRadius": 0..24,
  "shadowStyle": "none" | "soft" | "brutal",
  "decorStyle": "editorial-lines" | "grid-tech" | "serif-ornament" | "brutal-blocks" | "organic-pill",
  "chartPalette": ["#HEX1", "#HEX2", "#HEX3", "#HEX4"],
  "typography": {
    "headingFont": "Manrope" | "Inter" | "Playfair Display" | "JetBrains Mono",
    "bodyFont": "Manrope" | "Inter" | "Playfair Display" | "JetBrains Mono",
    "monoFont": "JetBrains Mono" | "Inter" | "Manrope",
    "headingWeight": 600 | 700,
    "letterSpacing": "-0.02em"
  }
}
Обязательно соблюдай высокий контраст между background/surface и textPrimary/textSecondary (минимум WCAG AA).`;

  return {
    systemInstruction,
    prompt: `Создай полноценный визуальный стиль презентации по описанию:\n${userPrompt.trim()}`,
  };
}

export function buildAiEditPrompt(params: {
  scope: AiEditScope;
  instruction: string;
  targetContextJson: string;
}): {
  systemInstruction: string;
  prompt: string;
} {
  const scopeLabel =
    params.scope === "element"
      ? "отдельного текстового/контентного блока"
      : params.scope === "slide"
        ? "одного слайда"
        : "всей презентации (можно менять структуру, переводить, сокращать или добавлять слайды)";

  const systemInstruction = `Ты — AI-редактор презентаций SlideCraft AI.
Ты выполняешь точное редактирование ${scopeLabel}.
Верни СТРОГО валидный JSON-объект вида:
{
  "summary": "Краткое описание внесённых изменений на русском",
  "slides": [SlideBlueprint...]
}
${SLIDE_BLUEPRINT_GUIDE}
Если редактируется один слайд, верни массив slides из 1 слайда (или больше, если инструкция просит разбить или добавить слайд). Если редактируется вся презентация, верни обновлённый массив всех слайдов (от 1 до 20).`;

  return {
    systemInstruction,
    prompt: `Инструкция пользователя: ${params.instruction.trim()}\n\nТекущие данные (JSON):\n${params.targetContextJson}`,
  };
}
