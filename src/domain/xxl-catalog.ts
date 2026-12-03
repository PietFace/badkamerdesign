/**
 * Bundled BadkamerXXL catalogue (tiles with images, products from offers and
 * their variants), gathered from badkamerxxl.nl on 3 December 2026.
 * Data: src/data/badkamerxxl-catalog.json, tile images: public/tegels/.
 */
import data from "@/data/badkamerxxl-catalog.json";
import type { CatalogItem, TileItemRef } from "./types";

export const XXL_IMPORT_SET = "badkamerxxl-2026-12-03";

export const XXL_ITEMS: CatalogItem[] = data as unknown as CatalogItem[];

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
    item.doosPrijs && item.doosM2 ? ` · doos ${euro(item.doosPrijs)} (${String(item.doosM2).replace(".", ",")} m²)` : "";
  return `${euro(item.prijs)}/m²${box}`;
}
