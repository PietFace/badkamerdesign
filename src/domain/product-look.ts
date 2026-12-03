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
    serie: /\bkurve\b/.test(n) ? "kurve" : null,
    kraangaten: gaten ? (gaten[1] === "zonder" ? 0 : Number(gaten[1])) : null,
  };
  return look.front || look.sink || look.ronding || look.wasbak ? look : null;
}

/** Variant that matches the item, if the type has enkel/dubbel. */
export function variantFromItem(item: CatalogItem, current: string | null): string | null {
  if (current !== "enkel" && current !== "dubbel") return current;
  return /\bdubbel\b/i.test(item.naam) ? "dubbel" : "enkel";
}
