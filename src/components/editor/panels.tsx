import { Copy, DoorOpen, ExternalLink, Link2, RotateCw, Trash2, TriangleAlert } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { PriceTable } from "@/components/PriceTable";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  addOpening,
  createOpening,
  duplicateProduct,
  removeOpening,
  removeProduct,
  resizeProduct,
  rotateProduct,
  setRoom,
  updateOpening,
  updateProduct,
} from "@/domain/design-ops";
import { MEUBEL_FINISHES, SANITAIR_FINISHES, TILE_PRESETS, TILE_SIZES } from "@/domain/finishes";
import {
  CONFLICT_LABELS,
  WALL_IDS,
  WALL_LABELS,
  wallFrame,
  type ConflictKind,
} from "@/domain/geometry";
import { computePrice, formatEuro, formatM2 } from "@/domain/pricing";
import type { CatalogItem, Design, Opening, PlacedProduct, TileFinish } from "@/domain/types";
import { productType, sizeFromCatalog, typeLabel } from "@/products/registry";
import { useEditorStore } from "@/store/editor-store";
import { NumberField, Section, Segmented, SelectField, TextField } from "./fields";
import { cn } from "@/lib/utils";
import { AttachedFittingPanel, GlobalTapColour, LooseFittingsPanel } from "./FittingPicker";
import { CatalogLinkPicker, TilePicker } from "./CatalogPickers";
import { tileRef } from "@/domain/xxl-catalog";
import { lookFromItem, variantFromItem } from "@/domain/product-look";

const useApply = () => useEditorStore((s) => s.apply);

/* ------------------------------------------------------------ selection */

