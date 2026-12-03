/**
 * Bundled BadkamerXXL catalogue (tiles with images, products from offers and
 * their variants), gathered from badkamerxxl.nl on 3 December 2026.
 * Data: src/data/badkamerxxl-catalog.json, tile images: public/tegels/.
 */
import data from "@/data/badkamerxxl-catalog.json";
import type { CatalogItem, TileItemRef } from "./types";

export const XXL_IMPORT_SET = "badkamerxxl-2026-12-03";

export const XXL_ITEMS: CatalogItem[] = data as unknown as CatalogItem[];

/**
 * Brings a stored catalogue up to date with the bundled data of this app version:
 * - items still in the catalogue get the bundled fields (new prices, photos),
 * - items never seen before are added,
 * - items the user deleted (seen before, now missing) stay deleted.
 * Returns the new catalogue and the ids seen so far.
 */
export function syncXxlCatalog(
  items: CatalogItem[],
  seen: ReadonlySet<string>,
): { items: CatalogItem[]; seen: Set<string> } {
  const byId = new Map(items.map((item) => [item.id, item]));
  for (const item of XXL_ITEMS) {
    const current = byId.get(item.id);
    if (current) byId.set(item.id, { ...current, ...item });
    else if (!seen.has(item.id)) byId.set(item.id, item);
  }
  return { items: [...byId.values()], seen: new Set([...seen, ...XXL_ITEMS.map((i) => i.id)]) };
}

/** Bump when src/data/badkamerxxl-catalog.json changes, so stored catalogues are synced. */
export const XXL_DATA_VERSION = "2026-12-03c";

/** Adds missing bundled items and refreshes bundled fields of existing ones (no duplicates). */
export function mergeXxlCatalog(items: CatalogItem[]): CatalogItem[] {
  const merged = new Map(items.map((item) => [item.id, item]));
  for (const item of XXL_ITEMS) merged.set(item.id, { ...merged.get(item.id), ...item });
  return [...merged.values()];
}

export function tileRef(item: CatalogItem): TileItemRef {
  return {
    id: item.id,
    naam: item.naam,
    w: item.breedte || 60,
    h: item.hoogte || item.breedte || 60,
    textuur: item.textuur ?? null,
    glans: item.glans ?? false,
    url: item.url,
  };
}

/** Price per m² with the box price, for labels. */
export function tilePriceLabel(item: CatalogItem, euro: (n: number) => string): string {
  const box =
    item.doosPrijs && item.doosM2
      ? ` · doos ${euro(item.doosPrijs)} (${String(item.doosM2).replace(".", ",")} m²)`
      : "";
  return `${euro(item.prijs)}/m²${box}`;
}
