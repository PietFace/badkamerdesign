import { ExternalLink, Layers, Link2, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatEuro } from "@/domain/pricing";
import type { CatalogItem, TileItemRef } from "@/domain/types";
import { tilePriceLabel } from "@/domain/xxl-catalog";
import { assetUrl } from "@/lib/asset-url";
import { cn } from "@/lib/utils";

const MAX_RESULTS = 200;

/** Every word of the search must occur in the name, brand or series. */
function matches(item: CatalogItem, search: string): boolean {
  const hay = `${item.naam} ${item.merk} ${item.groep ?? ""}`.toLowerCase();
  return search
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => (/^\d+$/.test(w) ? new RegExp(`(^|\\D)${w}(\\D|$)`).test(hay) : hay.includes(w)));
}

function Chips({
  values,
  active,
  onChange,
}: {
  values: string[];
  active: string;
  onChange(v: string): void;
}) {
  if (values.length < 2) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {["", ...values].map((v) => (
        <button
          key={v || "alle"}
          type="button"
          onClick={() => onChange(v)}
          className={cn(
            "h-9 rounded-full border px-3 text-xs font-semibold",
            active === v ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-accent",
          )}
        >
          {v || "Alle"}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ tiles */

export function TilePicker({
  title,
  tiles,
  current,
  onPick,
  onClear,
}: {
  title: string;
  tiles: CatalogItem[];
  current: TileItemRef | null | undefined;
  onPick(item: CatalogItem): void;
  onClear(): void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [merk, setMerk] = useState("");
  const brands = useMemo(() => [...new Set(tiles.map((t) => t.merk))].sort(), [tiles]);
  const shown = tiles.filter((t) => (!merk || t.merk === merk) && matches(t, search));

  return (
    <>
      {current ? (
        <div className="flex items-center gap-3 rounded-md border border-primary/40 bg-primary/5 p-2">
          {current.textuur ? (
            <img src={assetUrl(current.textuur)} alt="" className="size-12 shrink-0 rounded object-cover" />
          ) : (
            <span className="size-12 shrink-0 rounded bg-muted" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold leading-tight text-foreground">{current.naam}</p>
            <p className="text-xs text-muted-foreground">
              {current.w} × {current.h} cm
            </p>
          </div>
          <Button variant="ghost" className="size-10 shrink-0" aria-label="Catalogustegel loskoppelen" onClick={onClear}>
            <X />
          </Button>
        </div>
      ) : null}
      <Button variant="outline" className="h-11 w-full" onClick={() => setOpen(true)}>
        <Layers /> {current ? "Andere tegel kiezen" : "Tegel uit catalogus kiezen"}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>
              {tiles.length} tegels · prijzen BadkamerXXL incl. btw per m²
            </DialogDescription>
          </DialogHeader>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Zoek tegel"
              placeholder="Zoek op serie, kleur of maat, bijv. 'paleo 60x60 beige'"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-11 pl-9"
            />
          </div>
          <Chips values={brands} active={merk} onChange={setMerk} />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {shown.slice(0, MAX_RESULTS).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  onPick(t);
                  setOpen(false);
                }}
                className={cn(
                  "flex flex-col overflow-hidden rounded-lg border bg-card text-left hover:border-primary",
                  current?.id === t.id ? "border-primary ring-1 ring-primary" : "border-border",
                )}
              >
                {t.textuur ? (
                  <img
                    src={assetUrl(t.textuur)}
                    alt=""
                    loading="lazy"
                    className="aspect-square w-full object-cover"
                  />
                ) : (
                  <span
                    className="flex aspect-square w-full items-end justify-start bg-muted p-1.5 text-[10px] font-semibold text-white"
                    style={t.tegelKleur ? { backgroundColor: t.tegelKleur } : undefined}
                  >
                    <span className="rounded bg-black/40 px-1">kleur, geen foto</span>
                  </span>
                )}
                <span className="p-2">
                  <span className="block text-xs font-semibold leading-tight text-foreground">{t.naam}</span>
                  <span className="mt-1 block text-[11px] text-muted-foreground">
                    {tilePriceLabel(t, formatEuro)}
                    {t.opOp ? " · OP = OP" : ""}
                  </span>
                </span>
              </button>
            ))}
          </div>
          {shown.length > MAX_RESULTS && (
            <p className="text-xs text-muted-foreground">
              {shown.length - MAX_RESULTS} meer… verfijn je zoekopdracht.
            </p>
          )}
          {shown.length === 0 && <p className="text-sm text-muted-foreground">Geen tegels gevonden.</p>}
        </DialogContent>
      </Dialog>
    </>
  );
}

/* -------------------------------------------------- link placed product */

export function CatalogLinkPicker({
  options,
  linked,
  onPick,
  onClear,
}: {
  options: CatalogItem[];
  linked: CatalogItem | undefined;
  onPick(item: CatalogItem): void;
  onClear(): void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [groep, setGroep] = useState("");
  const groups = useMemo(() => [...new Set(options.map((o) => o.groep ?? o.merk).filter(Boolean))].sort(), [options]);
  const shown = options.filter((o) => (!groep || (o.groep ?? o.merk) === groep) && matches(o, search));

  return (
    <>
      {linked ? (
        <div className="space-y-1 rounded-md border border-border bg-card p-2.5">
          <p className="text-sm font-semibold leading-snug text-foreground">{linked.naam}</p>
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="font-semibold tabular-nums">{formatEuro(linked.prijs)}</span>
            <span className="flex items-center gap-1">
              {linked.url && (
                <a
                  href={linked.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 font-semibold text-primary hover:underline"
                >
                  Link <ExternalLink className="size-3.5" />
                </a>
              )}
              <Button variant="ghost" className="size-9" aria-label="Loskoppelen" onClick={onClear}>
                <X />
              </Button>
            </span>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Niet gekoppeld aan een product.</p>
      )}
      <Button variant="outline" className="h-11 w-full" disabled={options.length === 0} onClick={() => setOpen(true)}>
        <Link2 /> {options.length === 0 ? "Geen catalogusproducten van dit type" : `Kies uit catalogus (${options.length})`}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Product koppelen</DialogTitle>
            <DialogDescription>Afmetingen en prijs worden overgenomen.</DialogDescription>
          </DialogHeader>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Zoek product"
              placeholder="Zoek, bijv. 'kurve 180 dubbel ruby'"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-11 pl-9"
            />
          </div>
          <Chips values={groups} active={groep} onChange={setGroep} />
          <div className="divide-y divide-border">
            {shown.slice(0, MAX_RESULTS).map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => {
                  onPick(o);
                  setOpen(false);
                }}
                className={cn(
                  "flex min-h-12 w-full items-center justify-between gap-3 px-2 py-2.5 text-left text-sm hover:bg-accent",
                  linked?.id === o.id && "bg-primary/5",
                )}
              >
                <span className="min-w-0 flex-1 leading-snug">{o.naam}</span>
                <span className="shrink-0 font-semibold tabular-nums">{formatEuro(o.prijs)}</span>
              </button>
            ))}
          </div>
          {shown.length > MAX_RESULTS && (
            <p className="text-xs text-muted-foreground">
              {shown.length - MAX_RESULTS} meer… verfijn je zoekopdracht (bijv. breedte of kleur).
            </p>
          )}
          {shown.length === 0 && <p className="text-sm text-muted-foreground">Niets gevonden.</p>}
        </DialogContent>
      </Dialog>
    </>
  );
}
