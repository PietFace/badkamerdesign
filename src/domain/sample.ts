import { createEmptyDesign } from "./design-ops";
import type { CatalogItem, Design } from "./types";

const VOORBEELD_URL = "https://www.badkamerxxl.nl/";

const item = (
  id: string,
  naam: string,
  typeId: string,
  breedte: number,
  diepte: number,
  hoogte: number,
  prijs: number,
): CatalogItem => ({
  id,
  naam: `Voorbeeld – ${naam}`,
  typeId,
  merk: "Voorbeeldmerk",
  breedte,
  diepte,
  hoogte,
  prijs,
  url: VOORBEELD_URL,
  notities: "Voorbeeldproduct – vervang door een eigen product.",
  voorbeeld: true,
  modelUrl: null,
});

/** Example catalogue items. Names, prices and links are placeholders, not real products. */
export const SAMPLE_CATALOG: CatalogItem[] = [
  item("vb-inloopdouche-120", "Inloopdouche glaswand 120 cm", "inloopdouche", 120, 90, 200, 489),
  item("vb-hangtoilet", "Hangtoilet randloos met zitting", "hangtoilet", 36, 53, 40, 329),
  item("vb-wastafelmeubel-80", "Wastafelmeubel 80 cm", "wastafelmeubel", 80, 46, 55, 649),
  item("vb-wastafelmeubel-120", "Wastafelmeubel 120 cm dubbel", "wastafelmeubel", 120, 46, 55, 999),
  item("vb-spiegel-80", "Spiegel met verlichting 80 × 70", "spiegel", 80, 3, 70, 189),
  item("vb-losse-wastafel", "Fontein / losse wastafel 50 cm", "losse-wastafel", 50, 40, 15, 149),
  item("vb-douchecabine-90", "Douchecabine kwartrond 90 × 90", "douchecabine", 90, 90, 200, 549),
  item("vb-ligbad-170", "Ligbad 170 × 75", "ligbad", 170, 75, 58, 459),
  item("vb-vrijstaand-bad", "Vrijstaand bad 170 × 80", "vrijstaand-bad", 170, 80, 60, 1199),
  item("vb-radiator", "Designradiator 50 × 120", "designradiator", 50, 8, 120, 279),
  item("vb-hoge-kast", "Hoge kast 40 × 170", "hoge-kast", 40, 35, 170, 349),
];

export const SAMPLE_DESIGN_ID = "voorbeeld-badkamer-250x200";

export function createSampleDesign(now = new Date()): Design {
  const base = createEmptyDesign(now);
  return {
    ...base,
    id: SAMPLE_DESIGN_ID,
    naam: "Voorbeeld – badkamer 250×200",
    klantnaam: "Voorbeeldklant",
    adres: "Voorbeeldstraat 1, Utrecht",
    openings: [
      {
        id: "vb-deur",
        kind: "door",
        wall: "bottom",
        offset: 160,
        width: 80,
        height: 210,
        sillHeight: 0,
        hinge: "end",
        opensInward: true,
      },
      {
        id: "vb-raam",
        kind: "window",
        wall: "right",
        offset: 10,
        width: 35,
        height: 60,
        sillHeight: 160,
        hinge: "start",
        opensInward: true,
      },
    ],
    products: [
      {
        id: "vb-p-douche",
        typeId: "inloopdouche",
        x: 45,
        y: 60,
        rotation: 270,
        width: 120,
        depth: 90,
        height: 200,
        elevation: 0,
        variant: null,
        catalogItemId: "vb-inloopdouche-120",
      },
      {
        id: "vb-p-meubel",
        typeId: "wastafelmeubel",
        x: 150,
        y: 23,
        rotation: 0,
        width: 80,
        depth: 46,
        height: 55,
        elevation: 30,
        variant: "enkel",
        catalogItemId: "vb-wastafelmeubel-80",
      },
      {
        id: "vb-p-spiegel",
        typeId: "spiegel",
        x: 150,
        y: 1.5,
        rotation: 0,
        width: 80,
        depth: 3,
        height: 70,
        elevation: 110,
        variant: "spiegel",
        catalogItemId: "vb-spiegel-80",
      },
      {
        id: "vb-p-toilet",
        typeId: "hangtoilet",
        x: 223.5,
        y: 95,
        rotation: 90,
        width: 36,
        depth: 53,
        height: 40,
        elevation: 0,
        variant: null,
        catalogItemId: "vb-hangtoilet",
      },
    ],
  };
}
