# SPEC — Техническая спецификация SlideCraft AI

## 1. Технологический стек

| Слой | Технология / Библиотека | Назначение |
|---|---|---|
| Фреймворк | `next` 16.x (App Router, `--webpack`), `react` 19.x, `typescript` 5.x | Единый фронтенд и серверные Route Handlers |
| Стилизация | `tailwindcss` v4, `@tailwindcss/postcss`, `clsx`, `tailwind-merge` | UI-система, токены тем и адаптивная вёрстка |
| Анимации и иконки | `motion`, `lucide-react` | Потоковое появление слайдов, микровзаимодействия, пиктограммы |
| Валидация | `zod` | Строгая валидация схем AI-ответов, API-запросов и импорта |
| Клиентское хранилище | `idb` (IndexedDB) | Хранение проектов презентаций, пользовательских стилей и истории версий |
| LLM: Gemini | `@google/genai` (>= 3.5.0, Interactions API) | Модель `gemini-4-hydrogen` для генерации, структуры, композиций и стилей |
| LLM: Groq | Fetch / OpenAI-compatible API (`GROQ_BASE_URL`) | Модель `openai/gpt-oss-120b` для быстрых AI-правок и fallback |
| Импорт документов | `mammoth` (DOCX), `unpdf` / `pdfjs-dist` (PDF), `jszip` + `fast-xml-parser` (PPTX) | Извлечение текста и отдельный парсер OOXML для PPTX |
| Экспорт PDF | `pdf-lib` + `@pdf-lib/fontkit` | Программная векторная генерация PDF с внедрением кириллических TTF-шрифтов |
| Экспорт PPTX | `pptxgenjs` | Нативные редактируемые слайды, тексты, таблицы и диаграммы (16:9) |
| Тестирование | `@playwright/test` | Сквозные E2E-тесты UI, AI, импорта, редактора и векторного экспорта |

---

## 2. Переменные окружения (`.env.example` / `.env.local`)

```env
# Google Gemini (Interactions API)
GEMINI_API_KEY=
GEMINI_MODEL=gemini-4-hydrogen

# Groq (OpenAI-compatible endpoint)
GROQ_API_KEY=
GROQ_BASE_URL=https://api.groq.com/openai/v1
GROQ_MODEL=openai/gpt-oss-120b
```

---

## 3. Структура проекта

