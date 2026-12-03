import data from "@/data/may-badkamerxxl.json";
import type { CatalogItem, KraanCategorie, KraanFinish } from "./types";

export const MAY_IMPORT_SET = "badkamerxxl-may-2026-12-03";
export const MAY_SOURCE =
  "Bron: BadkamerXXL, prijzen opgehaald 3 december 2026 (kan Black Friday-prijs bevatten)";
export const MAY_COLOURS: Record<string, { finish: KraanFinish; label: string }> = {
  C: { finish: "chroom", label: "chroom" },
  N: { finish: "nikkel", label: "geborsteld nickel PVD" },
  G: { finish: "goud", label: "geborsteld mat goud PVD" },
  K: { finish: "koper", label: "geborsteld mat koper PVD" },
  CB: { finish: "carbon-black", label: "geborsteld carbon black PVD" },
};
export const KRAAN_CATEGORIES: KraanCategorie[] = [
  "wastafelkraan",
  "inbouwdeel-wastafelkraan",
  "fonteinkraan",
  "fonteinkraan-combiset",
  "regendoucheset-opbouw",
  "regendoucheset-inbouw",
  "douchethermostaat",
  "badthermostaat",
  "glijstang-handdoucheset",
  "losse-douche",
  "onderdeel",
];
export const MAY_ITEMS: CatalogItem[] = data.flatMap((model) =>
  model.i.map((v) => {
    const code = String(v[0]);
    const colour = MAY_COLOURS[code];
    const slug = String(v[2]);
    return {
      id: `bxxl-may-${slug}`,
      naam: `May ${model.m}${colour ? ` – ${colour.label}` : ""}`,
      typeId: "kraan",
      kind: "kraan" as const,
      categorie: model.c as KraanCategorie,
      serie: model.s as "Forma" | "Stilo" | null,
      ...(colour ? { kleur: colour.finish } : {}),
      merk: "May",
      breedte: 0,
      diepte: 0,
      hoogte: 0,
      prijs: Number(v[1]),
      url: `https://www.badkamerxxl.nl/may-${slug}`,
      notities: MAY_SOURCE,
      bron: MAY_SOURCE,
      bronDatum: "2026-12-03",
      importSet: MAY_IMPORT_SET,
      voorbeeld: false,
      modelUrl: null,
    };
  }),
);
const models = new Map<string, string>(
  data.flatMap((model) =>
    model.i.map((v) => [`bxxl-may-${String(v[2])}`, `May ${model.m}`] as const),
  ),
);
export function fittingModel(item: CatalogItem): string {
  // Other loose parts: the shop name without its last " - colour" part groups the variants.
  if (item.kind === "toebehoren" && item.kleurNaam) return item.naam.replace(/ - [^-]*$/, "");
  return models.get(item.id) ?? item.naam.split(" – ")[0] ?? item.naam;
}
export function mergeMayCatalog(items: CatalogItem[]): CatalogItem[] {
  const merged = new Map(items.map((item) => [item.id, item]));
  for (const item of MAY_ITEMS) merged.set(item.id, { ...merged.get(item.id), ...item });
  return [...merged.values()];
}
export function siblingVariant(
  item: CatalogItem,
  colour: KraanFinish,
  catalog: CatalogItem[],
): CatalogItem | undefined {
  return catalog.find(
    (c) =>
      c.kind === "kraan" &&
      c.importSet === item.importSet &&
      fittingModel(c) === fittingModel(item) &&
      c.kleur === colour,
  );
}
export function fittingOptions(typeId: string, catalog: CatalogItem[]): CatalogItem[] {
  return catalog.filter((item) => {
    if (item.kind !== "kraan") return false;
    const c = item.categorie;
    if (typeId === "wastafelmeubel" || typeId === "losse-wastafel")
      return (
        c === "wastafelkraan" || (c === "inbouwdeel-wastafelkraan" && item.kleur !== undefined)
      );
    if (typeId === "fontein") return c === "fonteinkraan" || c === "fonteinkraan-combiset";
    if (typeId === "inloopdouche" || typeId === "douchecabine")
      return (
        c === "regendoucheset-opbouw" ||
        c === "regendoucheset-inbouw" ||
        c === "douchethermostaat" ||
        c === "glijstang-handdoucheset"
      );
    if (typeId === "ligbad" || typeId === "vrijstaand-bad")
      return (
        c === "badthermostaat" ||
        (c === "regendoucheset-opbouw" && item.naam.includes("met baduitloop"))
      );
    return false;
  });
}
export function requiredBasinPart(
  item: CatalogItem,
  catalog: CatalogItem[],
): CatalogItem | undefined {
  if (
    !/inbouw/i.test(fittingModel(item)) ||
    !["wastafelkraan", "inbouwdeel-wastafelkraan"].includes(item.categorie ?? "")
  )
    return undefined;
  if (item.url.includes("incl-inbouwbox")) return undefined;
  return catalog.find((c) => fittingModel(c) === "May inbouwdeel t.b.v. inbouw wastafelkraan");
}
