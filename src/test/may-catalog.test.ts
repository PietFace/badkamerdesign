import { beforeEach, describe, expect, it } from "vitest";
import data from "@/data/may-badkamerxxl.json";
import { catalogToCsv, parseCatalogCsv } from "@/domain/catalog-csv";
import {
  createEmptyDesign,
  duplicateProduct,
  migrateDesign,
  removeProduct,
  setFitting,
  switchFittingColour,
  updateFitting,
} from "@/domain/design-ops";
import {
  fittingModel,
  fittingOptions,
  MAY_COLOURS,
  MAY_IMPORT_SET,
  MAY_ITEMS,
  MAY_SOURCE,
  mergeMayCatalog,
  requiredBasinPart,
} from "@/domain/may-catalog";
import { computePrice } from "@/domain/pricing";
import { createSampleDesign, SAMPLE_CATALOG } from "@/domain/sample";
import type { CatalogItem, Design } from "@/domain/types";
import { jsonExporter } from "@/export/json";
import { LocalStorageCatalogRepository, LocalStorageRepository } from "@/lib/storage/local-storage";
import { useEditorStore } from "@/store/editor-store";

function findItem(model: string, colour = "chroom"): CatalogItem {
  const item = MAY_ITEMS.find((i) => fittingModel(i) === `May ${model}` && i.kleur === colour);
  if (!item) throw new Error(`Missing ${model}/${colour}`);
  return item;
}
describe("bundled May catalogue", () => {
  it("contains exactly 252 unique variants from 52 models", () => {
    expect(data).toHaveLength(52);
    expect(MAY_ITEMS).toHaveLength(252);
    expect(new Set(MAY_ITEMS.map((i) => i.id)).size).toBe(252);
  });
  for (const code of ["C", "N", "G", "K", "CB"])
    it(`has exactly 50 variants in colour ${code}`, () => {
      const colour = MAY_COLOURS[code];
      if (!colour) throw new Error("Missing colour");
      expect(MAY_ITEMS.filter((i) => i.kleur === colour.finish)).toHaveLength(50);
    });
  it("contains two colourless installation parts", () => {
    expect(MAY_ITEMS.filter((i) => i.kleur === undefined)).toHaveLength(2);
  });
  it("preserves every supplied model, price, slug, category, series and colour", () => {
    const expected = data.flatMap((m) =>
      m.i.map((v) => {
        const colour = MAY_COLOURS[String(v[0])];
        return {
          id: `bxxl-may-${String(v[2])}`,
          naam: `May ${m.m}${colour ? ` – ${colour.label}` : ""}`,
          categorie: m.c,
          serie: m.s,
          prijs: v[1],
          url: `https://www.badkamerxxl.nl/may-${String(v[2])}`,
        };
      }),
    );
    expect(
      MAY_ITEMS.map(({ id, naam, categorie, serie, prijs, url }) => ({
        id,
        naam,
        categorie,
        serie,
        prijs,
        url,
      })),
    ).toEqual(expected);
    expect(
      MAY_ITEMS.every(
        (i) =>
          !i.voorbeeld &&
          i.kind === "kraan" &&
          i.breedte === 0 &&
          i.diepte === 0 &&
          i.hoogte === 0 &&
          i.bron === MAY_SOURCE &&
          i.notities === MAY_SOURCE &&
          i.bronDatum === "2026-12-03" &&
          i.importSet === "badkamerxxl-may-2026-12-03",
      ),
    ).toBe(true);
  });
  it("keeps literal + and / and exact source prices", () => {
    expect(
      findItem(
        "Forma combiset: Fonteinkraan model - designplug always open - designsifon - hoekstopkraan met aansluitslang",
      ).url,
    ).toBe(
      "https://www.badkamerxxl.nl/may-forma-combiset+-fonteinkraan-model-s-designplug-always-open-designsifon-hoekstopkraan-met-aansluitslang-chroom6803151",
    );
    const part = MAY_ITEMS.find(
      (i) => i.id === "bxxl-may-toebehoren-inbouwbox-tbv-wastafelmengkraan-l/r-grijs6800998",
    );
    expect(part?.prijs).toBe(143.99);
    expect(part?.url).toBe(
      "https://www.badkamerxxl.nl/may-toebehoren-inbouwbox-tbv-wastafelmengkraan-l/r-grijs6800998",
    );
    expect(
      findItem(
        "thermostatische inbouw doucheset - wandarm - 3-standen handdouche - glijstang",
        "goud",
      ).prijs,
    ).toBe(1301.96);
  });
  it("round-trips every new CSV field even when kraan is not a registered room product", () => {
    const result = parseCatalogCsv(catalogToCsv(MAY_ITEMS), () => null);
    expect(result.skipped).toBe(0);
    expect(result.items).toEqual(MAY_ITEMS);
  });
});

