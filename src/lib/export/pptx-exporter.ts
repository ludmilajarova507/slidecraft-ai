import type { Presentation } from "@/lib/types";

export async function exportPresentationToPptxBlob(
  presentation: Presentation,
  onProgress?: (current: number, total: number) => void
): Promise<Blob> {
  const total = Math.min(20, presentation.slides.length);
  onProgress?.(1, total);

  const res = await fetch("/api/export/pptx", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(presentation),
  });

  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error ?? `Ошибка экспорта PPTX (HTTP ${res.status})`);
  }

  onProgress?.(total, total);
  return res.blob();
}

export async function downloadPresentationPptx(
  presentation: Presentation,
  onProgress?: (current: number, total: number) => void
): Promise<{ fileName: string; byteLength: number }> {
  const blob = await exportPresentationToPptxBlob(presentation, onProgress);
  const safeBase =
    presentation.title
      .replace(/[\\/:*?"<>|]+/g, "")
      .trim()
      .slice(0, 60) || "presentation";
  const fileName = `${safeBase}.pptx`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);

  return { fileName, byteLength: blob.size };
}
