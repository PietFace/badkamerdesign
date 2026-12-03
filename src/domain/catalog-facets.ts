import type { CatalogItem } from "./types";

export interface FacetValue {
  value: string;
  count: number;
}
export interface Facet {
  id: string;
  label: string;
  values: FacetValue[];
}
export type FacetSelection = Record<string, string[]>;

const LABELS: Record<string, string> = {
  merk: "Merk",
  serie: "Serie",
  breedte: "Breedte",
  maat: "Maat",
  kleur: "Kleur",
  ronding: "Ronding",
  wastafel: "Wastafel",
  wasbak: "Plek wasbak",
  wastafelkleur: "Kleur wastafel",
  kraangat: "Kraangaten",
  glas: "Glas",
  profiel: "Profiel",
  uitvoering: "Uitvoering",
};
const ORDER = Object.keys(LABELS);

const SIZE = /^[\d.,]+\s*m2$|^\d+([.,]\d+)?\s*(x\s*\d+([.,]\d+)?\s*)*cm$|^\d+x\d+$/i;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Properties of one item, read from its fields and the parts of its name. */
export function itemFacets(item: CatalogItem): Record<string, string[]> {
  const f: Record<string, string[]> = {};
  const add = (k: string, v: string | null | undefined) => {
    const t = v?.trim();
    if (!t) return;
    const list = (f[k] ??= []);
    if (!list.includes(t)) list.push(t);
  };
  add("merk", item.merk);
  add("serie", item.groep ?? null);
  if (item.breedte > 0 && item.kind !== "tegel") add("breedte", `${Math.round(item.breedte)} cm`);

  const n = item.naam;
  const glas = n.match(
    /\b(brons rookglas|rookglas|half matglas|matglas|helder glas|ribbelglas|raster)\b/i,
  );
  if (glas) add("glas", cap(glas[1]!.toLowerCase()));
  const profiel = n.match(/&\s*(.+?)\s+profiel(\s+rondom)?/i);
  if (profiel)
    add(
      "profiel",
      cap(profiel[1]! + (profiel[2] ?? "")).replace(/ raster$| vierkant raster$/i, ""),
    );

  const parts = item.naam.split(/\s+[-–]\s+/).slice(1);
  parts.forEach((raw, i) => {
    const p = raw.trim();
    const l = p.toLowerCase();
    if (/ronding/.test(l)) add("ronding", cap(p));
    else if (/kraangat/.test(l)) add("kraangat", cap(p));
    else if (/wastafel/.test(l)) {
      const m = p.match(/^(.*?)\s*wastafel\s*(.*)$/i);
      if (m) {
        add("wastafel", m[1] || "Wastafel");
        const rest = m[2]!.split(/\s+/).filter((w) => w && w !== "/");
        const pos = rest.filter((w) => /^(dubbel|links|midden|rechts)$/i.test(w));
        const kleur = rest.filter((w) => !/^(dubbel|links|midden|rechts)$/i.test(w));
        if (pos.length) add("wasbak", pos.map(cap).join(" / "));
        if (kleur.length) add("wastafelkleur", kleur.join(" "));
      }
    } else if (SIZE.test(p)) add("maat", p);
    else if (i === parts.length - 1) add("kleur", p);
    else add("uitvoering", cap(p));
  });
  if (!f["kleur"] && item.kleurNaam && !SIZE.test(item.kleurNaam)) add("kleur", item.kleurNaam);
  return f;
}

const natural = (a: string, b: string) => a.localeCompare(b, "nl", { numeric: true });

/** Items that match every facet (any of the chosen values within a facet). */
export function filterByFacets(
  items: CatalogItem[],
  facets: Map<string, Record<string, string[]>>,
  sel: FacetSelection,
  skip?: string,
): CatalogItem[] {
  const active = Object.entries(sel).filter(([k, v]) => k !== skip && v.length);
  if (!active.length) return items;
  return items.filter((it) => {
    const f = facets.get(it.id)!;
    return active.every(([k, v]) => (f[k] ?? []).some((x) => v.includes(x)));
  });
}

/** Facets with at least two values, counted over the items matching the other facets. */
export function buildFacets(
  items: CatalogItem[],
  facets: Map<string, Record<string, string[]>>,
  sel: FacetSelection,
): Facet[] {
  const keys = new Set<string>();
  for (const it of items) for (const k of Object.keys(facets.get(it.id)!)) keys.add(k);
  const out: Facet[] = [];
  for (const k of ORDER.filter((o) => keys.has(o))) {
    const all = new Set<string>();
    for (const it of items) for (const v of facets.get(it.id)![k] ?? []) all.add(v);
    if (all.size < 2) continue;
    const counts = new Map<string, number>();
    for (const it of filterByFacets(items, facets, sel, k))
      for (const v of facets.get(it.id)![k] ?? []) counts.set(v, (counts.get(v) ?? 0) + 1);
    out.push({
      id: k,
      label: LABELS[k]!,
      values: [...all].sort(natural).map((value) => ({ value, count: counts.get(value) ?? 0 })),
    });
  }
  return out;
}