describe("one-time catalogue import", () => {
  beforeEach(() => localStorage.clear());
  it("imports on first load and never resurrects deleted items", async () => {
    const repository = new LocalStorageCatalogRepository();
    const first = await repository.list();
    expect(first.filter((i) => i.importSet === MAY_IMPORT_SET)).toHaveLength(252);
    await repository.saveAll(first.filter((i) => i.kleur !== "carbon-black"));
    const reloaded = await new LocalStorageCatalogRepository().list();
    expect(reloaded.filter((i) => i.importSet === MAY_IMPORT_SET)).toHaveLength(202);
    expect(reloaded.filter((i) => i.kleur === "carbon-black")).toHaveLength(0);
    await repository.saveAll(reloaded.filter((i) => i.importSet !== MAY_IMPORT_SET));
    expect((await repository.list()).filter((i) => i.importSet === MAY_IMPORT_SET)).toHaveLength(0);
  });
  it("explicit reimport restores missing variants and exact prices without duplicates", () => {
    const tap = findItem("Forma wastafelkraan model S");
    const merged = mergeMayCatalog([...SAMPLE_CATALOG, { ...tap, prijs: 1 }]);
    expect(merged.find((i) => i.id === tap.id)?.prijs).toBe(143.99);
    expect(merged.filter((i) => i.kind === "kraan")).toHaveLength(252);
    expect(mergeMayCatalog(merged)).toEqual(merged);
    expect(merged.filter((i) => i.voorbeeld)).toEqual(SAMPLE_CATALOG);
  });
  it("migrates old saved gold finishes without losing products", async () => {
    const design = createSampleDesign();
    design.finishes.kraan = "goud";
    const { fittings: _fittings, ...old } = design;
    localStorage.setItem("badkamerschets.designs.v1", JSON.stringify([old]));
    const loaded = await new LocalStorageRepository().get(design.id);
    expect(loaded?.finishes.kraan).toBe("goud");
    expect(loaded?.products).toEqual(design.products);
    expect(loaded?.fittings).toEqual([]);
    expect(migrateDesign(old as Design).naam).toBe(design.naam);
  });
});

