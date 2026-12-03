import type { CatalogItem, ProductLook } from "./types";

/** Front colours of the furniture series in the catalogue (Mondiaz Kurve). */
const FRONTS: Record<string, string> = {
  walnut: "#5b3d2a",
  oak: "#b88a5c",
  dusk: "#8d8189",
  ruby: "#7b3434",
  shadow: "#4b4e4a",
};
const SINKS: Record<string, string> = { talc: "#ece9e3", frappe: "#d8c9b5" };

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
  const look: ProductLook = {
    front: front ? (FRONTS[front] ?? null) : null,
    sink: sink ? (SINKS[sink] ?? null) : null,
    ronding,
    wasbak,
  };
  return look.front || look.sink || look.ronding || look.wasbak ? look : null;
}

/** Variant that matches the item, if the type has enkel/dubbel. */
export function variantFromItem(item: CatalogItem, current: string | null): string | null {
  if (current !== "enkel" && current !== "dubbel") return current;
  return /\bdubbel\b/i.test(item.naam) ? "dubbel" : "enkel";
}
