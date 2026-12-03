import { describe, expect, it } from "vitest";
import { catalogToCsv, parseCatalogCsv } from "@/domain/catalog-csv";
import { resizeProduct } from "@/domain/design-ops";
import { computePrice } from "@/domain/pricing";
import { createSampleDesign, SAMPLE_CATALOG } from "@/domain/sample";
import { designToDxf } from "@/export/dxf";

const label = (id: string) => id;

describe("prijsindicatie", () => {
  it("adds linked products, tiles per m² and fixed labour", () => {
    const d = createSampleDesign();
    d.openings = [];
    d.pricing = { includeTiles: true, floorTilePrice: 50, wallTilePrice: 40, includeLabour: true, labour: 2500 };
    const s = computePrice(d, SAMPLE_CATALOG, label);
    // Products 489 + 649 + 189 + 329; floor 5 m² × 50; walls 23.4 m² × 40; labour 2500.
    expect(s.floorArea).toBe(5);
    expect(s.wallArea).toBe(23.4);
    expect(s.total).toBe(1656 + 250 + 936 + 2500);
  });

  it("leaves tiles and labour out when switched off and does not count unlinked products", () => {
    const d = createSampleDesign();
    d.pricing = { ...d.pricing, includeTiles: false, includeLabour: false };
    d.products = d.products.map((p, i) => (i === 0 ? { ...p, catalogItemId: null } : p));
    const s = computePrice(d, SAMPLE_CATALOG, label);
    expect(s.total).toBe(649 + 189 + 329);
    expect(s.unpriced).toBe(1);
    expect(s.lines.every((l) => l.kind === "product")).toBe(true);
  });
});

describe("catalogus CSV", () => {
  it("round-trips items through export and import", () => {
    const { items, skipped } = parseCatalogCsv(catalogToCsv(SAMPLE_CATALOG), (t) => t);
    expect(skipped).toBe(0);
    expect(items.map((i) => [i.naam, i.typeId, i.breedte, i.prijs])).toEqual(
      SAMPLE_CATALOG.map((i) => [i.naam, i.typeId, i.breedte, i.prijs]),
    );
  });

  it("reads comma-separated files with quoted fields and skips unknown types", () => {
    const csv = 'naam,type,merk,breedte,diepte,hoogte,prijs,url,notities\n"Bad, groot",ligbad,X,180,80,60,"1.299,50",,\nOnbekend,vliegtuig,X,1,1,1,1,,\n';
    const r = parseCatalogCsv(csv, (t) => (t === "ligbad" ? t : null));
    expect(r.skipped).toBe(1);
    expect(r.items).toHaveLength(1);
    expect(r.items[0]).toMatchObject({ naam: "Bad, groot", breedte: 180, prijs: 1299.5 });
  });
});

describe("ontwerp", () => {
  it("keeps a product against its wall when it gets wider", () => {
    const d = createSampleDesign();
    const shower = d.products.find((p) => p.typeId === "inloopdouche")!;
    const next = resizeProduct(d, shower.id, { depth: 100 }).products.find((p) => p.id === shower.id)!;
    // Rotated 270°: depth runs along x, back against the left wall.
    expect(next.x - next.depth / 2).toBe(0);
  });
});

describe("DXF export", () => {
  it("writes mm coordinates with a layer per product type and closed outlines", () => {
    const dxf = designToDxf(createSampleDesign(), label);
    const lines = dxf.split("\r\n");
    expect(lines.at(-2)).toBe("EOF");
    for (const layer of ["WANDEN", "DEUREN", "RAMEN", "PRODUCT_HANGTOILET", "PRODUCT_INLOOPDOUCHE", "PRODUCT_WASTAFELMEUBEL", "PRODUCT_SPIEGEL"]) {
      expect(lines).toContain(layer);
    }
    // Vanity 80 × 46 cm against the top wall: x 1100–1900 mm, y 1540–2000 mm (origin bottom-left).
    const at = lines.indexOf("PRODUCT_WASTAFELMEUBEL", lines.indexOf("ENTITIES"));
    const block = lines.slice(at, at + 60).join(" ");
    expect(block).toContain("10 1100 20 2000");
    expect(block).toContain("10 1900 20 1540");
    // Closed polyline flag.
    expect(lines.slice(at, at + 12).join(" ")).toContain("70 1");
  });
});
