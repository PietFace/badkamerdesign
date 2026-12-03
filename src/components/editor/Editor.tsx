import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Camera,
  Copy,
  Download,
  Presentation,
  Redo2,
  RotateCw,
  Trash2,
  TriangleAlert,
  Undo2,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { toast } from "sonner";
import { Scene3D } from "@/components/three/Scene3D";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  addProduct,
  duplicateProduct,
  moveProduct,
  removeOpening,
  removeProduct,
  rotateProduct,
  updateOpening,
} from "@/domain/design-ops";
import { CONFLICT_LABELS, findConflicts } from "@/domain/geometry";
import type { Design } from "@/domain/types";
import { download, dxfExporter, jsonExporter, pngExporter, type Exporter } from "@/export";
import { useCatalog } from "@/hooks/use-catalog";
import { cn } from "@/lib/utils";
import { createPlacedProduct, productType, typeCollides, typeLabel } from "@/products/registry";
import { useEditorStore, type ViewMode } from "@/store/editor-store";
import { FinishPanel, OpeningPanel, PricePanel, ProductPanel, RoomPanel } from "./panels";
import { Plan2D, type Plan2DHandle } from "./Plan2D";
import { ProductPalette, ProductThumb } from "./ProductPalette";

const VIEWS: { id: ViewMode; label: string }[] = [
  { id: "2d", label: "2D" },
  { id: "split", label: "2D | 3D" },
  { id: "3d", label: "3D" },
];

type PanelTab = "selectie" | "ruimte" | "afwerking" | "prijs";

