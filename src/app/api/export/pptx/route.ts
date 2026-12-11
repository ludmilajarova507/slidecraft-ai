import { NextResponse } from "next/server";
import { z } from "zod";
import { buildPresentationPptxBuffer } from "@/lib/export/pptx-server";
import type { Presentation } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ExportPptxBodySchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  themeId: z.string(),
  themeSnapshot: z.custom<Presentation["themeSnapshot"]>(),
  slides: z.array(z.custom<Presentation["slides"][number]>()).min(1).max(20),
});

export async function POST(req: Request) {
  try {
    const raw = await req.json();
    const parsed = ExportPptxBodySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Некорректные данные презентации для экспорта PPTX." },
        { status: 400 }
      );
    }

    const presentation = parsed.data as unknown as Presentation;
    const buf = await buildPresentationPptxBuffer(presentation);

    return new Response(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "Content-Disposition": 'attachment; filename="presentation.pptx"',
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: `Ошибка генерации PPTX: ${msg}` },
      { status: 500 }
    );
  }
}