```text
slidecraft-ai/
├── public/
│   └── fonts/                  # Кириллические TTF для векторного PDF-экспорта (Inter, PlayfairDisplay, JetBrainsMono, Manrope)
├── src/
│   ├── app/
│   │   ├── layout.tsx          # Подключение кириллических шрифтов, метаданные
│   │   ├── globals.css         # CSS-переменные, стили холста, утилиты
│   │   ├── page.tsx            # Главная страница: проекты, история, быстрый старт
│   │   ├── create/page.tsx     # Мастер генерации презентации и импорта файлов
│   │   ├── editor/[id]/page.tsx# Визуальный и AI-редактор + полноэкранный показ
│   │   └── api/
│   │       ├── ai/status/route.ts    # Доступность провайдеров и активные модели
│   │       ├── ai/generate/route.ts  # SSE-стриминг генерации презентации
│   │       ├── ai/edit/route.ts      # AI-правки блока / слайда / всей презентации
│   │       ├── ai/style/route.ts     # Генерация пользовательского стиля по промпту
│   │       └── import/document/route.ts # Разбор DOCX, PDF и вызов pptx-importer
│   ├── components/
│   │   ├── home/               # Карточки проектов, история, модал переименования/создания
│   │   ├── generator/          # Мастер генерации, SSE-прогресс, загрузка DOCX/PDF/PPTX
│   │   ├── editor/             # Холст 1280x720, DnD/Resize, инспектор, галерея макетов, AI-сравнение, полноэкранный режим
│   │   ├── slides/             # Векторный рендерер слайда, графики, таблицы, схемы
│   │   └── ui/                 # Переиспользуемые примитивы (кнопки, слайдеры, диалоги, тосты)
│   ├── lib/
│   │   ├── types.ts            # Доменная модель Presentation, Slide, SlideElement, Theme
│   │   ├── styles/             # 5 встроенных дизайн-стилей + генератор CSS/токенов темы
│   │   ├── layouts/            # Шаблоны 11+ композиций и авто-подбор макетов
│   │   ├── layout/
│   │   │   └── overflow-guard.ts # Измерение переполнения текста, адаптация шрифта/макета/разбиение слайда
│   │   ├── ai/
│   │   │   ├── router.ts       # Оркестрация провайдеров + автоматический fallback
│   │   │   ├── gemini.ts       # Клиент @google/genai (Interactions API, gemini-4-hydrogen)
│   │   │   ├── groq.ts         # Клиент Groq (openai/gpt-oss-120b)
│   │   │   ├── prompts.ts      # Системные промпты и JSON-схемы
│   │   │   └── schemas.ts      # Zod-схемы ответов
│   │   ├── pptx-importer/      # Изолированный модуль импорта PPTX с сохранением вёрстки
│   │   │   ├── index.ts        # Публичный API parsePptxBuffer()
│   │   │   ├── ooxml-reader.ts # Распаковка ZIP и XML-узлов ppt/slides/*, slideLayouts, theme
│   │   │   ├── emu-converter.ts# Конвертация EMU/pt в виртуальную координатную сетку 1280x720
│   │   │   ├── style-extractor.ts # Извлечение шрифтов, цветов, фонов, выравнивания
│   │   │   └── elements-mapper.ts # Маппинг p:sp, p:pic, p:graphicFrame (таблицы/диаграммы)
│   │   ├── export/
│   │   │   ├── pdf-exporter.ts # Векторный PDF через pdf-lib + @pdf-lib/fontkit
│   │   │   └── pptx-exporter.ts# Нативный PPTX через PptxGenJS
│   │   └── storage/
│   │       └── db.ts           # IndexedDB-репозиторий (presentations, customStyles)
│   └── hooks/
│       ├── useHistory.ts       # Стек Undo / Redo с атомарными снимками
│       └── useAiStream.ts      # Клиентский парсер SSE ReadableStream
└── tests/
    └── e2e/                    # Playwright тесты
```

---

## 4. Доменная модель (виртуальный холст `1280 × 720`)

Все координаты элементов хранятся в единой логической системе координат **`1280 × 720 px`** (соотношение `16:9`), что обеспечивает точное соответствие между редактором, полноэкранным показом, векторным PDF (`1280 × 720 pt` или `960 × 540 pt` с линейным коэффициентом) и PPTX (`10 × 5.625 in`, коэффициент `1 in = 128 px`).

