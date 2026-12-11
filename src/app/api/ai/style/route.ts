import { NextResponse } from "next/server";
import { z } from "zod";
import { buildCustomStylePrompt } from "@/lib/ai/prompts";
import { AiRouterError, runAiJson } from "@/lib/ai/router";
import { GeneratedCustomThemeSchema } from "@/lib/ai/schemas";
import type { ThemeDesignTokens } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const StyleRequestSchema = z.object({
  prompt: z.string().min(3, "Опишите желаемый стиль минимум в 3 символах").max(500),
  provider: z.enum(["auto", "gemini", "groq"]).default("auto"),
  simulateFailureProvider: z.enum(["gemini", "groq"]).optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = StyleRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Некорректный запрос" },
        { status: 400 }
      );
    }

    const { systemInstruction, prompt } = buildCustomStylePrompt(
      parsed.data.prompt
    );

    const { data, meta } = await runAiJson(
      {
        task: "style",
        preferredProvider: parsed.data.provider,
        simulateFailureProvider: parsed.data.simulateFailureProvider,
        systemInstruction,
        prompt,
        maxOutputTokens: 2048,
      },
      GeneratedCustomThemeSchema
    );

    const theme: ThemeDesignTokens = {
      ...data,
      id: `custom-${crypto.randomUUID()}`,
      isCustom: true,
      createdAt: Date.now(),
    };

    return NextResponse.json({ theme, meta }, { status: 200 });
  } catch (err) {
    if (err instanceof AiRouterError) {
      return NextResponse.json(
        {
          error: err.message,
          code: "AI_UNAVAILABLE",
          attempts: err.attempts,
        },
        { status: 503 }
      );
    }
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
