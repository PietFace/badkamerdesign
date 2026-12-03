import { Check, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  buildFacets,
  filterByFacets,
  itemFacets,
  type Facet,
  type FacetSelection,
} from "@/domain/catalog-facets";
import { formatEuro } from "@/domain/pricing";
import type { CatalogItem } from "@/domain/types";
import { cn } from "@/lib/utils";
import { ProductPhoto } from "./ProductPhoto";

const PAGE = 60;
type Sort = "relevant" | "prijs-op" | "prijs-af" | "breedte";

/** Every word of the search must occur in the name, brand or series. */
export function matchesSearch(item: CatalogItem, search: string): boolean {
  const hay = `${item.naam} ${item.merk} ${item.groep ?? ""}`.toLowerCase();
  return search
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => (/^\d+$/.test(w) ? new RegExp(`(^|\\D)${w}(\\D|$)`).test(hay) : hay.includes(w)));
}

function FacetGroup({
  facet,
  chosen,
  onToggle,
}: {
  facet: Facet;
  chosen: string[];
  onToggle(v: string): void;
}) {
  const [all, setAll] = useState(false);
  const many = facet.values.length > 8;
  const shown = many && !all ? facet.values.slice(0, 6) : facet.values;
  return (
    <fieldset className="border-b border-border pb-3">
      <legend className="mb-1.5 text-xs font-bold uppercase tracking-normal text-muted-foreground">
        {facet.label}
      </legend>
      <div className="space-y-0.5">
        {shown.map((v) => {
          const on = chosen.includes(v.value);
          return (
            <button
              key={v.value}
              type="button"
              onClick={() => onToggle(v.value)}
              disabled={!on && v.count === 0}
              className={cn(
                "flex min-h-9 w-full items-center gap-2 rounded px-1.5 text-left text-sm hover:bg-accent disabled:opacity-40",
                on && "font-semibold",
              )}
            >
              <span
                className={cn(
                  "flex size-4 shrink-0 items-center justify-center rounded border",
                  on ? "border-primary bg-primary text-primary-foreground" : "border-input",
                )}
              >
                {on && <Check className="size-3" />}
              </span>
              <span className="min-w-0 flex-1 truncate">{v.value}</span>
              <span className="text-xs tabular-nums text-muted-foreground">{v.count}</span>
            </button>
          );
        })}
      </div>
      {many && (
        <button
          type="button"
          className="mt-1 h-8 px-1.5 text-xs font-semibold text-primary hover:underline"
          onClick={() => setAll(!all)}
        >
          {all ? "Minder tonen" : `Alle ${facet.values.length} tonen`}
        </button>
      )}
    </fieldset>
  );
}

/** Photo grid with search, facet filters and sorting; used to pick catalogue products. */
export function CatalogBrowser({
  items,
  selectedId,
  onPick,
  placeholder = "Zoeken…",
}: {
  items: CatalogItem[];
  selectedId?: string | null | undefined;
  onPick(item: CatalogItem): void;
  placeholder?: string;
}) {
  const [search, setSearch] = useState("");
  const [sel, setSel] = useState<FacetSelection>({});
  const [sort, setSort] = useState<Sort>("relevant");
  const [limit, setLimit] = useState(PAGE);
  const facetMap = useMemo(() => new Map(items.map((i) => [i.id, itemFacets(i)])), [items]);
  const searched = useMemo(() => items.filter((i) => matchesSearch(i, search)), [items, search]);
  const facets = useMemo(() => buildFacets(searched, facetMap, sel), [searched, facetMap, sel]);
  const shown = useMemo(() => {
    const r = filterByFacets(searched, facetMap, sel);
    const s = [...r];
    if (sort === "prijs-op") s.sort((a, b) => a.prijs - b.prijs);
    if (sort === "prijs-af") s.sort((a, b) => b.prijs - a.prijs);
    if (sort === "breedte") s.sort((a, b) => a.breedte - b.breedte || a.prijs - b.prijs);
    return s;
  }, [searched, facetMap, sel, sort]);
  const chosen = Object.entries(sel).flatMap(([k, vs]) => vs.map((v) => [k, v] as const));

  const toggle = (k: string, v: string) => {
    setLimit(PAGE);
    setSel((s) => {
      const cur = s[k] ?? [];
      return { ...s, [k]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] };
    });
  };

  const filters = (
    <div className="space-y-3">
      {facets.map((f) => (
        <FacetGroup
          key={f.id}
          facet={f}
          chosen={sel[f.id] ?? []}
          onToggle={(v) => toggle(f.id, v)}
        />
      ))}
      {facets.length === 0 && (
        <p className="text-sm text-muted-foreground">Geen filters voor deze selectie.</p>
      )}
    </div>
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-48 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Zoeken"
            placeholder={placeholder}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setLimit(PAGE);
            }}
            className="h-11 pl-9"
          />
        </div>
        <select
          aria-label="Sorteren"
          value={sort}
          onChange={(e) => setSort(e.target.value as Sort)}
          className="h-11 rounded-md border border-input bg-background px-3 text-base sm:text-sm"
        >
          <option value="relevant">Standaard volgorde</option>
          <option value="prijs-op">Prijs laag → hoog</option>
          <option value="prijs-af">Prijs hoog → laag</option>
          <option value="breedte">Breedte</option>
        </select>
      </div>
      {chosen.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {chosen.map(([k, v]) => (
            <button
              key={`${k}:${v}`}
              type="button"
              onClick={() => toggle(k, v)}
              className="flex h-8 items-center gap-1 rounded-full bg-primary/10 px-3 text-xs font-semibold text-primary hover:bg-primary/20"
            >
              {v} <X className="size-3.5" />
            </button>
          ))}
          <Button variant="ghost" className="h-8 px-2 text-xs" onClick={() => setSel({})}>
            Wis filters
          </Button>
        </div>
      )}
      <details className="rounded-md border border-border p-2 md:hidden">
        <summary className="min-h-9 cursor-pointer text-sm font-semibold">Filters</summary>
        <div className="mt-2">{filters}</div>
      </details>
      <div className="grid min-h-0 flex-1 gap-4 md:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="hidden min-h-0 overflow-y-auto pr-1 md:block">{filters}</aside>
        <div className="min-h-0 overflow-y-auto">
          <p className="mb-2 text-xs text-muted-foreground">
            {shown.length} {shown.length === 1 ? "product" : "producten"}
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {shown.slice(0, limit).map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => onPick(o)}
                className={cn(
                  "flex flex-col overflow-hidden rounded-lg border bg-card text-left hover:border-primary",
                  selectedId === o.id ? "border-primary ring-1 ring-primary" : "border-border",
                )}
              >
                <ProductPhoto item={o} className="aspect-square w-full" />
                <span className="flex flex-1 flex-col gap-1 p-2">
                  <span className="line-clamp-3 text-xs font-medium leading-snug text-foreground">
                    {o.naam}
                  </span>
                  <span className="mt-auto flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-semibold tabular-nums">{formatEuro(o.prijs)}</span>
                    {o.breedte > 0 && (
                      <span className="text-xs text-muted-foreground">
                        {Math.round(o.breedte)} cm
                      </span>
                    )}
                  </span>
                </span>
              </button>
            ))}
          </div>
          {shown.length > limit && (
            <Button
              variant="outline"
              className="mt-3 h-11 w-full"
              onClick={() => setLimit(limit + PAGE)}
            >
              Meer tonen ({shown.length - limit} over)
            </Button>
          )}
          {shown.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">Niets gevonden.</p>
          )}
        </div>
      </div>
    </div>
  );
}
