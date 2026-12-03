import type { PointerEvent as ReactPointerEvent } from "react";
import { PRODUCT_TYPES } from "@/products/registry";
import type { ProductTypeDef } from "@/products/types";

export function ProductThumb({ def, className }: { def: ProductTypeDef; className?: string }) {
  const { width: w, depth: d } = def.defaults;
  const size = Math.max(w, d, 40) + 8;
  const preview = {
    id: "preview",
    typeId: def.id,
    x: 0,
    y: 0,
    rotation: 0 as const,
    ...def.defaults,
    variant: def.variants?.[0]?.id ?? null,
    catalogItemId: null,
  };
  return (
    <svg viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`} className={className} aria-hidden>
      <def.Render2D w={w} d={d} product={preview} />
    </svg>
  );
}

export function ProductPalette({
  onStartDrag,
  onAdd,
}: {
  /** Pointer went down on a product: the editor decides between a tap (add) and a drag. */
  onStartDrag(typeId: string, e: ReactPointerEvent): void;
  /** Keyboard activation. */
  onAdd(typeId: string): void;
}) {
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-border px-3 py-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Producten
        </h2>
        <p className="mt-1 text-xs leading-snug text-muted-foreground">
          Tik om toe te voegen of sleep naar de plattegrond.
        </p>
      </div>
      <ul className="grid flex-1 auto-rows-min grid-cols-2 gap-2 overflow-y-auto p-2">
        {PRODUCT_TYPES.map((def) => (
          <li key={def.id}>
            <button
              type="button"
              data-testid={`palette-${def.id}`}
              className="flex w-full flex-col items-center gap-1 rounded-lg border border-border bg-card px-1 pb-2 pt-1 text-center hover:border-primary hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              style={{ touchAction: "pan-y" }}
              onPointerDown={(e) => onStartDrag(def.id, e)}
              onClick={(e) => {
                if (e.detail === 0) onAdd(def.id);
              }}
            >
              <ProductThumb def={def} className="size-14" />
              <span className="text-[11px] font-semibold leading-tight text-foreground">
                {def.label}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
