import http from "node:http";
import path from "node:path";
import { spawn, type ChildProcess } from "node:child_process";
import { expect, test } from "@playwright/test";

const MOCK_GROQ_PORT = 3199;
const TEST_APP_PORT = 3101;
const TEST_APP_URL = `http://127.0.0.1:${TEST_APP_PORT}`;

let mockServer: http.Server | null = null;
let appProcess: ChildProcess | null = null;

async function waitForServerReady(url: string, timeoutMs = 45_000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(`${url}/api/ai/status`);
      if (res.ok) return;
    } catch {
      // Ожидаем старт сервера
    }
    await new Promise((r) => setTimeout(r, 350));
  }
  throw new Error(`Тестовый сервер ${url} не поднялся за ${timeoutMs}ms`);
}

function buildMockPayload(systemContent: string, userContent: string): string {
  if (systemContent.includes("дизайн-систем презентаций")) {
    return JSON.stringify({
      name: "Sandstone Studio",
      tagline: "Тёплый архитектурный минимализм",
      description: "Светлый песочный фон, глубокий изумрудный акцент и чёткая сетка.",
      background: "#F4EFE6",
      surface: "#FFFFFF",
      surfaceAlt: "#EAE2D3",
      textPrimary: "#1B1B18",
      textSecondary: "#5A574F",
      accent: "#1B6B50",
      accentSecondary: "#264653",
      accentMuted: "#D9ECE4",
      border: "#D4CBB8",
      borderWidth: 1,
      borderRadius: 6,
      shadowStyle: "soft",
      decorStyle: "editorial-lines",
      chartPalette: ["#1B6B50", "#264653", "#C84B31", "#D4A373"],
      typography: {
        headingFont: "Playfair Display",
        bodyFont: "Manrope",
        monoFont: "JetBrains Mono",
        headingWeight: 700,
        letterSpacing: "-0.02em",
      },
    });
  }

  if (systemContent.includes("Отредактируй ОДИН элемент")) {
    return JSON.stringify({
      summary: "Текст блока сокращён через Groq 120B",
      updatedText: "Краткий тезис, оптимизированный моделью Groq.",
    });
  }

  if (systemContent.includes("AI-редактор презентаций")) {
    return JSON.stringify({
      summary: "Обновлена структура через Groq 120B",
      slides: [
        {
          layoutId: "big-numbers",
          title: "Обновлённые показатели (Groq)",
          metrics: [
            { value: "+55%", label: "Рост скорости подготовки" },
            { value: "3.1×", label: "Ускорение согласования" },
          ],
        },
      ],
    });
  }

  // По умолчанию — генерация презентации
  return JSON.stringify({
    title: `Презентация: ${userContent.slice(0, 32)}`,
    description: "Сгенерировано через Groq (fallback с Gemini)",
    slides: [
      {
        layoutId: "title-hero",
        eyebrow: "AI-ГЕНЕРАЦИЯ",
        title: "Стратегический обзор проекта",
        subtitle: "Автоматическая раскадровка и подбор композиций",
      },
      {
        layoutId: "big-numbers",
        title: "Ключевые показатели",
        metrics: [
          { value: "+120%", label: "Рост активной базы" },
          { value: "99.2%", label: "Надёжность маршрутизации" },
        ],
      },
      {
        layoutId: "chart-insights",
        title: "Динамика по кварталам",
        chart: {
          chartType: "bar",
          title: "Рост выручки",
          labels: ["Q1", "Q2", "Q3", "Q4"],
          series: [{ name: "Выручка", values: [15, 24, 38, 52] }],
        },
        bullets: ["Устойчивый рост на 35% в каждом квартале"],
      },
    ],
  });
}

