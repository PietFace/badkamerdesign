import type { CatalogItem, ProductLook } from "./types";

/** Front colours of the furniture series in the catalogue (Mondiaz Kurve). */
const FRONTS: Record<string, string> = {
  walnut: "#5a3825",
  oak: "#b98c5c",
  dusk: "#8c7a4c",
  ruby: "#8b3226",
  shadow: "#4c5044",
};
const SINKS: Record<string, string> = {
  talc: "#eeeae3",
  frappe: "#d9cab6",
  glace: "#e4e6e3",
  lava: "#55524e",
  opalo: "#dfe3df",
  ostra: "#cfc9bf",
};

/** Metal and lacquer finishes as they appear in product names, most specific first. */
const FINISHES: [RegExp, string][] = [
  [/carbon black|gun ?metal black/, "#2c2c2e"],
  [/gun ?metal/, "#4d4c4b"],
  [/champagne/, "#cdb48c"],
  [/brons|koper/, "#b26f52"],
  [/goud|messing|gold/, "#c8a457"],
  [/bruin/, "#6b4a3a"],
  [/nikkel|nickel|staal|rvs/, "#bab6af"],
  [/antraciet/, "#3b3d3f"],
  [/zwart/, "#1e1e1f"],
  [/wit/, "#f2f2ef"],
  [/chroom/, "#d9dbdd"],
];

export function finishColour(name: string): string | null {
  const n = name.toLowerCase();
  return FINISHES.find(([re]) => re.test(n))?.[1] ?? null;
}

function seriesOf(n: string): ProductLook["serie"] {
  if (/\bkurve\b/.test(n)) return "kurve";
  if (/\barancia\b/.test(n)) return "arancia";
  if (/\bregn\b.*nis\b/.test(n)) return "regn";
  if (/alvoro pure inloopdouche/.test(n)) return "alvoro-pure";
  if (/\bclou\b/.test(n)) return "clou";
  if (/\belara\b/.test(n)) return "elara";
  return null;
}

/** What the linked catalogue item tells about the look, read from its name. */
export function lookFromItem(item: CatalogItem): ProductLook | null {
  const n = item.naam.toLowerCase();
  const front = Object.keys(FRONTS).find((k) => new RegExp(`\\b${k}\\b`).test(n));
  const sink = Object.keys(SINKS).find((k) => new RegExp(`\\b${k}\\b`).test(n));
  const ronding = /ronding links en rechts/.test(n)
    ? "beide"
    : /ronding links/.test(n)
      ? "links"
      : /ronding rechts/.test(n)
        ? "rechts"
        : null;
  const m = n.match(/wastafel (dubbel|links|midden|rechts)/);
  const wasbak = m ? (m[1] as ProductLook["wasbak"]) : null;
  const gaten = n.match(/(zonder|\d) kraanga/);
  const look: ProductLook = {
    front: front ? (FRONTS[front] ?? null) : null,
    sink: sink ? (SINKS[sink] ?? null) : null,
    ronding,
    wasbak,
    serie: seriesOf(n) ?? null,
    kraangaten: gaten ? (gaten[1] === "zonder" ? 0 : Number(gaten[1])) : null,
  };
  const serie = look.serie;
  if (serie === "alvoro-pure") {
    const profiel = n.match(/&\s*(.+?)\s+profiel/)?.[1] ?? "chroom";
    look.afwerking = finishColour(profiel);
    look.glas = /raster/.test(n)
      ? "raster"
      : /rookglas/.test(n)
        ? "rookglas"
        : /matglas/.test(n)
          ? "matglas"
          : "helder";
    look.rondom = /rondom/.test(n) || look.glas === "raster";
    look.raster = look.glas === "raster" ? (/vierkant/.test(n) ? "vierkant" : "lijn") : null;
    look.paneel = item.breedte > 0 ? item.breedte : null;
  } else if (serie === "regn" || serie === "elara") {
    look.afwerking = finishColour(n.split(" - ").slice(1).join(" ") || n);
  }
  const w = n.match(
    /(cloud|big large|big medium|big small|big|stor large|stor medium|stor small|stor|grunne|leaf|lagom)\b[^-]*wastafel/,
  );
  if (w) look.wastafel = w[1]!;
  return serie || look.front || look.sink || look.ronding || look.wasbak ? look : null;
}

/** Variant that matches the item, if the type has enkel/dubbel. */
export function variantFromItem(item: CatalogItem, current: string | null): string | null {
  if (current !== "enkel" && current !== "dubbel") return current;
  return /\bdubbel\b/i.test(item.naam) ? "dubbel" : "enkel";
}
