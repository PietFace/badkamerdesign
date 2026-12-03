import { useState } from "react";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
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
import { FinishSwatch } from "@/components/MayCatalogue";
import {
  fittingModel,
  fittingOptions,
  requiredBasinPart,
  siblingVariant,
} from "@/domain/may-catalog";
import { removeFitting, setFitting, switchFittingColour, updateFitting } from "@/domain/design-ops";
import { KRAAN_FINISHES } from "@/domain/finishes";
import { formatEuro } from "@/domain/pricing";
import type { CatalogItem, Design, KraanFinish, PlacedProduct } from "@/domain/types";
import { useEditorStore } from "@/store/editor-store";
import { NumberField, Section } from "./fields";
import { ProductPhoto } from "./ProductPhoto";

function Picker({
  items,
  defaultColour,
  onPick,
  label,
}: {
  items: CatalogItem[];
  defaultColour: KraanFinish;
  onPick(item: CatalogItem): void;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [model, setModel] = useState<string | null>(null);
  const groups = new Map<string, CatalogItem[]>();
  for (const item of items.filter((i) => i.naam.toLowerCase().includes(search.toLowerCase()))) {
    const key = fittingModel(item);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  const variants = model ? items.filter((i) => fittingModel(i) === model) : [];
  const preferred = variants.find((i) => i.kleur === defaultColour) ?? variants[0];
  const pick = (item: CatalogItem) => {
    onPick(item);
    setOpen(false);
  };
  return (
    <>
      <Button
        variant="outline"
        className="h-11 w-full"
        onClick={() => {
          setOpen(true);
          setModel(null);
          setSearch("");
        }}
      >
        <Plus />
        {label}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{model ?? label}</DialogTitle>
            <DialogDescription>
              {model ? "Uitvoering en prijs incl. btw" : "BadkamerXXL · prijzen incl. btw"}
            </DialogDescription>
          </DialogHeader>
          {model ? (
            <>
              <div className="grid gap-2">
                {variants.map((item) => (
                  <Button
                    key={item.id}
                    variant={item.id === preferred?.id ? "secondary" : "outline"}
                    className="h-auto min-h-12 justify-start whitespace-normal text-left"
                    aria-label={`Kies ${item.naam}`}
                    onClick={() => pick(item)}
                  >
                    <ProductPhoto item={item} className="size-12 shrink-0 rounded" />
                    <FinishSwatch {...(item.kleur ? { colour: item.kleur } : {})} />
                    <span className="min-w-0 flex-1">
                      {item.kleur
                        ? KRAAN_FINISHES.find((c) => c.id === item.kleur)?.label
                        : item.kleurNaam || "Grijs inbouwdeel"}
                    </span>
                    <span className="shrink-0">{formatEuro(item.prijs)}</span>
                  </Button>
                ))}
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setModel(null)}>
                  Ander model
                </Button>
                {preferred && <Button onClick={() => pick(preferred)}>Kraan kiezen</Button>}
              </DialogFooter>
            </>
          ) : (
            <>
              <Input
                aria-label="Zoek kraanmodel"
                placeholder="Zoek model…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <div className="grid max-h-[60dvh] grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
                {[...groups].map(([name, group]) => (
                  <button
                    key={name}
                    type="button"
                    className="flex flex-col overflow-hidden rounded-lg border border-border bg-card text-left hover:border-primary"
                    onClick={() => setModel(name)}
                  >
                    <ProductPhoto
                      item={group.find((i) => i.kleur === "chroom") ?? group[0]!}
                      className="aspect-square w-full"
                    />
                    <span className="flex flex-1 flex-col gap-1 p-2">
                      <span className="line-clamp-3 text-xs font-medium leading-snug">{name}</span>
                      <span className="mt-auto text-xs text-muted-foreground">
                        {group.length} {group.length === 1 ? "uitvoering" : "uitvoeringen"} · vanaf{" "}
                        {formatEuro(Math.min(...group.map((i) => i.prijs)))}
                      </span>
                    </span>
                  </button>
                ))}
                {groups.size === 0 && (
                  <p className="col-span-full py-5 text-sm text-muted-foreground">
                    Geen modellen gevonden.
                  </p>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

export function AttachedFittingPanel({
  design,
  product,
  catalog,
}: {
  design: Design;
  product: PlacedProduct;
  catalog: CatalogItem[];
}) {
  const apply = useEditorStore((s) => s.apply);
  const options = fittingOptions(product.typeId, catalog);
  const fitting = (design.fittings ?? []).find((f) => f.attachedToProductId === product.id);
  const item = catalog.find((i) => i.id === fitting?.catalogItemId);
  const required = item ? requiredBasinPart(item, catalog) : undefined;
  const hasPart = required && (design.fittings ?? []).some((f) => f.catalogItemId === required.id);
  if (!options.length && !fitting) return null;
  return (
    <Section title="Kraan">
      {fitting && (
        <div className="space-y-2">
          <p className="break-words text-sm font-semibold text-foreground">
            {item?.naam ?? "Kraan niet meer in catalogus"}
          </p>
          {item && (
            <a
              href={item.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-8 items-center gap-1 text-xs text-primary"
            >
              <ExternalLink className="size-3.5" />
              {formatEuro(item.prijs)} · BadkamerXXL
            </a>
          )}
          <NumberField
            label="Aantal kranen"
            unit="st."
            step={1}
            min={1}
            value={fitting.quantity}
            onChange={(quantity) => apply((d) => updateFitting(d, fitting.id, { quantity }))}
          />
          <Button
            variant="ghost"
            className="h-11 text-destructive"
            onClick={() => apply((d) => removeFitting(d, fitting.id))}
          >
            <Trash2 />
            Kraan verwijderen
          </Button>
        </div>
      )}
      <Picker
        items={options}
        defaultColour={design.finishes.kraan}
        label={fitting ? "Kraan wijzigen" : "Kraan kiezen"}
        onPick={(i) => apply((d) => setFitting(d, i.id, product.id))}
      />
      {required && !hasPart && (
        <div className="space-y-2 border-t border-border pt-3">
          <p className="text-xs text-muted-foreground">
            Benodigd: {required.naam} · {formatEuro(required.prijs)}
          </p>
          <Button
            variant="outline"
            className="h-auto min-h-11 w-full whitespace-normal"
            onClick={() => apply((d) => setFitting(d, required.id, null))}
          >
            <Plus />
            Inbouwdeel toevoegen
          </Button>
        </div>
      )}
    </Section>
  );
}

export function LooseFittingsPanel({
  design,
  catalog,
}: {
  design: Design;
  catalog: CatalogItem[];
}) {
  const apply = useEditorStore((s) => s.apply);
  const loose = (design.fittings ?? []).filter((f) => f.attachedToProductId === null);
  const options = catalog.filter(
    (i) =>
      i.kind === "toebehoren" ||
      (i.kind === "kraan" &&
        (i.categorie === "onderdeel" ||
          i.categorie === "losse-douche" ||
          i.categorie === "inbouwdeel-wastafelkraan")),
  );
  return (
    <Section title="Kranen & toebehoren">
      {loose.map((f) => {
        const item = catalog.find((i) => i.id === f.catalogItemId);
        return (
          <div key={f.id} className="space-y-2 border-b border-border pb-3">
            <div className="flex items-start gap-2">
              <p className="min-w-0 flex-1 break-words text-sm font-semibold">
                {item?.naam ?? "Onderdeel niet meer in catalogus"}
              </p>
              <Button
                variant="ghost"
                className="size-11 shrink-0 text-destructive"
                aria-label={`Verwijder ${item?.naam ?? "onderdeel"}`}
                onClick={() => apply((d) => removeFitting(d, f.id))}
              >
                <Trash2 />
              </Button>
            </div>
            <NumberField
              label={`Aantal ${item ? fittingModel(item) : "onderdelen"}`}
              value={f.quantity}
              min={1}
              step={1}
              unit="st."
              onChange={(quantity) => apply((d) => updateFitting(d, f.id, { quantity }))}
            />
          </div>
        );
      })}
      <Picker
        items={options}
        defaultColour={design.finishes.kraan}
        label="Toebehoren toevoegen"
        onPick={(i) => apply((d) => setFitting(d, i.id, null))}
      />
    </Section>
  );
}

export function GlobalTapColour({ design, catalog }: { design: Design; catalog: CatalogItem[] }) {
  const apply = useEditorStore((s) => s.apply);
  const [pending, setPending] = useState<KraanFinish | null>(null);
  const attached = (design.fittings ?? []).filter(
    (f) => f.attachedToProductId && catalog.find((c) => c.id === f.catalogItemId)?.importSet,
  );
  const missing = pending
    ? attached.filter((f) => {
        const item = catalog.find((c) => c.id === f.catalogItemId);
        return item && !siblingVariant(item, pending, catalog);
      }).length
    : 0;
  const globalOnly = (colour: KraanFinish) =>
    apply((d) => ({ ...d, finishes: { ...d.finishes, kraan: colour } }));
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-foreground">Alle kranen in één kleur</p>
      <div className="grid grid-cols-2 gap-2">
        {KRAAN_FINISHES.map((c) => (
          <Button
            key={c.id}
            variant={design.finishes.kraan === c.id ? "secondary" : "outline"}
            className="h-auto min-h-12 justify-start whitespace-normal px-2 text-left text-xs"
            aria-pressed={design.finishes.kraan === c.id}
            onClick={() => (attached.length ? setPending(c.id) : globalOnly(c.id))}
          >
            <FinishSwatch colour={c.id} />
            <span>{c.label}</span>
          </Button>
        ))}
      </div>
      <Dialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Alle kranen in één kleur?</DialogTitle>
            <DialogDescription>
              Ook de {attached.length} gekoppelde May-kranen wijzigen naar{" "}
              {KRAAN_FINISHES.find((c) => c.id === pending)?.label}?
              {missing > 0
                ? ` ${missing} kraan/kranen zijn niet beschikbaar in deze kleur en blijven ongewijzigd.`
                : ""}{" "}
              Losse toebehoren blijven ongewijzigd.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-wrap">
            <Button
              variant="outline"
              onClick={() => {
                if (pending) globalOnly(pending);
                setPending(null);
              }}
            >
              Alleen algemene kleur
            </Button>
            <Button
              onClick={() => {
                if (pending) apply((d) => switchFittingColour(d, pending, catalog));
                setPending(null);
              }}
            >
              Gekoppelde kranen ook wijzigen
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