test.beforeAll(async () => {
  mockServer = http.createServer((req, res) => {
    if (req.method === "POST" && req.url === "/openai/v1/chat/completions") {
      const chunks: Buffer[] = [];
      req.on("data", (c: Buffer) => chunks.push(c));
      req.on("end", () => {
        const raw = Buffer.concat(chunks).toString("utf8");
        const body = JSON.parse(raw) as {
          stream?: boolean;
          messages?: Array<{ role: string; content: string }>;
        };
        const sys =
          body.messages?.find((m) => m.role === "system")?.content ?? "";
        const usr =
          body.messages?.find((m) => m.role === "user")?.content ?? "";
        const contentText = buildMockPayload(sys, usr);

        if (body.stream) {
          res.writeHead(200, {
            "Content-Type": "text/event-stream; charset=utf-8",
            "Cache-Control": "no-cache",
          });
          const mid = Math.floor(contentText.length / 2);
          const part1 = contentText.slice(0, mid);
          const part2 = contentText.slice(mid);
          res.write(
            `data: ${JSON.stringify({ choices: [{ delta: { content: part1 } }] })}\n\n`
          );
          res.write(
            `data: ${JSON.stringify({ choices: [{ delta: { content: part2 } }] })}\n\n`
          );
          res.write("data: [DONE]\n\n");
          res.end();
          return;
        }

        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            choices: [{ message: { content: contentText } }],
          })
        );
      });
      return;
    }
    res.writeHead(404);
    res.end();
  });

  await new Promise<void>((resolve) => {
    mockServer!.listen(MOCK_GROQ_PORT, "127.0.0.1", () => resolve());
  });

  const nextBin = path.join(
    process.cwd(),
    "node_modules",
    "next",
    "dist",
    "bin",
    "next"
  );
  appProcess = spawn(
    process.execPath,
    [nextBin, "start", "-p", String(TEST_APP_PORT), "-H", "127.0.0.1"],
    {
      cwd: process.cwd(),
      env: {
        ...process.env,
        GEMINI_API_KEY: "mock-gemini-key",
        GEMINI_MODEL: "gemini-4-hydrogen",
        GROQ_API_KEY: "mock-groq-key",
        GROQ_BASE_URL: `http://127.0.0.1:${MOCK_GROQ_PORT}/openai/v1`,
        GROQ_MODEL: "openai/gpt-oss-120b",
      },
      stdio: "ignore",
    }
  );

  await waitForServerReady(TEST_APP_URL);
});

test.afterAll(async () => {
  if (appProcess) {
    appProcess.kill();
    appProcess = null;
  }
  if (mockServer) {
    await new Promise<void>((resolve) => mockServer!.close(() => resolve()));
    mockServer = null;
  }
});

