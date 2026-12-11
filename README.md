# SlideCraft AI

AI-сервис для создания, визуального редактирования и векторного экспорта презентаций на базе **Next.js (App Router)**, **Gemini Hydrogen (`gemini-4-hydrogen`)** и **Groq (`openai/gpt-oss-120b`)**.

## Документация

- [PRD.md](./PRD.md) — продуктовые требования и функциональный объём
- [SPEC.md](./SPEC.md) — техническая архитектура и доменные модели
- [TASKS.md](./TASKS.md) — поэтапный план реализации

## Технологический стек

- **Frontend / Backend:** Next.js 16 (App Router, `--webpack`), React 19, TypeScript, Tailwind CSS v4, Motion
- **Хранилище:** IndexedDB (`idb`) без авторизации
- **AI-провайдеры:**
  - `gemini-4-hydrogen` (`@google/genai`, Interactions API) — генерация, структурирование документов, композиции, графики и стили
  - `openai/gpt-oss-120b` (Groq OpenAI-compatible API) — быстрые AI-правки и автоматический fallback
- **Экспорт:** векторный PDF (`pdf-lib` + `@pdf-lib/fontkit`) и нативный PPTX (`pptxgenjs`)

## Настройка окружения

1. Скопируйте `.env.example` в `.env.local`:

```bash
cp .env.example .env.local
```

2. Заполните ключи API в `.env.local`:

```env
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-4-hydrogen
GROQ_API_KEY=...
GROQ_BASE_URL=https://api.groq.com/openai/v1
GROQ_MODEL=openai/gpt-oss-120b
```

### Как получить ключи (пошагово)

**Google Gemini API Key:**
1. Откройте Google AI Studio: https://aistudio.google.com/ и войдите в Google-аккаунт.
2. В левом меню нажмите **Get API key** (или **API keys**).
3. Нажмите **Create API key**, выберите или создайте проект Google Cloud и подтвердите.
4. Скопируйте созданный ключ и вставьте в `GEMINI_API_KEY` в файле `.env.local`.

**Groq API Key:**
1. Откройте Groq Console: https://console.groq.com/ и войдите в аккаунт.
2. В левом меню выберите раздел **API Keys**.
3. Нажмите кнопку **Create API Key**, введите понятное название (например, `slidecraft-ai`) и нажмите **Submit**.
4. Скопируйте ключ (он начинается с `gsk_...`) и вставьте в `GROQ_API_KEY` в файле `.env.local`.

## Команды разработки

```bash
npm install
npm run dev
npm run lint
npm run typecheck
npm run build
```
