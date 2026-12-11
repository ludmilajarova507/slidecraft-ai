import { NextResponse } from "next/server";
import mammoth from "mammoth";
import { extractText } from "unpdf";
import { importPptxBuffer } from "@/lib/pptx-importer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_FILE_BYTES = 20 * 1024 * 1024;

function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Файл не передан в поле 'file'." },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json(
        { error: "Загруженный файл пуст." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: "Размер файла превышает допустимый лимит 20 МБ." },
        { status: 413 }
      );
    }

    const fileName = file.name || "document";
    const lower = fileName.toLowerCase();
    const arrayBuffer = await file.arrayBuffer();

    if (lower.endsWith(".docx")) {
      const result = await mammoth.extractRawText({
        buffer: Buffer.from(arrayBuffer),
      });
      const extractedText = (result.value ?? "").trim();
      if (!extractedText) {
        return NextResponse.json(
          { error: "В файле DOCX не удалось обнаружить текст." },
          { status: 422 }
        );
      }

      return NextResponse.json({
        format: "docx",
        fileName,
        title: fileName.replace(/\.docx$/i, ""),
        extractedText,
        charCount: extractedText.length,
        wordCount: countWords(extractedText),
      });
    }

    if (lower.endsWith(".pdf")) {
      const pdfResult = await extractText(new Uint8Array(arrayBuffer), {
        mergePages: true,
      });
      const extractedText = (pdfResult.text ?? "").trim();

      if (!extractedText) {
        return NextResponse.json(
          {
            error:
              "В PDF отсутствует текстовый слой (возможно, это скан без OCR).",
          },
          { status: 422 }
        );
      }

      return NextResponse.json({
        format: "pdf",
        fileName,
        title: fileName.replace(/\.pdf$/i, ""),
        extractedText,
        pageCount: pdfResult.totalPages,
        charCount: extractedText.length,
        wordCount: countWords(extractedText),
      });
    }

    if (lower.endsWith(".pptx")) {
      const pptxResult = await importPptxBuffer(arrayBuffer, fileName);
      return NextResponse.json({
        format: "pptx",
        fileName,
        title: pptxResult.title,
        extractedText: pptxResult.extractedText,
        slideCount: pptxResult.slideCount,
        slides: pptxResult.slides,
        themeColors: pptxResult.themeColors,
        warnings: pptxResult.warnings,
        charCount: pptxResult.extractedText.length,
        wordCount: countWords(pptxResult.extractedText),
      });
    }

    return NextResponse.json(
      {
        error:
          "Неподдерживаемый формат файла. Допустимы только .docx, .pdf и .pptx.",
      },
      { status: 400 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: `Ошибка импорта документа: ${msg}` },
      { status: 500 }
    );
  }
}
