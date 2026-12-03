import { describe, expect, it } from "vitest";
import { buildFacets, filterByFacets, itemFacets } from "@/domain/catalog-facets";
import { XXL_ITEMS } from "@/domain/xxl-catalog";

const meubels = XXL_ITEMS.filter((i) => i.typeId === "wastafelmeubel");
const map = new Map(meubels.map((i) => [i.id, itemFacets(i)]));

describe("catalogusfilters", () => {
  it("haalt kenmerken uit de naam van een badmeubel", () => {
    const f = itemFacets(
      meubels.find((i) => /60cm - geen ronding - Cloud wastafel Midden Talc/.test(i.naam))!,
    );
    expect(f["breedte"]).toEqual(["60 cm"]);
    expect(f["ronding"]).toEqual(["Geen ronding"]);
    expect(f["wastafel"]).toEqual(["Cloud"]);
    expect(f["wasbak"]).toEqual(["Midden"]);
    expect(f["wastafelkleur"]).toEqual(["Talc"]);
  });
  it("combineert filters: OF binnen een filter, EN tussen filters", () => {
    const sel = { kleur: ["Oak", "Walnut"], breedte: ["120 cm"] };
    const r = filterByFacets(meubels, map, sel);
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((i) => /120cm/.test(i.naam) && /(Oak|Walnut)$/.test(i.naam))).toBe(true);
    const kleur = buildFacets(meubels, map, sel).find((f) => f.id === "kleur")!;
    // counts for kleur ignore the kleur filter itself, so other colours stay selectable
    expect(kleur.values.find((v) => v.value === "Ruby")!.count).toBeGreaterThan(0);
  });
  it("herkent glas en profiel bij inloopdouches", () => {
    const d = XXL_ITEMS.find((i) => /brons rookglas 100cm/.test(i.naam))!;
    const f = itemFacets(d);
    expect(f["glas"]).toEqual(["Brons rookglas"]);
    expect(f["profiel"]).toEqual(["Koper"]);
  });
});
