import { placeInRoom } from "@/domain/geometry";
import { newId } from "@/domain/design-ops";
import type { CatalogItem, PlacedProduct, Room } from "@/domain/types";
import type { ProductTypeDef } from "./types";

/**
 * Product type registry. Every file in ./types that default-exports a
 * ProductTypeDef is picked up automatically: adding a product = adding one file.
 */
const modules = import.meta.glob<{ default: ProductTypeDef }>("./types/*.tsx", { eager: true });

export const PRODUCT_TYPES: ProductTypeDef[] = Object.values(modules)
  .map((m) => m.default)
  .sort((a, b) => a.order - b.order);

const byId = new Map(PRODUCT_TYPES.map((t) => [t.id, t]));

export function productType(id: string): ProductTypeDef | undefined {
  return byId.get(id);
}

export function typeLabel(id: string): string {
  return byId.get(id)?.label ?? id;
}

export function typeCollides(id: string): boolean {
  return byId.get(id)?.collides ?? true;
}

/** Accepts a type id or its Dutch label (for CSV import). */
export function resolveTypeId(value: string): string | null {
  const v = value.trim().toLowerCase();
  const hit = PRODUCT_TYPES.find((t) => t.id === v || t.label.toLowerCase() === v);
  return hit ? hit.id : null;
}

export function clampToRange(value: number, [min, max]: [number, number]): number {
  return Math.min(Math.max(value, min), max);
}

/** Size a product takes from a catalogue item, kept inside the type's ranges. */
export function sizeFromCatalog(def: ProductTypeDef, item: CatalogItem) {
  return {
    width: item.breedte > 0 ? clampToRange(item.breedte, def.ranges.width) : def.defaults.width,
    depth: item.diepte > 0 ? clampToRange(item.diepte, def.ranges.depth) : def.defaults.depth,
    height: item.hoogte > 0 ? clampToRange(item.hoogte, def.ranges.height) : def.defaults.height,
  };
}

/** New product of a type with its defaults, snapped into the room around (x, y). */
export function createPlacedProduct(typeId: string, room: Room, x: number, y: number): PlacedProduct | null {
  const def = byId.get(typeId);
  if (!def) return null;
  const product: PlacedProduct = {
    id: newId(),
    typeId,
    x,
    y,
    rotation: 0,
    ...def.defaults,
    variant: def.variants?.[0]?.id ?? null,
    catalogItemId: null,
  };
  return { ...product, ...placeInRoom(product, room, x, y) };
}