test.describe("LLM-провайдеры, ручное переключение, автоматический fallback и кастомные стили", () => {
  test("1. Статус провайдеров, вызов Groq и автоматический Fallback Gemini -> Groq", async ({
    request,
  }) => {
    // /api/ai/status
    const statusRes = await request.get(`${TEST_APP_URL}/api/ai/status`);
    expect(statusRes.ok()).toBe(true);
    const statusJson = (await statusRes.json()) as {
      providers: {
        gemini: { configured: boolean; model: string };
        groq: { configured: boolean; model: string };
      };
      ready: boolean;
      fallbackAvailable: boolean;
    };
    expect(statusJson.providers.gemini.configured).toBe(true);
    expect(statusJson.providers.gemini.model).toBe("gemini-4-hydrogen");
    expect(statusJson.providers.groq.configured).toBe(true);
    expect(statusJson.providers.groq.model).toBe("openai/gpt-oss-120b");
    expect(statusJson.fallbackAvailable).toBe(true);

    // Прямой вызов Groq для правки
    const editRes = await request.post(`${TEST_APP_URL}/api/ai/edit`, {
      data: {
        scope: "slide",
        instruction: "Обнови слайд с показателями",
        provider: "groq",
        theme: {
          id: "swiss-editorial",
          name: "Swiss Editorial",
          tagline: "",
          description: "",
          background: "#F8F7F4",
          surface: "#FFFFFF",
          surfaceAlt: "#EFECE6",
          textPrimary: "#141413",
          textSecondary: "#5A5852",
          accent: "#C84B31",
          accentSecondary: "#1D3557",
          accentMuted: "#F4E2DD",
          border: "#DDD8CE",
          borderWidth: 1,
          borderRadius: 2,
          shadowStyle: "none",
          decorStyle: "editorial-lines",
          chartPalette: ["#C84B31", "#1D3557", "#5A5852"],
          typography: {
            headingFont: "Manrope",
            bodyFont: "Inter",
            monoFont: "JetBrains Mono",
            headingWeight: 700,
            letterSpacing: "-0.02em",
          },
        },
        slides: [
          {
            id: "s1",
            order: 0,
            layoutId: "two-columns",
            elements: [],
          },
        ],
        slideIndex: 0,
      },
    });
    expect(editRes.ok()).toBe(true);
    const editJson = (await editRes.json()) as {
      meta: { providerUsed: string; modelUsed: string; fallbackTriggered: boolean };
    };
    expect(editJson.meta.providerUsed).toBe("groq");
    expect(editJson.meta.modelUsed).toBe("openai/gpt-oss-120b");
    expect(editJson.meta.fallbackTriggered).toBe(false);

    // Автоматический Fallback: выбран Gemini, но он падает -> роутер переключается на Groq
    const styleFallbackRes = await request.post(`${TEST_APP_URL}/api/ai/style`, {
      data: {
        prompt: "Песочный архитектурный стиль",
        provider: "gemini",
        simulateFailureProvider: "gemini",
      },
    });
    expect(styleFallbackRes.ok()).toBe(true);
    const styleJson = (await styleFallbackRes.json()) as {
      theme: { name: string };
      meta: {
        providerUsed: string;
        fallbackTriggered: boolean;
        attemptedProviders: Array<{ provider: string; ok: boolean }>;
      };
    };
    expect(styleJson.theme.name).toBe("Sandstone Studio");
    expect(styleJson.meta.providerUsed).toBe("groq");
    expect(styleJson.meta.fallbackTriggered).toBe(true);
    expect(styleJson.meta.attemptedProviders).toHaveLength(2);
    expect(styleJson.meta.attemptedProviders[0]).toMatchObject({
      provider: "gemini",
      ok: false,
    });
    expect(styleJson.meta.attemptedProviders[1]).toMatchObject({
      provider: "groq",
      ok: true,
    });

    // Автоматический Fallback в потоковом SSE /api/ai/generate
    const genFallbackRes = await request.post(
      `${TEST_APP_URL}/api/ai/generate`,
      {
        data: {
          prompt: "Стратегия роста SaaS",
          slideCount: 3,
          mode: "ai-rewrite",
          themeId: "swiss-editorial",
          provider: "auto",
          simulateFailureProvider: "gemini",
        },
      }
    );
    expect(genFallbackRes.ok()).toBe(true);
    const genText = await genFallbackRes.text();
    expect(genText).toContain('"fallbackTriggered":true');
    expect(genText).toContain('"providerUsed":"groq"');
    expect(genText).toContain("event: done");
  });

  test("2. Генерация, сохранение в IndexedDB и удаление пользовательского стиля в UI", async ({
    page,
  }) => {
    await page.goto(`${TEST_APP_URL}/create`);

    // Переключаем модель на Groq (чтобы UI сразу пошёл на наш mock-провайдер)
    await page.getByLabel("Выбор LLM-провайдера").selectOption("groq");

    await page
      .getByLabel("Промпт пользовательского стиля")
      .fill("Песочный архитектурный минимализм");
    await page.getByRole("button", { name: "Создать стиль" }).click();

    await expect(
      page.getByRole("button", { name: "Аа Sandstone Studio" })
    ).toBeVisible();

    // После перезагрузки стиль сохранён в IndexedDB
    await page.reload();
    await expect(
      page.getByRole("button", { name: "Аа Sandstone Studio" })
    ).toBeVisible();

    // Удаление пользовательского стиля
    await page.getByLabel("Удалить стиль Sandstone Studio").click();
    await expect(page.getByText("Sandstone Studio")).toHaveCount(0);
  });
});
