import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { Presentation, ThemeDesignTokens } from "@/lib/types";
import { createDemoPresentation } from "@/lib/styles/demo-deck";

interface MetaRecord {
  key: string;
  value: boolean;
}

interface SlideCraftDbSchema extends DBSchema {
  presentations: {
    key: string;
    value: Presentation;
    indexes: {
      "by-updated": number;
    };
  };
  customStyles: {
    key: string;
    value: ThemeDesignTokens;
    indexes: {
      "by-created": number;
    };
  };
  meta: {
    key: string;
    value: MetaRecord;
  };
}

const DB_NAME = "slidecraft-ai-db";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<SlideCraftDbSchema>> | null = null;

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof indexedDB !== "undefined";
}

async function getDb(): Promise<IDBPDatabase<SlideCraftDbSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<SlideCraftDbSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("presentations")) {
          const presentationsStore = db.createObjectStore("presentations", {
            keyPath: "id",
          });
          presentationsStore.createIndex("by-updated", "updatedAt");
        }
        if (!db.objectStoreNames.contains("customStyles")) {
          const stylesStore = db.createObjectStore("customStyles", {
            keyPath: "id",
          });
          stylesStore.createIndex("by-created", "createdAt");
        }
        if (!db.objectStoreNames.contains("meta")) {
          db.createObjectStore("meta", {
            keyPath: "key",
          });
        }
      },
    });
  }
  return dbPromise;
}

export async function ensureInitialSeed(): Promise<void> {
  if (!isBrowser()) return;
  const db = await getDb();
  const seeded = await db.get("meta", "seeded");
  if (seeded?.value) return;

  const existingCount = await db.count("presentations");
  if (existingCount === 0) {
    const demo = createDemoPresentation();
    await db.put("presentations", demo);
  }
  await db.put("meta", { key: "seeded", value: true });
}

export async function listPresentations(): Promise<Presentation[]> {
  if (!isBrowser()) return [];
  const db = await getDb();
  const all = await db.getAllFromIndex("presentations", "by-updated");
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getPresentation(
  id: string
): Promise<Presentation | undefined> {
  if (!isBrowser()) return undefined;
  const db = await getDb();
  return db.get("presentations", id);
}

export async function savePresentation(
  presentation: Presentation
): Promise<Presentation> {
  const updated: Presentation = {
    ...presentation,
    updatedAt: Date.now(),
  };
  if (!isBrowser()) return updated;
  const db = await getDb();
  await db.put("presentations", updated);
  return updated;
}

export async function renamePresentation(
  id: string,
  title: string
): Promise<Presentation | undefined> {
  if (!isBrowser()) return undefined;
  const db = await getDb();
  const existing = await db.get("presentations", id);
  if (!existing) return undefined;

  const trimmed = title.trim() || "Без названия";
  const next: Presentation = {
    ...existing,
    title: trimmed,
    updatedAt: Date.now(),
  };
  await db.put("presentations", next);
  return next;
}

export async function duplicatePresentation(
  id: string
): Promise<Presentation | undefined> {
  if (!isBrowser()) return undefined;
  const db = await getDb();
  const existing = await db.get("presentations", id);
  if (!existing) return undefined;

  const now = Date.now();
  const cloned: Presentation = {
    ...structuredClone(existing),
    id: crypto.randomUUID(),
    title: `${existing.title} (копия)`,
    createdAt: now,
    updatedAt: now,
  };
  await db.put("presentations", cloned);
  return cloned;
}

export async function deletePresentation(id: string): Promise<void> {
  if (!isBrowser()) return;
  const db = await getDb();
  await db.delete("presentations", id);
}

export async function listCustomStyles(): Promise<ThemeDesignTokens[]> {
  if (!isBrowser()) return [];
  const db = await getDb();
  const styles = await db.getAll("customStyles");
  return styles.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
}

export async function saveCustomStyle(
  style: ThemeDesignTokens
): Promise<ThemeDesignTokens> {
  const next: ThemeDesignTokens = {
    ...style,
    isCustom: true,
    createdAt: style.createdAt ?? Date.now(),
  };
  if (!isBrowser()) return next;
  const db = await getDb();
  await db.put("customStyles", next);
  return next;
}

export async function deleteCustomStyle(id: string): Promise<void> {
  if (!isBrowser()) return;
  const db = await getDb();
  await db.delete("customStyles", id);
}
