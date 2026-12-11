import fs from "node:fs";
import { expect, test } from "@playwright/test";
import JSZip from "jszip";
import { extractText } from "unpdf";
import { ensureTestFixtures, type GeneratedFixtures } from "./fixtures/create-fixtures";
import { createDemoPresentation } from "../../src/lib/styles/demo-deck";
import type { Presentation } from "../../src/lib/types";

let fixtures: GeneratedFixtures;

test.beforeAll(async () => {
  fixtures = await ensureTestFixtures();
});

test.describe("SlideCraft AI — E2E проверка всех подсистем", () => {
  test("1. Главная страница: управление проектами без консольных ошибок", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/");
    await expect(
      page.getByText("Стратегия роста продукта 2026").first()
    ).toBeVisible();

    // Дублирование проекта
    const firstCard = page.locator('[data-testid^="project-card-"]').first();
    await firstCard.getByLabel("Дублировать проект").click();
    await expect(
      page.getByText("Стратегия роста продукта 2026 (копия)").first()
    ).toBeVisible();

    // Переименование копии
    const copyCard = page
      .locator('[data-testid^="project-card-"]')
      .filter({ hasText: "(копия)" })
      .first();
    const copyCardTestId = await copyCard.getAttribute("data-testid");
    expect(copyCardTestId).toBeTruthy();
    const targetCopyCard = page.getByTestId(copyCardTestId!);
    await targetCopyCard.getByLabel("Переименовать").click();
    const renameInput = targetCopyCard.getByLabel("Новое название презентации");
    await renameInput.fill("Переименованный проект");
    await renameInput.press("Enter");
    await expect(
      page.getByText("Переименованный проект").first()
    ).toBeVisible();

    // Удаление переименованной копии
    const renamedCard = page
      .locator('[data-testid^="project-card-"]')
      .filter({ hasText: "Переименованный проект" })
      .first();
    await renamedCard.getByLabel("Удалить").click();
    await renamedCard.getByRole("button", { name: "Удалить" }).click();
    await expect(page.getByText("Переименованный проект")).toHaveCount(0);

    // Создание новой пустой презентации в стиле Warm Atelier
    await page.getByRole("button", { name: /Пустая/i }).click();
    await page.locator("#presentation-title-input").fill("Тестовый дек");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /Warm Atelier/i })
      .click();
    await page.getByRole("button", { name: /Создать и открыть/i }).click();

    await page.waitForURL(/\/editor\/.+/);
    await expect(page.getByTestId("editor-canvas")).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("2. Адаптивность на Desktop (1440px) и Mobile (390px)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await expect(
      page.getByText("Стратегия роста продукта 2026").first()
    ).toBeVisible();

    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 2
    );
    expect(desktopOverflow).toBe(true);

    // Переход на мобильный размер
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const homeMobileOk = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 2
    );
    expect(homeMobileOk).toBe(true);

    await page.goto("/create");
    const createMobileOk = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 2
    );
    expect(createMobileOk).toBe(true);

    // Открываем демо в редакторе на mobile
    await page.goto("/");
    await page
      .locator('[data-testid^="project-card-"]')
      .first()
      .getByRole("link", { name: /Открыть/i })
      .first()
      .click();
    await page.waitForURL(/\/editor\/.+/);

    const editorMobileOk = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 2
    );
    expect(editorMobileOk).toBe(true);

    // Переключаемся на вкладку Свойства на mobile
    await page.getByRole("button", { name: "Свойства" }).click();
    await expect(page.getByRole("button", { name: "Макет" })).toBeVisible();
  });

  test("3. Импорт DOCX, PDF и отдельный импорт PPTX с сохранением вёрстки", async ({
    page,
  }) => {
    await page.goto("/create");
    await page.getByRole("button", { name: /DOCX\/PDF\/PPTX/i }).click();

    const fileInput = page.locator('input[type="file"]');

    // DOCX
    await fileInput.setInputFiles(fixtures.docxPath);
    await expect(page.getByText("sample.docx")).toBeVisible();
    await expect(page.getByText(/Слов:/i)).toBeVisible();

    // PDF
    await fileInput.setInputFiles(fixtures.pdfPath);
    await expect(page.getByText("sample.pdf")).toBeVisible();
    await expect(page.getByText(/Страниц:/i)).toBeVisible();

    // PPTX с сохранением исходного дизайна
    await fileInput.setInputFiles(fixtures.pptxPath);
    await expect(page.getByText("sample.pptx")).toBeVisible();
    await expect(page.getByText(/Слайдов: 2/i)).toBeVisible();

    await page
      .getByRole("button", { name: /Открыть PPTX с сохранением исходной вёрстки/i })
      .click();
    await page.waitForURL(/\/editor\/.+/);

    await expect(page.getByTestId("slide-thumb-0")).toBeVisible();
    await expect(page.getByTestId("slide-thumb-1")).toBeVisible();
    await expect(
      page.getByTestId("editor-canvas").getByText("Импортированный отчёт PPTX")
    ).toBeVisible();
    await expect(
      page.locator('[data-element-type="table"]').first()
    ).toBeVisible();
  });

  test("4. Потоковая SSE-генерация (3–20 слайдов), режимы и контроль переполнения", async ({
    page,
    request,
  }) => {
    // Проверяем SSE API и Overflow Guard на длинном тексте в режиме preserve
    const veryLongText = Array.from(
      { length: 24 },
      (_, i) =>
        `Раздел ${i + 1}: Подробный аналитический абзац о внедрении векторного экспорта, контроле переполнения текста без разрыва слов и сохранении авторских формулировок при обработке больших отчётов.`
    ).join("\n\n");

    const sseRes = await request.post("/api/ai/generate", {
      data: {
        prompt: "Аналитический отчёт по длинному документу",
        sourceText: veryLongText,
        slideCount: 4,
        mode: "preserve",
        themeId: "swiss-editorial",
        allowOfflineDraft: true,
      },
    });
    expect(sseRes.ok()).toBe(true);
    const sseBody = await sseRes.text();
    expect(sseBody).toContain("event: status");
    expect(sseBody).toContain("event: meta");
    expect(sseBody).toContain("event: slide");
    expect(sseBody).toContain("event: done");
    expect(sseBody).toContain("overflow_adjusted");

    // UI-проверка потоковой генерации на /create
    await page.goto("/create");
    await page
      .locator("#deck-prompt-input")
      .fill("Платформа автоматизации корпоративных закупок");
    await page.getByLabel("Количество слайдов").fill("5");
    await page.getByRole("button", { name: /Сгенерировать презентацию/i }).click();

    const offlineBtn = page.getByRole("button", {
      name: /Собрать структуру локально/i,
    });
    const offlineVisible = await offlineBtn
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    if (offlineVisible) {
      await offlineBtn.click();
    }

    await expect(page.getByText("Генерация завершена")).toBeVisible({
      timeout: 15000,
    });
    await expect(
      page.getByRole("link", { name: /Открыть в редакторе/i })
    ).toBeVisible();
  });

  test("5. Визуальный редактор: inline-текст, ползунок шрифта, DnD/resize, таблицы/графики/схемы и Fullscreen", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page
      .locator('[data-testid^="project-card-"]')
      .first()
      .getByRole("link", { name: /Открыть/i })
      .first()
      .click();
    await page.waitForURL(/\/editor\/.+/);

    // Inline-редактирование текста двойным кликом
    const firstTextEl = page.locator('[data-element-type="text"]').first();
    await firstTextEl.dblclick();
    const inlineArea = page.getByTestId("inline-text-editor");
    await expect(inlineArea).toBeVisible();
    await inlineArea.fill("ОБНОВЛЁННЫЙ ЗАГОЛОВОК");
    await inlineArea.blur();
    await expect(
      page.getByTestId("editor-canvas").getByText("ОБНОВЛЁННЫЙ ЗАГОЛОВОК")
    ).toBeVisible();

    // Ползунок размера шрифта в инспекторе
    await firstTextEl.click();
    const slider = page.getByTestId("font-size-slider");
    await expect(slider).toBeVisible();
    await slider.fill("32");
    await slider.dispatchEvent("change");

    // Drag & Resize элемента
    const boxBefore = await firstTextEl.boundingBox();
    expect(boxBefore).not.toBeNull();
    if (boxBefore) {
      await page.mouse.move(
        boxBefore.x + boxBefore.width / 2,
        boxBefore.y + boxBefore.height / 2
      );
      await page.mouse.down();
      await page.mouse.move(
        boxBefore.x + boxBefore.width / 2 + 40,
        boxBefore.y + boxBefore.height / 2 + 25,
        { steps: 5 }
      );
      await page.mouse.up();

      const seHandle = page.getByTestId("resize-handle-se");
      const handleBox = await seHandle.boundingBox();
      if (handleBox) {
        await page.mouse.move(
          handleBox.x + handleBox.width / 2,
          handleBox.y + handleBox.height / 2
        );
        await page.mouse.down();
        await page.mouse.move(
          handleBox.x + 50,
          handleBox.y + 30,
          { steps: 5 }
        );
        await page.mouse.up();
      }
    }

    // Добавление таблицы, графика и схемы
    await page.getByTestId("btn-add-table").click();
    await expect(
      page.locator('[data-element-type="table"]').first()
    ).toBeVisible();

    await page.getByTestId("btn-add-chart").click();
    await expect(
      page.locator('[data-element-type="chart"]').first()
    ).toBeVisible();

    await page.getByTestId("btn-add-diagram").click();
    await expect(
      page.locator('[data-element-type="diagram"]').first()
    ).toBeVisible();

    // Полноэкранный режим и навигация клавишами
    await page.getByTestId("btn-present").click();
    const player = page.getByTestId("fullscreen-player");
    await expect(player).toBeVisible();
    await expect(player.getByText("1 / 6")).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await expect(player.getByText("2 / 6")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(player).toBeHidden();
  });

  test("6. AI-редактор: сравнение «до/после», подтверждение и атомарный Undo/Redo", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page
      .locator('[data-testid^="project-card-"]')
      .first()
      .getByRole("link", { name: /Открыть/i })
      .first()
      .click();
    await page.waitForURL(/\/editor\/.+/);

    await expect(page.locator("aside span", { hasText: "Слайды (6)" })).toBeVisible();

    // Открываем AI-панель и запрашиваем добавление слайда ко всей презентации
    await page.getByTestId("btn-open-ai-panel").click();
    await page.getByTestId("ai-scope-deck").click();
    await page
      .getByTestId("ai-command-input")
      .fill("Добавить итоговый слайд с ключевыми KPI");
    await page.getByTestId("btn-run-ai-edit").click();

    const offlineAiBtn = page.getByTestId("btn-run-offline-ai-edit");
    const offlineAiVisible = await offlineAiBtn
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    if (offlineAiVisible) {
      await offlineAiBtn.click();
    }

    const diffModal = page.getByTestId("ai-diff-modal");
    await expect(diffModal).toBeVisible();
    await expect(diffModal.getByText(/Слайдов: 6 →/)).toBeVisible();

    // Отклоняем — количество слайдов остаётся 6
    await page.getByTestId("btn-reject-ai-diff").click();
    await expect(diffModal).toBeHidden();
    await expect(page.locator("aside span", { hasText: "Слайды (6)" })).toBeVisible();

    // Снова запускаем и подтверждаем
    await page.getByTestId("btn-run-ai-edit").click();
    const offlineAiVisible2 = await offlineAiBtn
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    if (offlineAiVisible2) {
      await offlineAiBtn.click();
    }
    await expect(diffModal).toBeVisible();
    await page.getByTestId("btn-confirm-ai-diff").click();
    await expect(diffModal).toBeHidden();
    await expect(page.locator("aside span", { hasText: "Слайды (7)" })).toBeVisible();

    // Массовая AI-операция отменяется ОДНИМ нажатием Undo
    await page.getByTestId("btn-undo").click();
    await expect(page.locator("aside span", { hasText: "Слайды (6)" })).toBeVisible();

    // И возвращается одним нажатием Redo
    await page.getByTestId("btn-redo").click();
    await expect(page.locator("aside span", { hasText: "Слайды (7)" })).toBeVisible();
  });

  test("7. Векторный экспорт PDF (выделяемая кириллица) и нативный PPTX (до 20 слайдов)", async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page
      .locator('[data-testid^="project-card-"]')
      .first()
      .getByRole("link", { name: /Открыть/i })
      .first()
      .click();
    await page.waitForURL(/\/editor\/.+/);

    await page.getByTestId("btn-open-export").click();
    await expect(page.getByTestId("export-modal")).toBeVisible();

    // 1. Векторный PDF
    const [pdfDownload] = await Promise.all([
      page.waitForEvent("download"),
      page.getByTestId("btn-export-pdf").click(),
    ]);
    const pdfPath = await pdfDownload.path();
    expect(pdfPath).not.toBeNull();
    if (pdfPath) {
      const pdfBytes = fs.readFileSync(pdfPath);
      expect(pdfBytes.subarray(0, 5).toString("utf8")).toBe("%PDF-");
      expect(pdfBytes.byteLength).toBeGreaterThan(10_000);

      const extracted = await extractText(new Uint8Array(pdfBytes), {
        mergePages: true,
      });
      expect(extracted.totalPages).toBe(6);
      expect(extracted.text).toContain("Стратегия роста B2B-платформы");
      expect(extracted.text).toContain("Ключевые показатели");
    }

    // 2. Нативный PPTX
    const [pptxDownload] = await Promise.all([
      page.waitForEvent("download"),
      page.getByTestId("btn-export-pptx").click(),
    ]);
    const pptxPath = await pptxDownload.path();
    expect(pptxPath).not.toBeNull();
    if (pptxPath) {
      const pptxBytes = fs.readFileSync(pptxPath);
      const zip = await JSZip.loadAsync(pptxBytes);
      expect(zip.file("ppt/slides/slide1.xml")).not.toBeNull();
      expect(zip.file("ppt/slides/slide6.xml")).not.toBeNull();
      expect(zip.file("ppt/charts/chart1.xml")).not.toBeNull();

      const slide1Xml = await zip.file("ppt/slides/slide1.xml")!.async("string");
      expect(slide1Xml).toContain("Стратегия роста B2B-платформы");

      const slide4Xml = await zip.file("ppt/slides/slide4.xml")!.async("string");
      expect(slide4Xml).toContain("a:tbl");
      expect(slide4Xml).toContain("Сравнение продуктовых планов");
    }

    // 3. Проверка стабильности экспорта PPTX до 20 слайдов
    const demo = createDemoPresentation();
    const twentySlides: Presentation["slides"] = [];
    for (let i = 0; i < 20; i++) {
      const src = structuredClone(demo.slides[i % demo.slides.length]);
      src.id = `s-${i + 1}`;
      src.order = i;
      twentySlides.push(src);
    }
    const bigDeck: Presentation = {
      ...demo,
      slides: twentySlides,
    };

    const bigPptxRes = await request.post("/api/export/pptx", {
      data: bigDeck,
    });
    expect(bigPptxRes.ok()).toBe(true);
    const bigBuf = await bigPptxRes.body();
    const bigZip = await JSZip.loadAsync(bigBuf);
    const slideFiles = Object.keys(bigZip.files).filter((f) =>
      /^ppt\/slides\/slide\d+\.xml$/.test(f)
    );
    expect(slideFiles.length).toBe(20);
  });
});