describe("design fittings", () => {
  it("adds a fitting without changing room product dimensions and counts price × quantity", () => {
    const tap = findItem("Forma wastafelkraan model S", "koper");
    const base = createEmptyDesign();
    base.pricing.includeTiles = false;
    const design = setFitting(base, tap.id, null, 3);
    expect(design.products).toEqual(base.products);
    expect(computePrice(design, MAY_ITEMS, (id) => id).total).toBe(649.77);
  });
  it("replaces attached taps and preserves loose parts", () => {
    const a = findItem("Forma wastafelkraan model S");
    const b = findItem("Stilo wastafelkraan verhoogd - model L");
    const loose = findItem("Hoekstopkraan");
    let d = setFitting(createSampleDesign(), a.id, "vb-p-meubel");
    d = setFitting(d, loose.id, null, 2);
    d = setFitting(d, b.id, "vb-p-meubel");
    expect(d.fittings).toHaveLength(2);
    expect(d.fittings.find((f) => f.attachedToProductId)?.catalogItemId).toBe(b.id);
    expect(d.fittings.find((f) => f.attachedToProductId === null)?.quantity).toBe(2);
  });
  it("switches attached May fittings to the same model and new colour, not loose parts", () => {
    const tap = findItem("Forma wastafelkraan model S");
    const loose = findItem("Hoekstopkraan");
    let d = setFitting(createSampleDesign(), tap.id, "vb-p-meubel", 2);
    d = setFitting(d, loose.id, null);
    const next = switchFittingColour(d, "nikkel", MAY_ITEMS);
    expect(next.fittings.find((f) => f.attachedToProductId)?.catalogItemId).toBe(
      findItem("Forma wastafelkraan model S", "nikkel").id,
    );
    expect(next.fittings.find((f) => f.attachedToProductId)?.quantity).toBe(2);
    expect(next.fittings.find((f) => !f.attachedToProductId)?.catalogItemId).toBe(loose.id);
    expect(switchFittingColour(d, "mat-zwart", MAY_ITEMS).fittings).toEqual(d.fittings);
  });
  it("copies and removes attached fittings with their host", () => {
    const d = setFitting(
      createSampleDesign(),
      findItem("Forma wastafelkraan model S").id,
      "vb-p-meubel",
    );
    const copy = duplicateProduct(d, "vb-p-meubel");
    expect(copy.design.fittings).toHaveLength(2);
    expect(copy.design.fittings.filter((f) => f.attachedToProductId === copy.newId)).toHaveLength(
      1,
    );
    expect(removeProduct(d, "vb-p-meubel").fittings).toHaveLength(0);
  });
  it("keeps quantity a positive whole number", () => {
    const d = setFitting(createEmptyDesign(), findItem("Hoekstopkraan").id, null);
    const fitting = d.fittings[0];
    if (!fitting) throw new Error("Missing fitting");
    expect(updateFitting(d, fitting.id, { quantity: 0 }).fittings[0]?.quantity).toBe(1);
  });
  it("limits bath options to bath thermostats and rain sets with bath spouts", () => {
    const options = fittingOptions("ligbad", MAY_ITEMS);
    expect(options).toHaveLength(20);
    expect(
      options.every(
        (i) =>
          i.categorie === "badthermostaat" ||
          (i.categorie === "regendoucheset-opbouw" && i.naam.includes("met baduitloop")),
      ),
    ).toBe(true);
    expect(fittingOptions("hangtoilet", MAY_ITEMS)).toHaveLength(0);
    expect(fittingOptions("fontein", MAY_ITEMS)).toHaveLength(40);
  });
  it("offers a basin installation part but does not duplicate an included Stilo box", () => {
    expect(
      requiredBasinPart(findItem("Forma Afbouwdeel inbouw wastafelmengkraan"), MAY_ITEMS)?.prijs,
    ).toBe(143.99);
    expect(requiredBasinPart(findItem("Stilo Inbouw wastafelkraan"), MAY_ITEMS)).toBeUndefined();
  });
  it("undoes and redoes fitting changes", () => {
    const d = createEmptyDesign();
    useEditorStore.getState().load(d);
    useEditorStore
      .getState()
      .apply((design) => setFitting(design, findItem("Hoekstopkraan").id, null, 2));
    expect(useEditorStore.getState().design?.fittings).toHaveLength(1);
    useEditorStore.getState().undo();
    expect(useEditorStore.getState().design?.fittings).toHaveLength(0);
    useEditorStore.getState().redo();
    expect(useEditorStore.getState().design?.fittings[0]?.quantity).toBe(2);
  });
  it("exports fittings and their referenced catalogue variants in JSON", async () => {
    const tap = findItem("Forma wastafelkraan model S", "goud");
    const d = setFitting(createEmptyDesign(), tap.id, null, 2);
    const exported = await jsonExporter.run(d, {
      catalog: MAY_ITEMS,
      canvas3d: null,
      typeLabel: (id) => id,
    });
    const text = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsText(exported.blob);
    });
    const payload = JSON.parse(text) as { design: Design; catalogItems: CatalogItem[] };
    expect(payload.design.fittings).toEqual(d.fittings);
    expect(payload.catalogItems).toEqual([tap]);
  });
});
