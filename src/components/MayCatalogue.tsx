import { useMemo, useState } from "react";
import { Pencil, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { KRAAN_FINISHES } from "@/domain/finishes";
import {
  fittingModel,
  KRAAN_CATEGORIES,
  MAY_IMPORT_SET,
  MAY_SOURCE,
  mergeMayCatalog,
} from "@/domain/may-catalog";
import { formatEuro } from "@/domain/pricing";
import type { CatalogItem, KraanFinish } from "@/domain/types";

export function FinishSwatch({ colour }: { colour?: KraanFinish }) {
  return (
    <span
      data-finish={colour ?? "none"}
      className="tap-swatch inline-block size-6 shrink-0 rounded-full border border-border"
    />
  );
}

export function MayCatalogue({
  items,
  onSave,
  onEdit,
}: {
  items: CatalogItem[];
  onSave(items: CatalogItem[]): void;
  onEdit(item: CatalogItem): void;
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [series, setSeries] = useState("");
  const [colours, setColours] = useState<KraanFinish[]>([]);
  const [deleteColour, setDeleteColour] = useState<KraanFinish>("carbon-black");
  const [pending, setPending] = useState<{ title: string; ids: string[] } | null>(null);
  const taps = items.filter((i) => i.kind === "kraan");
  const filtered = taps.filter(
    (i) =>
      (!category || i.categorie === category) &&
      (!series || i.serie === series) &&
      (!colours.length || (i.kleur && colours.includes(i.kleur))) &&
      i.naam.toLowerCase().includes(search.toLowerCase()),
  );
  const groups = useMemo(() => {
    const map = new Map<string, CatalogItem[]>();
    for (const item of filtered) {
      const model = fittingModel(item);
      map.set(model, [...(map.get(model) ?? []), item]);
    }
    return [...map.entries()];
  }, [filtered]);
  const selectClass =
    "h-11 min-w-0 rounded-md border border-input bg-card px-3 text-sm text-foreground";
  return (
    <section className="mt-5 space-y-4" aria-label="Kranencatalogus">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-foreground">
          {taps.length} kranen{" "}
          <span className="text-sm font-normal text-muted-foreground">
            · {filtered.length} getoond · {groups.length} modellen
          </span>
        </h2>
        <Button
          variant="outline"
          className="h-auto min-h-11 whitespace-normal text-left"
          onClick={() => onSave(mergeMayCatalog(items))}
        >
          <RefreshCw className="shrink-0" /> May-kranen (BadkamerXXL) opnieuw importeren
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Input
          aria-label="Zoek kraan op naam"
          placeholder="Zoek op naam…"
          className="h-11 bg-card"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          aria-label="Categorie filter"
          className={selectClass}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">Alle categorieën</option>
          {KRAAN_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          aria-label="Serie filter"
          className={selectClass}
          value={series}
          onChange={(e) => setSeries(e.target.value)}
        >
          <option value="">Alle series</option>
          <option>Forma</option>
          <option>Stilo</option>
        </select>
      </div>
      <div role="group" aria-label="Kleurfilters" className="flex flex-wrap gap-2">
        {KRAAN_FINISHES.filter((c) => c.id !== "mat-zwart").map((c) => (
          <Button
            key={c.id}
            variant={colours.includes(c.id) ? "secondary" : "outline"}
            aria-pressed={colours.includes(c.id)}
            className="h-auto min-h-11 whitespace-normal"
            onClick={() =>
              setColours(
                colours.includes(c.id) ? colours.filter((x) => x !== c.id) : [...colours, c.id],
              )
            }
          >
            <FinishSwatch colour={c.id} />
            {c.label}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2 border-y border-border py-3">
        <select
          aria-label="Kleur om te verwijderen"
          className={selectClass}
          value={deleteColour}
          onChange={(e) => setDeleteColour(e.target.value as KraanFinish)}
        >
          {KRAAN_FINISHES.filter((c) => c.id !== "mat-zwart").map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
        <Button
          variant="outline"
          className="min-h-11 text-destructive"
          onClick={() =>
            setPending({
              title: `Alle kranen in ${KRAAN_FINISHES.find((c) => c.id === deleteColour)?.label ?? deleteColour} verwijderen?`,
              ids: taps.filter((i) => i.kleur === deleteColour).map((i) => i.id),
            })
          }
        >
          <Trash2 /> Kleur verwijderen
        </Button>
        <Button
          variant="outline"
          className="min-h-11 text-destructive"
          onClick={() =>
            setPending({
              title: "Hele May-importset verwijderen?",
              ids: taps.filter((i) => i.importSet === MAY_IMPORT_SET).map((i) => i.id),
            })
          }
        >
          <Trash2 /> May-importset verwijderen
        </Button>
      </div>
      <div className="divide-y divide-border border-b border-border">
        {groups.map(([model, variants]) => (
          <div key={model} className="grid gap-3 py-4 lg:grid-cols-[minmax(240px,1fr)_2fr]">
            <div>
              <h3 className="font-semibold text-foreground">{model}</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                {variants[0]?.categorie} {variants[0]?.serie ? `· ${variants[0].serie}` : ""}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {variants.map((i) => (
                <div key={i.id} className="flex items-center gap-1">
                  <a
                    href={i.url}
                    target="_blank"
                    rel="noreferrer"
                    title={i.naam}
                    aria-label={`${i.naam} · ${formatEuro(i.prijs)} · BadkamerXXL`}
                    className="flex min-h-11 items-center gap-2 rounded-md border border-border bg-card px-3 text-sm font-semibold text-foreground hover:border-primary"
                  >
                    <FinishSwatch {...(i.kleur ? { colour: i.kleur } : {})} />
                    <span>{formatEuro(i.prijs)}</span>
                  </a>
                  <Button
                    variant="ghost"
                    className="size-11"
                    aria-label={`Bewerk ${i.naam}`}
                    title="Bewerken"
                    onClick={() => onEdit(i)}
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      {groups.length === 0 && (
        <p className="py-8 text-center text-muted-foreground">Geen kranen gevonden.</p>
      )}
      <p className="text-xs text-muted-foreground">{MAY_SOURCE}</p>
      <Dialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{pending?.title}</DialogTitle>
            <DialogDescription>
              {pending?.ids.length ?? 0} artikelen worden verwijderd uit de catalogus. Gekozen
              kranen in ontwerpen blijven bewaard, maar hebben geen prijs meer. Ze komen alleen
              terug als je opnieuw importeert.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPending(null)}>
              Annuleren
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (pending) onSave(items.filter((i) => !pending.ids.includes(i.id)));
                setPending(null);
              }}
            >
              Verwijderen
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
