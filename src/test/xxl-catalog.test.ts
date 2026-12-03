import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { computePrice } from "@/domain/pricing";
import { createEmptyDesign } from "@/domain/design-ops";
import { XXL_IMPORT_SET, XXL_ITEMS, mergeXxlCatalog, syncXxlCatalog, tileRef } from "@/domain/xxl-catalog";
import { LocalStorageCatalogRepository } from "@/lib/storage/local-storage";
import { PRODUCT_TYPES } from "@/products/registry";

describe("bundled BadkamerXXL catalogue", () => {
  it("has unique ids, prices and known kinds", () => {
    expect(new Set(XXL_ITEMS.map((i) => i.id)).size).toBe(XXL_ITEMS.length);
    expect(XXL_ITEMS.every((i) => typeof i.prijs === "number" && i.prijs > 0)).toBe(true);
    expect(XXL_ITEMS.every((i) => ["product", "tegel", "toebehoren"].includes(i.kind ?? ""))).toBe(true);
    expect(XXL_ITEMS.every((i) => i.url.startsWith("https://www.badkamerxxl.nl/"))).toBe(true);
  });

  it("places products only as registered room types", () => {
    const types = new Set(PRODUCT_TYPES.map((t) => t.id));
    expect(XXL_ITEMS.filter((i) => i.kind === "product").every((i) => types.has(i.typeId))).toBe(true);
  });

  it("gives every tile a size and points textures at bundled files", () => {
    const tiles = XXL_ITEMS.filter((i) => i.kind === "tegel");
    expect(tiles.length).toBeGreaterThan(180);
    expect(tiles.every((t) => t.breedte > 0 && t.hoogte > 0 && t.eenheid === "m2")).toBe(true);
    for (const t of tiles.filter((x) => x.textuur))
      expect(existsSync(resolve(__dirname, "../../public", t.textuur!))).toBe(true);
  });

  it("merges without duplicates", () => {
    const once = mergeXxlCatalog([]);
    expect(mergeXxlCatalog(once)).toHaveLength(once.length);
  });

  it("names the chosen tile and its price in the price indication", () => {
    const tile = XXL_ITEMS.find((i) => i.kind === "tegel")!;
    const d = createEmptyDesign();
    d.finishes.floor = { ...d.finishes.floor, item: tileRef(tile) };
    d.pricing.floorTilePrice = tile.prijs;
    const line = computePrice(d, [], (x) => x).lines.find((l) => l.id === "tiles-floor")!;
    expect(line.label).toContain(tile.naam);
    expect(line.url).toBe(tile.url);
  });
});

describe("one-time import of the BadkamerXXL set", () => {
  beforeEach(() => localStorage.clear());
  it("imports once and does not resurrect deleted items", async () => {
    const repo = new LocalStorageCatalogRepository();
    const first = await repo.list();
    expect(first.filter((i) => i.importSet === XXL_IMPORT_SET)).toHaveLength(XXL_ITEMS.length);
    await repo.saveAll(first.filter((i) => i.kind !== "toebehoren"));
    const again = await new LocalStorageCatalogRepository().list();
    expect(again.some((i) => i.kind === "toebehoren")).toBe(false);
  });
});

describe("syncing the bundled catalogue on app updates", () => {
  it("refreshes kept items, adds new ones and keeps deleted ones deleted", () => {
    const [a, b, c] = XXL_ITEMS;
    const seen = new Set([a!.id, b!.id]);
    // a kept with an old price, b deleted by the user, c new in this version
    const { items } = syncXxlCatalog([{ ...a!, prijs: 1 }], seen);
    expect(items.find((i) => i.id === a!.id)?.prijs).toBe(a!.prijs);
    expect(items.some((i) => i.id === b!.id)).toBe(false);
    expect(items.some((i) => i.id === c!.id)).toBe(true);
  });
});
