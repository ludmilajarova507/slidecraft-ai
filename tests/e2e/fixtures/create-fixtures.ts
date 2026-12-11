import fs from "node:fs";
import path from "node:path";
import JSZip from "jszip";
import { PDFDocument, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import PptxGenJS from "pptxgenjs";

export interface GeneratedFixtures {
  dir: string;
  docxPath: string;
  pdfPath: string;
  pptxPath: string;
}

export async function ensureTestFixtures(): Promise<GeneratedFixtures> {
  const dir = path.join(process.cwd(), "tests", "e2e", "fixtures", ".generated");
  fs.mkdirSync(dir, { recursive: true });

  const docxPath = path.join(dir, "sample.docx");
  const pdfPath = path.join(dir, "sample.pdf");
  const pptxPath = path.join(dir, "sample.pptx");

  // 1. Валидный DOCX с кириллическим текстом
  const docxZip = new JSZip();
  docxZip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`
  );
  docxZip.file(
    "_rels/.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`
  );
  docxZip.file(
    "word/document.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p><w:r><w:t>Стратегия цифровой трансформации компании в 2026 году.</w:t></w:r></w:p>
    <w:p><w:r><w:t>Ключевая цель — увеличение автоматизации процессов на 42% и снижение операционных издержек на 18%.</w:t></w:r></w:p>
    <w:p><w:r><w:t>Этап 1: аудит инфраструктуры. Этап 2: внедрение единой шины данных. Этап 3: масштабирование аналитики.</w:t></w:r></w:p>
  </w:body>
</w:document>`
  );
  const docxBuf = await docxZip.generateAsync({ type: "nodebuffer" });
  fs.writeFileSync(docxPath, docxBuf);

  // 2. Валидный векторный PDF с кириллическим текстом
  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);
  const fontBytes = fs.readFileSync(
    path.join(process.cwd(), "public", "fonts", "PTSans-Regular.ttf")
  );
  const font = await pdfDoc.embedFont(fontBytes, { subset: true });
  const page = pdfDoc.addPage([800, 500]);
  page.drawText("Финансовый отчёт и прогноз выручки на 2026 год", {
    x: 50,
    y: 430,
    size: 22,
    font,
    color: rgb(0.1, 0.1, 0.1),
  });
  page.drawText(
    "Выручка выросла до 185 млн рублей. Маржинальность составила 34%. Основной драйвер роста — корпоративные подписки.",
    {
      x: 50,
      y: 380,
      size: 14,
      font,
      color: rgb(0.2, 0.2, 0.2),
      maxWidth: 680,
    }
  );
  const pdfBytes = await pdfDoc.save();
  fs.writeFileSync(pdfPath, pdfBytes);

  // 3. Валидный PPTX из 2 слайдов с сохранением дизайна, таблицей и диаграммой
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_16x9";

  const s1 = pptx.addSlide();
  s1.background = { color: "1E293B" };
  s1.addText("Импортированный отчёт PPTX", {
    x: 0.7,
    y: 0.8,
    w: 8.6,
    h: 1.0,
    fontSize: 32,
    bold: true,
    color: "F8FAFC",
    fontFace: "Arial",
  });
  s1.addTable(
    [
      [
        { text: "Регион", options: { bold: true, fill: { color: "334155" }, color: "FFFFFF" } },
        { text: "План", options: { bold: true, fill: { color: "334155" }, color: "FFFFFF" } },
        { text: "Факт", options: { bold: true, fill: { color: "334155" }, color: "FFFFFF" } },
      ],
      [
        { text: "Москва" },
        { text: "120" },
        { text: "134" },
      ],
      [
        { text: "Санкт-Петербург" },
        { text: "80" },
        { text: "91" },
      ],
    ],
    {
      x: 0.7,
      y: 2.2,
      w: 8.6,
      colW: [3.6, 2.5, 2.5],
      fontSize: 14,
      fontFace: "Arial",
      border: { type: "solid", pt: 1, color: "64748B" },
    }
  );

  const s2 = pptx.addSlide();
  s2.background = { color: "FFFFFF" };
  s2.addText("Динамика квартальных продаж", {
    x: 0.7,
    y: 0.5,
    w: 8.6,
    h: 0.7,
    fontSize: 24,
    bold: true,
    color: "0F172A",
    fontFace: "Arial",
  });
  s2.addChart(
    pptx.ChartType.bar,
    [
      {
        name: "Продажи",
        labels: ["Q1", "Q2", "Q3", "Q4"],
        values: [18, 27, 35, 49],
      },
    ],
    {
      x: 0.7,
      y: 1.4,
      w: 8.6,
      h: 3.6,
      showLegend: true,
      showValue: true,
      chartColors: ["2563EB"],
    }
  );

  const pptxOut = await pptx.write({ outputType: "nodebuffer" });
  fs.writeFileSync(pptxPath, Buffer.from(pptxOut as Buffer));

  return { dir, docxPath, pdfPath, pptxPath };
}