```ts
export type AiProviderId = 'auto' | 'gemini' | 'groq';

export type SlideLayoutId =
  | 'title-hero'
  | 'section-divider'
  | 'two-columns'
  | 'three-columns'
  | 'quote-spotlight'
  | 'big-numbers'
  | 'comparison-split'
  | 'timeline'
  | 'chart-insights'
  | 'data-table'
  | 'media-split'
  | 'process-diagram'
  | 'freeform';

export interface ThemeTypography {
  headingFont: 'Inter' | 'Playfair Display' | 'Manrope' | 'JetBrains Mono';
  bodyFont: 'Inter' | 'Manrope' | 'JetBrains Mono' | 'Playfair Display';
  headingWeight: number;
  letterSpacing: string;
}

export interface ThemeDesignTokens {
  id: string;
  name: string;
  description: string;
  isCustom?: boolean;
  background: string;
  surface: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  accentMuted: string;
  border: string;
  borderWidth: number;
  borderRadius: number;
  shadowStyle: 'none' | 'soft' | 'brutal';
  decorStyle: 'editorial-lines' | 'grid-tech' | 'serif-ornament' | 'brutal-blocks' | 'organic-pill';
  typography: ThemeTypography;
}

export interface BaseElement {
  id: string;
  x: number; // 0..1280
  y: number; // 0..720
  w: number;
  h: number;
  zIndex: number;
  rotation?: number;
}

export interface TextElement extends BaseElement {
  type: 'text';
  role: 'title' | 'subtitle' | 'body' | 'caption' | 'kpi-value' | 'kpi-label' | 'quote';
  content: string;
  fontSize: number;
  fontFamily?: string;
  fontWeight: number;
  fontStyle?: 'normal' | 'italic';
  textDecoration?: 'none' | 'underline';
  color: string;
  backgroundColor?: string;
  align: 'left' | 'center' | 'right';
  lineHeight: number;
}

export interface ImageElement extends BaseElement {
  type: 'image';
  src: string; // data URL или SVG/HTTPS URL
  alt: string;
  fit: 'cover' | 'contain';
  borderRadius?: number;
}

export interface TableElement extends BaseElement {
  type: 'table';
  headers: string[];
  rows: string[][];
  fontSize: number;
  headerBg: string;
  headerColor: string;
  cellBg: string;
  cellColor: string;
  borderColor: string;
}

export interface ChartSeries {
  name: string;
  values: number[];
  color?: string;
}

export interface ChartElement extends BaseElement {
  type: 'chart';
  chartType: 'bar' | 'line' | 'pie' | 'donut';
  title: string;
  labels: string[];
  series: ChartSeries[];
  showLegend: boolean;
  showValues: boolean;
}

export interface DiagramNode {
  id: string;
  title: string;
  description?: string;
}

export interface DiagramElement extends BaseElement {
  type: 'diagram';
  variant: 'process' | 'timeline' | 'hierarchy';
  nodes: DiagramNode[];
  accentColor: string;
}

export interface ShapeElement extends BaseElement {
  type: 'shape';
  shapeType: 'rect' | 'roundRect' | 'ellipse' | 'line';
  fill: string;
  stroke: string;
  strokeWidth: number;
}

export type SlideElement =
  | TextElement
  | ImageElement
  | TableElement
  | ChartElement
  | DiagramElement
  | ShapeElement;

export interface Slide {
  id: string;
  order: number;
  layoutId: SlideLayoutId;
  backgroundColor?: string;
  notes?: string;
  elements: SlideElement[];
}

export interface Presentation {
  id: string;
  title: string;
  themeId: string;
  themeSnapshot: ThemeDesignTokens;
  sourceMode: 'preserve' | 'ai-rewrite';
  slides: Slide[];
  createdAt: number;
  updatedAt: number;
}
```

---

## 5. AI-роутер, модели и Fallback

1. **Провайдеры:**
   - **Gemini (`src/lib/ai/gemini.ts`):** `@google/genai`, `client.interactions.create({ model: process.env.GEMINI_MODEL || 'gemini-4-hydrogen', ... })`. Поддерживает `stream: true` (`step.delta` текстовых дельт) и строгую JSON-структуру.
   - **Groq (`src/lib/ai/groq.ts`):** POST `${GROQ_BASE_URL}/chat/completions`, модель `process.env.GROQ_MODEL || 'openai/gpt-oss-120b'`. Поддерживает `stream: true` (SSE OpenAI-формата) и `response_format: { type: 'json_object' }`.
2. **Политика выбора провайдера по умолчанию (`provider = 'auto'`):**
   - Для задач генерации презентации, структурирования документов, подбора композиций, графиков и генерации стилей: **Primary = Gemini Hydrogen**, **Fallback = Groq**.
   - Для быстрых AI-правок в редакторе (`/api/ai/edit`): **Primary = Groq (`openai/gpt-oss-120b`)**, **Fallback = Gemini Hydrogen**.
   - При ручном выборе в UI (`provider = 'gemini'` или `'groq'`): сначала вызывается выбранный провайдер; если он недоступен или вернул ошибку (429 / 5xx / timeout / отсутствует ключ), система автоматически переключается на резервный провайдер и возвращает метаданные `{ providerUsed, fallbackTriggered, fallbackReason }` в UI.

---

## 6. Алгоритм контроля переполнения (`src/lib/layout/overflow-guard.ts`)

