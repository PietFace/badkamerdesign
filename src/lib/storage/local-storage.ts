import { createSampleDesign, SAMPLE_CATALOG } from "@/domain/sample";
import type { CatalogItem, Design } from "@/domain/types";
import type { CatalogRepository, DesignRepository } from "./types";
import { migrateDesign } from "@/domain/design-ops";
import { MAY_IMPORT_SET, mergeMayCatalog } from "@/domain/may-catalog";
import { XXL_IMPORT_SET, mergeXxlCatalog } from "@/domain/xxl-catalog";

const DESIGNS_KEY = "badkamerschets.designs.v1";
const CATALOG_KEY = "badkamerschets.catalog.v1";
const IMPORTS_KEY = "badkamerschets.catalog.imports.v1";

function read<T>(key: string): T | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(key, JSON.stringify(value));
}

/** Designs in the browser's localStorage. Seeds the example design on first use. */
export class LocalStorageRepository implements DesignRepository {
  private all(): Design[] {
    const stored = read<Design[]>(DESIGNS_KEY);
    if (stored) return stored.map(migrateDesign);
    const seeded = [createSampleDesign()];
    write(DESIGNS_KEY, seeded);
    return seeded;
  }

  async list(): Promise<Design[]> {
    return [...this.all()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async get(id: string): Promise<Design | null> {
    return this.all().find((d) => d.id === id) ?? null;
  }

  async save(design: Design): Promise<void> {
    const all = this.all();
    const index = all.findIndex((d) => d.id === design.id);
    if (index >= 0) all[index] = design;
    else all.push(design);
    write(DESIGNS_KEY, all);
  }

  async remove(id: string): Promise<void> {
    write(
      DESIGNS_KEY,
      this.all().filter((d) => d.id !== id),
    );
  }
}

export class LocalStorageCatalogRepository implements CatalogRepository {
  async list(): Promise<CatalogItem[]> {
    const stored = read<CatalogItem[]>(CATALOG_KEY);
    const imports = read<string[]>(IMPORTS_KEY) ?? [];
    let items = stored ?? SAMPLE_CATALOG;
    // Bundled catalogues are added once; deleted items do not come back.
    const sets: [string, (i: CatalogItem[]) => CatalogItem[]][] = [
      [MAY_IMPORT_SET, mergeMayCatalog],
      [XXL_IMPORT_SET, mergeXxlCatalog],
    ];
    const missing = sets.filter(([id]) => !imports.includes(id));
    if (missing.length === 0) return items;
    for (const [, merge] of missing) items = merge(items);
    write(CATALOG_KEY, items);
    write(IMPORTS_KEY, [...imports, ...missing.map(([id]) => id)]);
    return items;
  }

  async saveAll(items: CatalogItem[]): Promise<void> {
    write(CATALOG_KEY, items);
  }
}
