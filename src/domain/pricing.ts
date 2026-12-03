import { floorAreaM2, wallTileAreaM2 } from "./geometry";
import type { CatalogItem, Design } from "./types";

export interface PriceLine {
  id: string;
  kind: "product" | "tiles" | "labour";
  label: string;
  detail: string;
  /** null = no price known (product not linked to a catalogue item). */
  amount: number | null;
  url: string;
}

export interface PriceSummary {
  lines: PriceLine[];
  total: number;
  floorArea: number;
  wallArea: number;
  unpriced: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Price indication: linked products + optional tiles (€/m² × area) + optional fixed labour. */
export function computePrice(
  design: Design,
  catalog: CatalogItem[],
  typeLabel: (typeId: string) => string,
): PriceSummary {
  const lines: PriceLine[] = [];
  let unpriced = 0;
  for (const p of design.products) {
    const item = p.catalogItemId ? catalog.find((c) => c.id === p.catalogItemId) : undefined;
    if (!item) unpriced++;
    lines.push({
      id: p.id,
      kind: "product",
      label: item ? item.naam : typeLabel(p.typeId),
      detail: `${item?.merk ? `${item.merk} · ` : ""}${p.width} × ${p.depth} × ${p.height} cm`,
      amount: item ? item.prijs : null,
      url: item?.url ?? "",
    });
  }
  const floorArea = round2(floorAreaM2(design.room));
  const wallArea = round2(
    wallTileAreaM2(design.room, design.openings, design.finishes.wallTileHeight),
  );
  if (design.pricing.includeTiles) {
    lines.push({
      id: "tiles-floor",
      kind: "tiles",
      label: "Vloertegels",
      detail: `${formatM2(floorArea)} × ${formatEuro(design.pricing.floorTilePrice)}/m²`,
      amount: round2(floorArea * design.pricing.floorTilePrice),
      url: "",
    });
    lines.push({
      id: "tiles-wall",
      kind: "tiles",
      label: "Wandtegels",
      detail: `${formatM2(wallArea)} × ${formatEuro(design.pricing.wallTilePrice)}/m²`,
      amount: round2(wallArea * design.pricing.wallTilePrice),
      url: "",
    });
  }
  if (design.pricing.includeLabour) {
    lines.push({
      id: "labour",
      kind: "labour",
      label: "Arbeid",
      detail: "Vast bedrag",
      amount: design.pricing.labour,
      url: "",
    });
  }
  const total = round2(lines.reduce((sum, l) => sum + (l.amount ?? 0), 0));
  return { lines, total, floorArea, wallArea, unpriced };
}

export function formatEuro(amount: number): string {
  return new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" }).format(amount);
}

export function formatM2(area: number): string {
  return `${new Intl.NumberFormat("nl-NL", { maximumFractionDigits: 2 }).format(area)} m²`;
}