1. **Оценка высоты текста:** детерминированный расчёт занимаемых строк для заданных `w`, `h`, `fontSize`, `lineHeight` с учётом ширины кириллических символов (без разрыва слов посередине, перенос по пробелам и дефисам; для сверхдлинных слов — безопасное уменьшение кегля).
2. **Ступень 1 (Адаптация шрифта):** уменьшение `fontSize` шагами по `2px` до минимально читаемого порога (`title >= 24px`, `body >= 13px`).
3. **Ступень 2 (Смена композиции):** если текст всё ещё не помещается в контейнер макета — переключение на более ёмкий макет (например, `two-columns` → `data-table` или компактная вертикальная сетка с расширенным текстовым фреймом).
4. **Ступень 3 (Перенос на следующий слайд):** разделение списка/абзацев по логическим границам (пункты, предложения) и автоматическое создание слайда продолжения (`(продолжение)`).
5. На уровне CSS слайда используется `overflow-wrap: break-word; word-break: normal; hyphens: none;` — гарантирует отсутствие обрезания текста и некорректных разрывов слов.

---

## 7. Отдельный модуль импорта PPTX (`src/lib/pptx-importer/`)

Изолирован от остального кода и работает с `ArrayBuffer` загруженного `.pptx`:
- Читает `ppt/presentation.xml` (`p:sldSz` для исходного размера слайда `cx`, `cy`).
- Итерируется по `ppt/slides/slide1..N.xml` в порядке `p:sldIdLst`, связывая `_rels/slide*.xml.rels` для картинок (`ppt/media/*`) и диаграмм (`ppt/charts/chart*.xml`).
- Читает `ppt/theme/theme1.xml` для разрешения цветовых схем (`a:schemeClr`).
- Пересчитывает EMU (`914400 EMU = 1 inch`) в координаты `1280 × 720`.
- Восстанавливает:
  - фоновый цвет слайда;
  - фигуры и текстовые фреймы (`p:sp` + `a:txBody`, размер шрифта в `1/100 pt`, цвет, жирность, выравнивание);
  - встроенные изображения (`p:pic` → base64 data URI);
  - таблицы (`a:tbl` → `TableElement`);
  - диаграммы (`c:chart` → `ChartElement` с категориями и рядами).
- Помечает импортированные слайды `layoutId: 'freeform'`, чтобы сохранить 100% оригинальных координат и стилей, оставляя элементы полностью редактируемыми в редакторе.

---

## 8. Векторный экспорт PDF и нативный PPTX

### 8.1. Векторный PDF (`src/lib/export/pdf-exporter.ts`)
- Использует `pdf-lib` + `@pdf-lib/fontkit`.
- Внедряет локальные TTF-шрифты из `public/fonts/` с полным набором кириллических глифов (`Inter`, `Manrope`, `PlayfairDisplay`, `JetBrainsMono` — обычное и жирное начертание).
- Размер страницы PDF: `960 × 540 pt` (масштаб `0.75` от `1280 × 720`, стандартный 16:9).
- Каждый элемент рисуется **векторными примитивами**:
  - Фон и фигуры (`drawRectangle`, `drawEllipse`, `drawLine`).
  - Текст (`page.drawText` с переносом строк по ширине блока — текст полностью выделяется и ищется в PDF-просмотрщиках).
  - Таблицы (векторные ячейки, границы, заливка заголовков, текст ячеек).
  - Графики (векторные оси, сетка, столбцы/линии/сектора pie/donut через SVG-path/линии, подписи и легенда).
  - Схемы (векторные карточки узлов и соединительные стрелки).
  - Изображения (только для пользовательских `ImageElement`, без растеризации всего слайда).

### 8.2. Нативный PPTX (`src/lib/export/pptx-exporter.ts`)
- Использует `pptxgenjs` в браузере (`LAYOUT_16x9`, `10 × 5.625 in`, коэффициент `x / 128`).
- Шрифты маппятся на кроссплатформенные кириллические гарнитуры (`Arial` / `Georgia` / `Courier New` с сохранением начертания и размеров `pt = fontSize * 0.75`).
- Текстовые блоки создаются через `slide.addText(...)` (полностью редактируемы в PowerPoint, Keynote, Google Slides).
- Таблицы создаются через `slide.addTable(...)`.
- Диаграммы создаются через `slide.addChart(pptx.ChartType.bar | line | pie | doughnut, ...)` как настоящие нативные диаграммы OOXML с редактируемыми данными.
- Схемы и фигуры создаются через `slide.addShape(...)` и `slide.addText(...)`.
