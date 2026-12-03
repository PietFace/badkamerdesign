import { createFileRoute } from "@tanstack/react-router";
import { Download, ExternalLink, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { AppHeader } from "@/components/AppHeader";
import { assetUrl } from "@/lib/asset-url";
import { ProductPhoto } from "@/components/editor/ProductPhoto";
import { MayCatalogue } from "@/components/MayCatalogue";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { KRAAN_CATEGORIES } from "@/domain/may-catalog";
import { KRAAN_FINISHES } from "@/domain/finishes";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { catalogToCsv, parseCatalogCsv } from "@/domain/catalog-csv";
import { newId } from "@/domain/design-ops";
import { formatEuro } from "@/domain/pricing";
import type { CatalogItem, KraanCategorie, KraanFinish } from "@/domain/types";
import { download } from "@/export";
import { useCatalog, useSaveCatalog } from "@/hooks/use-catalog";
import { PRODUCT_TYPES, productType, resolveTypeId, typeLabel } from "@/products/registry";

export const Route = createFileRoute("/catalogus")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Catalogus – BadkamerSchets" },
      {
        name: "description",
        content:
          "Je eigen productlijst met afmetingen, prijzen en links, te koppelen aan producten in een ontwerp.",
      },
      { property: "og:title", content: "Catalogus – BadkamerSchets" },
      {
        property: "og:description",
        content:
          "Je eigen productlijst met afmetingen, prijzen en links, te koppelen aan producten in een ontwerp.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CataloguePage,
});

type Draft = Omit<CatalogItem, "breedte" | "diepte" | "hoogte" | "prijs"> & {
  breedte: string;
  diepte: string;
  hoogte: string;
  prijs: string;
};

function toDraft(item: CatalogItem): Draft {
  return {
    ...item,
    breedte: String(item.breedte),
    diepte: String(item.diepte),
    hoogte: String(item.hoogte),
    prijs: String(item.prijs).replace(".", ","),
  };
}

function emptyDraft(kind: "product" | "kraan" = "product"): Draft {
  const def = PRODUCT_TYPES[0];
  return {
    id: newId(),
    naam: "",
    typeId: def?.id ?? "",
    merk: "",
    breedte: String(def?.defaults.width ?? 0),
    diepte: String(def?.defaults.depth ?? 0),
    hoogte: String(def?.defaults.height ?? 0),
    prijs: "",
    url: "",
    notities: "",
    voorbeeld: false,
    modelUrl: null,
    kind,
    ...(kind === "kraan"
      ? {
          typeId: "kraan",
          merk: "May",
          breedte: "0",
          diepte: "0",
          hoogte: "0",
          categorie: "wastafelkraan" as const,
        }
      : {}),
  };
}