export function ProductPanel({
  design,
  product,
  catalog,
  conflicts,
}: {
  design: Design;
  product: PlacedProduct;
  catalog: CatalogItem[];
  conflicts: ConflictKind[];
}) {
  const apply = useApply();
  const select = useEditorStore((s) => s.select);
  const def = productType(product.typeId);
  if (!def) return null;
  const options = catalog.filter(
    (c) => (c.kind ?? "product") === "product" && c.typeId === product.typeId,
  );
  const linked = options.find((c) => c.id === product.catalogItemId);
  const resize = (patch: Parameters<typeof resizeProduct>[2], key: string) =>
    apply((d) => resizeProduct(d, product.id, patch), { coalesce: `${product.id}-${key}` });

  return (
    <div>
      <Section title={def.label}>
        {conflicts.length > 0 && (
          <div
            role="alert"
            className="flex gap-2 rounded-md border border-plan-warn/40 bg-plan-warn/10 p-3 text-sm font-medium text-foreground"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-plan-warn" />
            <ul className="space-y-0.5">
              {conflicts.map((c) => (
                <li key={c}>{CONFLICT_LABELS[c]}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="grid grid-cols-3 gap-1.5">
          <Button
            variant="outline"
            className="h-11 px-2"
            onClick={() => apply((d) => rotateProduct(d, product.id))}
          >
            <RotateCw /> Draai
          </Button>
          <Button
            variant="outline"
            className="h-11 px-2"
            onClick={() => {
              const out: { id: string | null } = { id: null };
              apply((d) => {
                const r = duplicateProduct(d, product.id);
                out.id = r.newId;
                return r.design;
              });
              if (out.id) select({ kind: "product", id: out.id });
            }}
          >
            <Copy /> Kopie
          </Button>
          <Button
            variant="outline"
            className="h-11 px-2 text-destructive hover:text-destructive"
            onClick={() => {
              apply((d) => removeProduct(d, product.id));
              select(null);
            }}
          >
            <Trash2 /> Wis
          </Button>
        </div>
      </Section>

      <Section title="Catalogus">
        <CatalogLinkPicker
          options={options}
          linked={linked}
          onPick={(item) =>
            apply((d) => {
              const next = updateProduct(d, product.id, {
                catalogItemId: item.id,
                look: lookFromItem(item),
                variant: variantFromItem(item, product.variant),
              });
              // A shower glass panel is part of a larger shower area: keep the area, at least as wide as the glass.
              const size =
                product.typeId === "inloopdouche"
                  ? { width: Math.max(product.width, sizeFromCatalog(def, item).width) }
                  : sizeFromCatalog(def, item);
              return resizeProduct(next, product.id, size);
            })
          }
          onClear={() =>
            apply((d) => updateProduct(d, product.id, { catalogItemId: null, look: null }))
          }
        />
        {options.length === 0 && (
          <p className="text-xs text-muted-foreground">
            Voeg producten van dit type toe in de{" "}
            <Link to="/catalogus" className="font-semibold text-primary hover:underline">
              catalogus
            </Link>
            .
          </p>
        )}
      </Section>

      <AttachedFittingPanel design={design} product={product} catalog={catalog} />
      <Section title="Afmetingen">
        {def.variants && (
          <Segmented
            label="Uitvoering"
            value={product.variant}
            options={def.variants.map((v) => ({ value: v.id, label: v.label }))}
            onChange={(variant) => {
              const size = def.variants?.find((v) => v.id === variant)?.size;
              apply((d) => {
                const next = updateProduct(d, product.id, { variant });
                return size && !linked ? resizeProduct(next, product.id, size) : next;
              });
            }}
          />
        )}
        {def.widthPresets && !linked && (
          <Segmented
            label="Breedte kiezen"
            value={product.width}
            options={def.widthPresets.map((w) => ({ value: w, label: String(w) }))}
            onChange={(width) => apply((d) => resizeProduct(d, product.id, { width }))}
          />
        )}
        <NumberField
          label="Breedte"
          value={product.width}
          min={def.ranges.width[0]}
          max={def.ranges.width[1]}
          disabled={!!linked}
          onChange={(width) => resize({ width }, "w")}
        />
        <NumberField
          label="Diepte"
          value={product.depth}
          min={def.ranges.depth[0]}
          max={def.ranges.depth[1]}
          step={1}
          disabled={!!linked}
          onChange={(depth) => resize({ depth }, "d")}
        />
        <NumberField
          label="Hoogte"
          value={product.height}
          min={def.ranges.height[0]}
          max={def.ranges.height[1]}
          disabled={!!linked}
          onChange={(height) => resize({ height }, "h")}
        />
        {def.wallMounted && (
          <NumberField
            label="Montagehoogte (onderkant)"
            value={product.elevation}
            min={0}
            max={Math.max(0, design.room.height - product.height)}
            onChange={(elevation) => resize({ elevation }, "e")}
          />
        )}
      </Section>
    </div>
  );
}

export function OpeningPanel({ design, opening }: { design: Design; opening: Opening }) {
  const apply = useApply();
  const select = useEditorStore((s) => s.select);
  const f = wallFrame(design.room, opening.wall);
  const horizontal = opening.wall === "top" || opening.wall === "bottom";
  const set = (patch: Partial<Opening>, key: string) =>
    apply((d) => updateOpening(d, opening.id, patch), { coalesce: `${opening.id}-${key}` });

  return (
    <div>
      <Section
        title={opening.kind === "door" ? "Deur" : "Raam"}
        action={
          <Button
            variant="ghost"
            size="sm"
            className="h-9 text-destructive hover:text-destructive"
            onClick={() => {
              apply((d) => removeOpening(d, opening.id));
              select(null);
            }}
          >
            <Trash2 /> Verwijderen
          </Button>
        }
      >
        <SelectField
          label="Wand"
          value={opening.wall}
          options={WALL_IDS.map((w) => ({ value: w, label: WALL_LABELS[w] }))}
          onChange={(wall) => apply((d) => updateOpening(d, opening.id, { wall }))}
        />
        <NumberField
          label={`Afstand vanaf hoek ${horizontal ? "links" : "boven"}`}
          value={opening.offset}
          min={0}
          max={f.length - opening.width}
          onChange={(offset) => set({ offset }, "o")}
        />
        <NumberField
          label="Breedte"
          value={opening.width}
          min={30}
          max={f.length}
          onChange={(width) => set({ width }, "w")}
        />
        <NumberField
          label="Hoogte"
          value={opening.height}
          min={20}
          max={design.room.height - opening.sillHeight}
          onChange={(height) => set({ height }, "h")}
        />
        {opening.kind === "window" ? (
          <NumberField
            label="Borstwering (hoogte onderkant)"
            value={opening.sillHeight}
            min={0}
            max={design.room.height - 20}
            onChange={(sillHeight) => set({ sillHeight }, "s")}
          />
        ) : (
          <>
            <Segmented
              label="Scharnierzijde"
              value={opening.hinge}
              options={[
                { value: "start", label: horizontal ? "Links" : "Boven" },
                { value: "end", label: horizontal ? "Rechts" : "Onder" },
              ]}
              onChange={(hinge) => apply((d) => updateOpening(d, opening.id, { hinge }))}
            />
            <Segmented
              label="Draairichting"
              value={opening.opensInward ? "in" : "uit"}
              options={[
                { value: "in", label: "Naar binnen" },
                { value: "uit", label: "Naar buiten" },
              ]}
              onChange={(v) =>
                apply((d) => updateOpening(d, opening.id, { opensInward: v === "in" }))
              }
            />
          </>
        )}
      </Section>
    </div>
  );
}

/* ----------------------------------------------------------------- room */

export function RoomPanel({ design }: { design: Design }) {
  const apply = useApply();
  const select = useEditorStore((s) => s.select);
  const selection = useEditorStore((s) => s.selection);
  const meta = (patch: Partial<Pick<Design, "naam" | "klantnaam" | "adres">>, key: string) =>
    apply((d) => ({ ...d, ...patch }), { coalesce: `meta-${key}` });
  const add = (kind: Opening["kind"]) => {
    const o = createOpening(kind, kind === "door" ? "bottom" : "top", design.room);
    apply((d) => addOpening(d, o));
    select({ kind: "opening", id: o.id });
  };

  return (
    <div>
      <Section title="Klant">
        <TextField
          label="Naam ontwerp"
          value={design.naam}
          onChange={(naam) => meta({ naam }, "naam")}
        />
        <TextField
          label="Klantnaam"
          value={design.klantnaam}
          placeholder="Bijv. Fam. Jansen"
          onChange={(klantnaam) => meta({ klantnaam }, "klant")}
        />
        <TextField
          label="Adres"
          value={design.adres}
          placeholder="Straat en plaats"
          onChange={(adres) => meta({ adres }, "adres")}
        />
      </Section>
      <Section title="Ruimte">
        <NumberField
          label="Lengte"
          value={design.room.length}
          min={80}
          max={1000}
          onChange={(length) => apply((d) => setRoom(d, { length }), { coalesce: "room-l" })}
        />
        <NumberField
          label="Breedte"
          value={design.room.width}
          min={80}
          max={1000}
          onChange={(width) => apply((d) => setRoom(d, { width }), { coalesce: "room-w" })}
        />
        <NumberField
          label="Hoogte"
          value={design.room.height}
          min={200}
          max={400}
          onChange={(height) => apply((d) => setRoom(d, { height }), { coalesce: "room-h" })}
        />
      </Section>
      <Section title="Deuren en ramen">
        <div className="grid grid-cols-2 gap-1.5">
          <Button variant="outline" className="h-11" onClick={() => add("door")}>
            <DoorOpen /> Deur
          </Button>
          <Button variant="outline" className="h-11" onClick={() => add("window")}>
            + Raam
          </Button>
        </div>
        <ul className="space-y-1.5">
          {design.openings.map((o) => (
            <li key={o.id}>
              <button
                type="button"
                onClick={() => select({ kind: "opening", id: o.id })}
                className={cn(
                  "flex h-11 w-full items-center justify-between gap-2 rounded-md border px-3 text-left text-sm hover:bg-accent",
                  selection?.id === o.id ? "border-primary bg-accent" : "border-border bg-card",
                )}
              >
                <span className="truncate font-semibold text-foreground">
                  {o.kind === "door" ? "Deur" : "Raam"} {o.width} cm
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {WALL_LABELS[o.wall]}
                </span>
              </button>
            </li>
          ))}
          {design.openings.length === 0 && (
            <li className="text-sm text-muted-foreground">Nog geen deur of raam.</li>
          )}
        </ul>
      </Section>
    </div>
  );
}

/* -------------------------------------------------------------- finishes */

function TileEditor({
  title,
  finish,
  onChange,
  tiles,
  onPickTile,
  children,
}: {
  title: string;
  finish: TileFinish;
  onChange(f: TileFinish): void;
  tiles: CatalogItem[];
  onPickTile(item: CatalogItem): void;
  children?: React.ReactNode;
}) {
  return (
    <Section title={title}>
      <TilePicker
        title={title}
        tiles={tiles}
        current={finish.item}
        onPick={onPickTile}
        onClear={() => onChange({ ...finish, item: null })}
      />
      {!finish.item && (
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Of een eigen kleur
        </p>
      )}
      <div role="group" aria-label={`${title} kleur`} className="grid grid-cols-3 gap-1.5">
        {TILE_PRESETS.map((p) => {
          const active =
            !finish.item && finish.presetId === p.id && finish.color.toLowerCase() === p.color;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={active}
              onClick={() => onChange({ ...finish, presetId: p.id, color: p.color, item: null })}
              className={cn(
                "flex min-h-16 flex-col items-center justify-center gap-1 rounded-md border p-1.5 text-center hover:bg-accent",
                active ? "border-primary ring-1 ring-primary" : "border-border bg-card",
              )}
            >
              <span
                className="size-6 rounded-sm border border-border"
                style={{ backgroundColor: p.color }}
              />
              <span className="text-[11px] font-semibold leading-tight text-foreground">
                {p.label}
              </span>
            </button>
          );
        })}
      </div>
      <label className="flex h-11 items-center justify-between gap-3 rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground">
        Eigen kleur
        <input
          type="color"
          value={finish.color}
          onChange={(e) => onChange({ ...finish, color: e.target.value, item: null })}
          className="h-7 w-12 cursor-pointer rounded border border-border bg-transparent"
        />
      </label>
      {!finish.item && (
        <SelectField
          label="Tegelformaat"
          value={finish.tileSize}
          options={TILE_SIZES.map((s) => ({ value: s.id, label: s.label }))}
          onChange={(tileSize) => onChange({ ...finish, tileSize, item: null })}
        />
      )}
      {children}
    </Section>
  );
}

export function FinishPanel({ design, catalog }: { design: Design; catalog: CatalogItem[] }) {
  const apply = useApply();
  const f = design.finishes;
  const tiles = catalog.filter((c) => c.kind === "tegel");
  /** A catalogue tile also sets the tile price per m² in the price indication. */
  const pickTile = (where: "floor" | "wall", item: CatalogItem) =>
    apply((d) => ({
      ...d,
      finishes: {
        ...d.finishes,
        [where]: {
          ...d.finishes[where],
          item: tileRef(item),
          ...(item.tegelKleur ? { color: item.tegelKleur } : {}),
        },
      },
      pricing: {
        ...d.pricing,
        includeTiles: true,
        ...(where === "floor" ? { floorTilePrice: item.prijs } : { wallTilePrice: item.prijs }),
      },
    }));
  const set = (patch: Partial<Design["finishes"]>, key?: string) =>
    apply(
      (d) => ({ ...d, finishes: { ...d.finishes, ...patch } }),
      key ? { coalesce: key } : undefined,
    );
  return (
    <div>
      <TileEditor
        title="Vloertegel"
        finish={f.floor}
        onChange={(floor) => set({ floor }, "fin-floor")}
        tiles={tiles}
        onPickTile={(item) => pickTile("floor", item)}
      />
      <TileEditor
        title="Wandtegel"
        finish={f.wall}
        onChange={(wall) => set({ wall }, "fin-wall")}
        tiles={tiles}
        onPickTile={(item) => pickTile("wall", item)}
      >
        <Segmented
          label="Tegelhoogte"
          value={f.wallTileHeight}
          options={[
            { value: "full", label: "Tot plafond" },
            { value: "half", label: "Tot 120 cm" },
          ]}
          onChange={(wallTileHeight) => set({ wallTileHeight })}
        />
      </TileEditor>
      <Section title="Producten">
        <Segmented
          label="Sanitair"
          value={f.sanitair}
          options={SANITAIR_FINISHES.map((x) => ({ value: x.id, label: x.label, swatch: x.color }))}
          onChange={(sanitair) => set({ sanitair })}
        />
        <Segmented
          label="Meubel"
          value={f.meubel}
          options={MEUBEL_FINISHES.map((x) => ({ value: x.id, label: x.label, swatch: x.color }))}
          onChange={(meubel) => set({ meubel })}
        />
        <GlobalTapColour design={design} catalog={catalog} />
      </Section>
    </div>
  );
}

/* ----------------------------------------------------------------- price */

export function PricePanel({ design, catalog }: { design: Design; catalog: CatalogItem[] }) {
  const apply = useApply();
  const summary = computePrice(design, catalog, typeLabel);
  const set = (patch: Partial<Design["pricing"]>, key?: string) =>
    apply(
      (d) => ({ ...d, pricing: { ...d.pricing, ...patch } }),
      key ? { coalesce: key } : undefined,
    );
  const p = design.pricing;
  return (
    <div>
      <Section title="Prijsindicatie">
        <PriceTable summary={summary} />
      </Section>
      <LooseFittingsPanel design={design} catalog={catalog} />
      <Section title="Tegels">
        <label className="flex min-h-11 items-center justify-between gap-3 text-sm font-medium text-foreground">
          Tegels meerekenen
          <Switch
            checked={p.includeTiles}
            onCheckedChange={(includeTiles) => set({ includeTiles })}
          />
        </label>
        {p.includeTiles && (
          <>
            <NumberField
              label={`Vloertegel (${formatM2(summary.floorArea)})`}
              unit="€/m²"
              value={p.floorTilePrice}
              min={0}
              max={1000}
              onChange={(floorTilePrice) => set({ floorTilePrice }, "price-floor")}
            />
            <NumberField
              label={`Wandtegel (${formatM2(summary.wallArea)})`}
              unit="€/m²"
              value={p.wallTilePrice}
              min={0}
              max={1000}
              onChange={(wallTilePrice) => set({ wallTilePrice }, "price-wall")}
            />
          </>
        )}
      </Section>
      <Section title="Arbeid">
        <label className="flex min-h-11 items-center justify-between gap-3 text-sm font-medium text-foreground">
          Arbeid meerekenen
          <Switch
            checked={p.includeLabour}
            onCheckedChange={(includeLabour) => set({ includeLabour })}
          />
        </label>
        {p.includeLabour && (
          <NumberField
            label="Vast bedrag"
            unit="€"
            step={100}
            value={p.labour}
            min={0}
            max={1000000}
            onChange={(labour) => set({ labour }, "price-labour")}
          />
        )}
      </Section>
    </div>
  );
}