export function Editor({ design }: { design: Design }) {
  const { apply, checkpoint, undo, redo, select, setView } = useEditorStore.getState();
  const selection = useEditorStore((s) => s.selection);
  const view = useEditorStore((s) => s.view);
  const canUndo = useEditorStore((s) => s.past.length > 0);
  const canRedo = useEditorStore((s) => s.future.length > 0);
  const { items: catalog } = useCatalog();

  const plan = useRef<Plan2DHandle>(null);
  const canvas3d = useRef<HTMLCanvasElement | null>(null);
  const [tab, setTab] = useState<PanelTab>("ruimte");
  const [ghost, setGhost] = useState<{ typeId: string; x: number; y: number } | null>(null);

  const conflicts = useMemo(
    () => findConflicts(design.room, design.openings, design.products, typeCollides),
    [design.room, design.openings, design.products],
  );
  const selectedProduct =
    selection?.kind === "product" ? design.products.find((p) => p.id === selection.id) : undefined;
  const selectedOpening =
    selection?.kind === "opening" ? design.openings.find((o) => o.id === selection.id) : undefined;

  useEffect(() => {
    if (selection) setTab("selectie");
  }, [selection]);

  const addAt = useCallback(
    (typeId: string, at: { x: number; y: number } | null) => {
      const room = useEditorStore.getState().design?.room;
      if (!room) return;
      const product = createPlacedProduct(
        typeId,
        room,
        at?.x ?? room.length / 2,
        at?.y ?? room.width / 2,
      );
      if (!product) return;
      apply((d) => addProduct(d, product));
      select({ kind: "product", id: product.id });
    },
    [apply, select],
  );

  // Palette: a tap adds the product in the middle, a drag drops it where released.
  const startPaletteDrag = (typeId: string, e: ReactPointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const sx = e.clientX;
    const sy = e.clientY;
    let moved = false;
    const move = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 8) return;
      moved = true;
      setGhost({ typeId, x: ev.clientX, y: ev.clientY });
    };
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      setGhost(null);
    };
    const up = (ev: PointerEvent) => {
      stop();
      if (!moved) addAt(typeId, null);
      else {
        const at = plan.current?.clientToPlan(ev.clientX, ev.clientY);
        if (at) addAt(typeId, at);
      }
    };
    const cancel = () => stop();
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
  };

  const rotateSelected = useCallback(() => {
    const s = useEditorStore.getState().selection;
    if (s?.kind === "product") apply((d) => rotateProduct(d, s.id));
  }, [apply]);
  const deleteSelected = useCallback(() => {
    const s = useEditorStore.getState().selection;
    if (!s) return;
    apply((d) => (s.kind === "product" ? removeProduct(d, s.id) : removeOpening(d, s.id)));
    select(null);
  }, [apply, select]);
  const duplicateSelected = useCallback(() => {
    const s = useEditorStore.getState().selection;
    if (s?.kind !== "product") return;
    const out: { id: string | null } = { id: null };
    apply((d) => {
      const r = duplicateProduct(d, s.id);
      out.id = r.newId;
      return r.design;
    });
    if (out.id) select({ kind: "product", id: out.id });
  }, [apply, select]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (
        el &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.tagName === "SELECT" ||
          el.isContentEditable)
      )
        return;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (mod && key === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (mod && (key === "y" || (key === "z" && e.shiftKey))) {
        e.preventDefault();
        redo();
      } else if (key === "delete" || key === "backspace") {
        if (useEditorStore.getState().selection) {
          e.preventDefault();
          deleteSelected();
        }
      } else if (key === "r" && !mod) rotateSelected();
      else if (key === "escape") select(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, select, deleteSelected, rotateSelected]);

  const runExport = async (exporter: Exporter) => {
    try {
      const result = await exporter.run(design, { catalog, canvas3d: canvas3d.current, typeLabel });
      download(result);
      toast.success(`${result.filename} opgeslagen`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Exporteren is mislukt.");
    }
  };

  const warnings = Object.entries(conflicts);
  const show2d = view !== "3d";
  const show3d = view !== "2d";
  const ghostDef = ghost ? productType(ghost.typeId) : undefined;

  return (
    <div className="flex h-dvh flex-col bg-background text-foreground">
      {/* Toolbar */}
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border bg-card px-2">
        <Button asChild variant="ghost" className="h-11 px-3">
          <Link to="/" aria-label="Terug naar ontwerpen">
            <ArrowLeft /> <span className="hidden lg:inline">Ontwerpen</span>
          </Link>
        </Button>
        <div className="min-w-0 flex-1 px-1">
          <p className="truncate text-sm font-bold leading-tight">{design.naam}</p>
          <p className="truncate text-xs text-muted-foreground">
            {design.klantnaam || "Geen klantnaam"}
          </p>
        </div>
        <Button
          variant="ghost"
          className="size-11"
          onClick={undo}
          disabled={!canUndo}
          aria-label="Ongedaan maken"
          title="Ongedaan maken (Ctrl+Z)"
        >
          <Undo2 />
        </Button>
        <Button
          variant="ghost"
          className="size-11"
          onClick={redo}
          disabled={!canRedo}
          aria-label="Opnieuw"
          title="Opnieuw (Ctrl+Y)"
        >
          <Redo2 />
        </Button>
        <div role="group" aria-label="Weergave" className="flex shrink-0 rounded-lg bg-muted p-1">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              aria-pressed={view === v.id}
              onClick={() => setView(v.id)}
              className={cn(
                "h-9 rounded-md px-3 text-sm font-semibold",
                view === v.id
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {v.label}
            </button>
          ))}
        </div>
        <Button
          variant="outline"
          className="h-11 px-3"
          disabled={!show3d}
          onClick={() => runExport(pngExporter)}
          title="Afbeelding opslaan"
        >
          <Camera /> <span className="hidden xl:inline">Afbeelding opslaan</span>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="h-11 px-3">
              <Download /> <span className="hidden xl:inline">Exporteren</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem className="h-11" onSelect={() => runExport(dxfExporter)}>
              {dxfExporter.label} (voor Palette CAD)
            </DropdownMenuItem>
            <DropdownMenuItem className="h-11" onSelect={() => runExport(jsonExporter)}>
              {jsonExporter.label}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button asChild className="h-11 px-3">
          <Link to="/klant/$id" params={{ id: design.id }}>
            <Presentation /> <span className="hidden md:inline">Klantweergave</span>
          </Link>
        </Button>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className="w-44 shrink-0 border-r border-border bg-card lg:w-52">
          <ProductPalette onStartDrag={startPaletteDrag} onAdd={(typeId) => addAt(typeId, null)} />
        </aside>

        <main className="flex min-h-0 min-w-0 flex-1 flex-col xl:flex-row">
          {show2d && (
            <div className="relative flex min-h-0 min-w-0 flex-1 flex-col bg-plan-canvas">
              <Plan2D
                ref={plan}
                className="min-h-0 w-full flex-1"
                design={design}
                selection={selection}
                conflicts={conflicts}
                onSelect={select}
                onDragStart={checkpoint}
                onMoveProduct={(id, x, y) =>
                  apply((d) => moveProduct(d, id, x, y), { history: false })
                }
                onMoveOpening={(id, offset) =>
                  apply((d) => updateOpening(d, id, { offset }), { history: false })
                }
              />
              {selection && (
                <div className="absolute left-1/2 top-2 flex -translate-x-1/2 items-center gap-1 rounded-lg border border-border bg-card p-1 shadow-md">
                  {selectedProduct && (
                    <>
                      <Button
                        variant="ghost"
                        className="h-11 px-3"
                        onClick={rotateSelected}
                        title="Draaien (R)"
                      >
                        <RotateCw /> Draaien
                      </Button>
                      <Button
                        variant="ghost"
                        className="size-11"
                        onClick={duplicateSelected}
                        aria-label="Dupliceren"
                        title="Dupliceren"
                      >
                        <Copy />
                      </Button>
                    </>
                  )}
                  <Button
                    variant="ghost"
                    className="size-11 text-destructive hover:text-destructive"
                    onClick={deleteSelected}
                    aria-label="Verwijderen"
                    title="Verwijderen (Delete)"
                  >
                    <Trash2 />
                  </Button>
                </div>
              )}
              {warnings.length > 0 && (
                <div
                  role="status"
                  className="absolute inset-x-2 bottom-2 flex items-start gap-2 rounded-lg border border-plan-warn/40 bg-card px-3 py-2 text-sm shadow-md"
                >
                  <TriangleAlert className="mt-0.5 size-4 shrink-0 text-plan-warn" />
                  <ul className="min-w-0 space-y-0.5">
                    {warnings.map(([id, kinds]) => {
                      const p = design.products.find((x) => x.id === id);
                      return (
                        <li key={id} className="truncate">
                          <span className="font-semibold">
                            {p ? typeLabel(p.typeId) : "Product"}:
                          </span>{" "}
                          {kinds.map((k) => CONFLICT_LABELS[k].toLowerCase()).join(", ")}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}
          {show3d && (
            <div
              className={cn(
                "relative min-h-0 min-w-0 flex-1",
                show2d && "border-t border-border xl:border-l xl:border-t-0",
              )}
            >
              <Scene3D
                design={design}
                catalog={catalog}
                canvasRef={canvas3d}
                className="absolute inset-0"
              />
              <p className="pointer-events-none absolute bottom-2 left-3 text-xs text-muted-foreground">
                Sleep om te draaien · knijp of scroll om te zoomen
              </p>
            </div>
          )}
        </main>

        <aside className="flex w-72 shrink-0 flex-col border-l border-border bg-card lg:w-80">
          <Tabs
            value={tab}
            onValueChange={(v) => setTab(v as PanelTab)}
            className="flex min-h-0 flex-1 flex-col"
          >
            <TabsList className="m-2 grid h-11 grid-cols-4">
              <TabsTrigger value="selectie" className="h-9 px-1">
                Selectie
              </TabsTrigger>
              <TabsTrigger value="ruimte" className="h-9 px-1">
                Ruimte
              </TabsTrigger>
              <TabsTrigger value="afwerking" className="h-9 px-1">
                Afwerking
              </TabsTrigger>
              <TabsTrigger value="prijs" className="h-9 px-1">
                Prijs
              </TabsTrigger>
            </TabsList>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <TabsContent value="selectie" className="mt-0">
                {selectedProduct ? (
                  <ProductPanel
                    design={design}
                    product={selectedProduct}
                    catalog={catalog}
                    conflicts={conflicts[selectedProduct.id] ?? []}
                  />
                ) : selectedOpening ? (
                  <OpeningPanel design={design} opening={selectedOpening} />
                ) : (
                  <p className="px-4 py-8 text-center text-sm leading-relaxed text-muted-foreground">
                    Tik op een product, deur of raam in de plattegrond om de eigenschappen te zien.
                  </p>
                )}
              </TabsContent>
              <TabsContent value="ruimte" className="mt-0">
                <RoomPanel design={design} />
              </TabsContent>
              <TabsContent value="afwerking" className="mt-0">
                <FinishPanel design={design} catalog={catalog} />
              </TabsContent>
              <TabsContent value="prijs" className="mt-0">
                <PricePanel design={design} catalog={catalog} />
              </TabsContent>
            </div>
          </Tabs>
        </aside>
      </div>

      {ghost && ghostDef && (
        <div
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rounded-lg border border-primary bg-card/90 p-1 shadow-lg"
          style={{ left: ghost.x, top: ghost.y }}
        >
          <ProductThumb def={ghostDef} className="size-16" />
        </div>
      )}
    </div>
  );
}