const num = (v: string) => {
  const n = Number(v.replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

function CataloguePage() {
  const { items, loaded } = useCatalog();
  const save = useSaveCatalog();
  const [draft, setDraft] = useState<Draft | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState("product");
  const [search, setSearch] = useState("");
  const kindOf = (i: CatalogItem) => i.kind ?? "product";
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const inTab = items.filter((i) => kindOf(i) === tab);
  const products = inTab.filter((i) => {
    const hay = `${i.naam} ${i.merk} ${i.groep ?? ""}`.toLowerCase();
    return words.every((w) =>
      /^\d+$/.test(w) ? new RegExp(`(^|\\D)${w}(\\D|$)`).test(hay) : hay.includes(w),
    );
  });
  const PAGE = 250;

  const submit = () => {
    if (!draft || !draft.naam.trim()) return;
    const item: CatalogItem = {
      ...draft,
      naam: draft.naam.trim(),
      breedte: draft.kind === "kraan" ? 0 : num(draft.breedte),
      diepte: draft.kind === "kraan" ? 0 : num(draft.diepte),
      hoogte: draft.kind === "kraan" ? 0 : num(draft.hoogte),
      prijs: num(draft.prijs),
    };
    const exists = items.some((i) => i.id === item.id);
    save.mutate(exists ? items.map((i) => (i.id === item.id ? item : i)) : [...items, item]);
    setDraft(null);
  };

  const importCsv = async (file: File) => {
    const result = parseCatalogCsv(await file.text(), resolveTypeId);
    if (result.items.length === 0) {
      toast.error(
        "Geen producten gevonden. Controleer de kolommen: naam, type, merk, breedte, diepte, hoogte, prijs, url, notities.",
      );
      return;
    }
    const merged = new Map(items.map((i) => [i.id, i]));
    for (const i of result.items) {
      const item = { ...i, id: i.id ?? newId() };
      const previous = merged.get(item.id);
      merged.set(item.id, { ...item, voorbeeld: previous?.voorbeeld ?? item.voorbeeld });
    }
    save.mutate([...merged.values()]);
    toast.success(
      `${result.items.length} product(en) geïmporteerd${result.skipped ? `, ${result.skipped} regel(s) overgeslagen` : ""}.`,
    );
  };

  const field = "h-11 bg-card";
  const set = (patch: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...patch } : d));

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Catalogus</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Je eigen productlijst. Koppel een product in een ontwerp om afmetingen en prijs over
              te nemen.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              ref={fileInput}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              aria-label="CSV-bestand kiezen"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void importCsv(file);
                e.target.value = "";
              }}
            />
            <Button variant="outline" className="h-11" onClick={() => fileInput.current?.click()}>
              <Upload /> Importeer CSV
            </Button>
            <Button
              variant="outline"
              className="h-11"
              onClick={() =>
                download({
                  filename: "catalogus.csv",
                  blob: new Blob(["\uFEFF" + catalogToCsv(items)], {
                    type: "text/csv;charset=utf-8",
                  }),
                })
              }
            >
              <Download /> Exporteer CSV
            </Button>
            <Button
              className="h-11"
              onClick={() => setDraft(emptyDraft(tab === "kraan" ? "kraan" : "product"))}
            >
              <Plus /> Product toevoegen
            </Button>
          </div>
        </div>

        <Tabs value={tab} onValueChange={setTab} className="mt-6">
          <TabsList className="h-12">
            <TabsTrigger value="product" className="h-10 px-5">
              Producten
            </TabsTrigger>
            <TabsTrigger value="kraan" className="h-10 px-5">
              Kranen
            </TabsTrigger>
            <TabsTrigger value="tegel" className="h-10 px-5">
              Tegels
            </TabsTrigger>
            <TabsTrigger value="toebehoren" className="h-10 px-5">
              Toebehoren
            </TabsTrigger>
          </TabsList>
        </Tabs>
        {tab === "kraan" ? (
          <MayCatalogue
            items={items}
            onSave={(next) => save.mutate(next)}
            onEdit={(item) => setDraft(toDraft(item))}
          />
        ) : (
          <>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <input
                aria-label="Zoek in catalogus"
                placeholder="Zoeken, bijv. 'kurve 120 ruby' of 'paleo beige'"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-11 w-full max-w-md rounded-md border border-input bg-card px-3 text-base"
              />
              <span className="text-sm text-muted-foreground">
                {products.length} van {inTab.length}
              </span>
            </div>
            <div className="mt-3 overflow-x-auto rounded-xl border border-border bg-card">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-bold">Naam</th>
                    <th className="px-4 py-3 font-bold">Type</th>
                    <th className="px-4 py-3 font-bold">Merk</th>
                    <th className="px-4 py-3 font-bold">B × D × H (cm)</th>
                    <th className="px-4 py-3 text-right font-bold">Prijs incl. btw</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {products.slice(0, PAGE).map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3">
                        <div className="flex items-start gap-3">
                          {item.kind === "tegel" && item.textuur ? (
                            <img
                              src={assetUrl(item.textuur)}
                              alt=""
                              loading="lazy"
                              className="size-14 shrink-0 rounded object-cover"
                            />
                          ) : (
                            <ProductPhoto
                              item={item}
                              className="size-14 shrink-0 rounded border border-border"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold text-foreground">{item.naam}</p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                              {item.voorbeeld && (
                                <span className="rounded bg-accent px-1.5 py-0.5 font-bold uppercase tracking-wide text-accent-foreground">
                                  Voorbeeld
                                </span>
                              )}
                              {item.url && (
                                <a
                                  href={item.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                                >
                                  Link <ExternalLink className="size-3" />
                                </a>
                              )}
                              {item.notities && (
                                <span className="max-w-64 truncate">{item.notities}</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-foreground">
                        {item.kind === "tegel"
                          ? "Tegel"
                          : item.kind === "toebehoren"
                            ? (item.groep ?? "Toebehoren")
                            : typeLabel(item.typeId)}
                      </td>
                      <td className="px-4 py-3 text-foreground">{item.merk}</td>
                      <td className="px-4 py-3 tabular-nums text-foreground">
                        {item.kind === "tegel"
                          ? `${item.breedte} × ${item.hoogte}`
                          : item.kind === "toebehoren"
                            ? "–"
                            : `${item.breedte} × ${item.diepte} × ${item.hoogte}`}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-foreground">
                        {formatEuro(item.prijs)}
                        {item.eenheid === "m2" ? "/m²" : ""}
                      </td>
                      <td className="px-2 py-2">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            className="size-11"
                            aria-label={`Bewerk ${item.naam}`}
                            onClick={() => setDraft(toDraft(item))}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            variant="ghost"
                            className="size-11 text-destructive hover:text-destructive"
                            aria-label={`Verwijder ${item.naam}`}
                            onClick={() => save.mutate(items.filter((i) => i.id !== item.id))}
                          >
                            <Trash2 />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {products.length > PAGE && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-4 text-center text-sm text-muted-foreground"
                      >
                        Nog {products.length - PAGE} producten… zoek om de lijst te verkleinen.
                      </td>
                    </tr>
                  )}
                  {loaded && products.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                        Nog geen producten. Voeg er een toe of importeer een CSV.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              CSV-kolommen: naam; type; merk; breedte; diepte; hoogte; prijs; url; notities. Type is
              een van: {PRODUCT_TYPES.map((t) => t.id).join(", ")}.
            </p>
          </>
        )}
      </main>

      <Dialog open={draft !== null} onOpenChange={(open) => !open && setDraft(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {draft && items.some((i) => i.id === draft.id)
                ? "Product bewerken"
                : "Product toevoegen"}
            </DialogTitle>
            <DialogDescription>
              {draft?.kind === "kraan"
                ? "Kraanprijs in euro incl. btw."
                : "Afmetingen in cm, prijs in euro incl. btw."}
            </DialogDescription>
          </DialogHeader>
          {draft && (
            <form
              className="grid gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <label className="grid gap-1 text-sm font-medium">
                Naam
                <Input
                  className={field}
                  value={draft.naam}
                  required
                  onChange={(e) => set({ naam: e.target.value })}
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                {draft.kind !== "kraan" && (
                  <label className="grid gap-1 text-sm font-medium">
                    Type
                    <select
                      className="h-11 rounded-md border border-input bg-card px-3 text-sm"
                      value={draft.typeId}
                      onChange={(e) => {
                        const def = productType(e.target.value);
                        set({
                          typeId: e.target.value,
                          ...(def && !draft.naam
                            ? {
                                breedte: String(def.defaults.width),
                                diepte: String(def.defaults.depth),
                                hoogte: String(def.defaults.height),
                              }
                            : {}),
                        });
                      }}
                    >
                      {PRODUCT_TYPES.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="grid gap-1 text-sm font-medium">
                  Merk
                  <Input
                    className={field}
                    value={draft.merk}
                    onChange={(e) => set({ merk: e.target.value })}
                  />
                </label>
              </div>
              {draft.kind === "kraan" && (
                <div className="grid gap-3">
                  <label className="grid gap-1 text-sm font-medium">
                    Categorie
                    <select
                      className="h-11 rounded-md border border-input bg-card px-3"
                      value={draft.categorie ?? "wastafelkraan"}
                      onChange={(e) => set({ categorie: e.target.value as KraanCategorie })}
                    >
                      {KRAAN_CATEGORIES.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                  <label className="grid gap-1 text-sm font-medium">
                    Serie
                    <select
                      className="h-11 rounded-md border border-input bg-card px-3"
                      value={draft.serie ?? ""}
                      onChange={(e) =>
                        set({
                          serie:
                            e.target.value === "Forma"
                              ? "Forma"
                              : e.target.value === "Stilo"
                                ? "Stilo"
                                : null,
                        })
                      }
                    >
                      <option value="">Geen serie</option>
                      <option>Forma</option>
                      <option>Stilo</option>
                    </select>
                  </label>
                  <label className="grid gap-1 text-sm font-medium">
                    Kleur
                    <select
                      className="h-11 rounded-md border border-input bg-card px-3"
                      value={draft.kleur ?? ""}
                      onChange={(e) => {
                        if (e.target.value) set({ kleur: e.target.value as KraanFinish });
                        else
                          setDraft((d) => {
                            if (!d) return d;
                            const { kleur: _kleur, ...rest } = d;
                            return rest;
                          });
                      }}
                    >
                      <option value="">Geen kleur (grijs inbouwdeel)</option>
                      {KRAAN_FINISHES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              )}
              <div className={draft.kind === "kraan" ? "grid gap-3" : "grid grid-cols-4 gap-3"}>
                {draft.kind !== "kraan" && (
                  <>
                    <label className="grid gap-1 text-sm font-medium">
                      Breedte
                      <Input
                        className={field}
                        inputMode="decimal"
                        value={draft.breedte}
                        onChange={(e) => set({ breedte: e.target.value })}
                      />
                    </label>
                    <label className="grid gap-1 text-sm font-medium">
                      Diepte
                      <Input
                        className={field}
                        inputMode="decimal"
                        value={draft.diepte}
                        onChange={(e) => set({ diepte: e.target.value })}
                      />
                    </label>
                    <label className="grid gap-1 text-sm font-medium">
                      Hoogte
                      <Input
                        className={field}
                        inputMode="decimal"
                        value={draft.hoogte}
                        onChange={(e) => set({ hoogte: e.target.value })}
                      />
                    </label>
                  </>
                )}
                <label className="grid gap-1 text-sm font-medium">
                  Prijs (€)
                  <Input
                    className={field}
                    inputMode="decimal"
                    value={draft.prijs}
                    onChange={(e) => set({ prijs: e.target.value })}
                  />
                </label>
              </div>
              <label className="grid gap-1 text-sm font-medium">
                URL
                <Input
                  className={field}
                  type="url"
                  placeholder="https://www.badkamerxxl.nl/…"
                  value={draft.url}
                  onChange={(e) => set({ url: e.target.value })}
                />
              </label>
              <label className="grid gap-1 text-sm font-medium">
                Notities
                <Textarea
                  className="bg-card"
                  rows={2}
                  value={draft.notities}
                  onChange={(e) => set({ notities: e.target.value })}
                />
              </label>
              <DialogFooter className="mt-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="h-11"
                  onClick={() => setDraft(null)}
                >
                  Annuleren
                </Button>
                <Button type="submit" className="h-11">
                  Opslaan
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
