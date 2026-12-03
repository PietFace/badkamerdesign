import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Pencil, Printer } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Wordmark } from "@/components/AppHeader";
import { Plan2D } from "@/components/editor/Plan2D";
import { PriceTable } from "@/components/PriceTable";
import { Scene3D } from "@/components/three/Scene3D";
import { Button } from "@/components/ui/button";
import {
  KRAAN_FINISHES,
  MEUBEL_FINISHES,
  SANITAIR_FINISHES,
  tilePreset,
  tileSize,
} from "@/domain/finishes";
import { computePrice } from "@/domain/pricing";
import { useCatalog } from "@/hooks/use-catalog";
import { designRepository } from "@/lib/storage";
import { typeLabel } from "@/products/registry";
import { fittingModel } from "@/domain/may-catalog";

export const Route = createFileRoute("/klant/$id")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Klantweergave – BadkamerSchets" },
      {
        name: "description",
        content:
          "Presentatie van het badkamerontwerp: 3D-weergave, plattegrond, producten en prijsindicatie.",
      },
      { property: "og:title", content: "Klantweergave – BadkamerSchets" },
      {
        property: "og:description",
        content:
          "Presentatie van het badkamerontwerp: 3D-weergave, plattegrond, producten en prijsindicatie.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ClientView,
});

const dateFmt = new Intl.DateTimeFormat("nl-NL", {
  day: "numeric",
  month: "long",
  year: "numeric",
});
const labelOf = <T extends string>(list: { id: T; label: string }[], id: T) =>
  list.find((x) => x.id === id)?.label ?? id;

function ClientView() {
  const { id } = Route.useParams();
  const { data: design } = useQuery({
    queryKey: ["design", id],
    queryFn: () => designRepository.get(id),
    gcTime: 0,
  });
  const { items: catalog } = useCatalog();
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const [snapshot, setSnapshot] = useState<string | null>(null);

  // WebGL canvases do not print reliably, so a still image takes its place on paper.
  useEffect(() => {
    const before = () => {
      const url = canvas.current?.toDataURL("image/png");
      if (url) flushSync(() => setSnapshot(url));
    };
    window.addEventListener("beforeprint", before);
    return () => window.removeEventListener("beforeprint", before);
  }, []);

  if (design === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Ontwerp laden…
      </div>
    );
  }
  if (design === null) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
        <h1 className="text-xl font-bold text-foreground">Ontwerp niet gevonden</h1>
        <Button asChild className="h-11">
          <Link to="/">Naar ontwerpen</Link>
        </Button>
      </div>
    );
  }

  const summary = computePrice(design, catalog, typeLabel);
  const f = design.finishes;
  const finishes: [string, string][] = [
    ["Vloertegel", `${tilePreset(f.floor.presetId).label}, ${tileSize(f.floor.tileSize).label}`],
    [
      "Wandtegel",
      `${tilePreset(f.wall.presetId).label}, ${tileSize(f.wall.tileSize).label}, ${f.wallTileHeight === "full" ? "tot plafond" : "tot 120 cm"}`,
    ],
    ["Sanitair", labelOf(SANITAIR_FINISHES, f.sanitair)],
    ["Meubel", labelOf(MEUBEL_FINISHES, f.meubel)],
    ["Kraan", labelOf(KRAAN_FINISHES, f.kraan)],
  ];
  const card = "print-break-avoid rounded-xl border border-border bg-card p-5";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="no-print sticky top-0 z-10 border-b border-border bg-card">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-4">
          <Button asChild variant="ghost" className="h-11 px-3">
            <Link to="/">
              <ArrowLeft /> Ontwerpen
            </Link>
          </Button>
          <div className="flex gap-2">
            <Button asChild variant="outline" className="h-11">
              <Link to="/ontwerp/$id" params={{ id }}>
                <Pencil /> Bewerken
              </Link>
            </Button>
            <Button
              className="h-11"
              onClick={() => {
                const url = canvas.current?.toDataURL("image/png");
                if (url) flushSync(() => setSnapshot(url));
                window.print();
              }}
            >
              <Printer /> Afdrukken / PDF
            </Button>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-5xl space-y-5 px-4 py-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              Badkamerontwerp · schets
            </p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight">{design.naam}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {[design.klantnaam, design.adres, dateFmt.format(new Date(design.updatedAt))]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <Wordmark />
        </header>

        <section className={`${card} p-0`} aria-label="3D-weergave">
          <div className="no-print relative h-[460px] overflow-hidden rounded-xl">
            <Scene3D
              design={design}
              catalog={catalog}
              canvasRef={canvas}
              className="absolute inset-0"
            />
          </div>
          {snapshot && (
            <img
              src={snapshot}
              alt="3D-weergave van de badkamer"
              className="print-only w-full rounded-xl"
            />
          )}
        </section>

        <div className="grid gap-5 md:grid-cols-2 print:grid-cols-2">
          <section className={card}>
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Plattegrond
            </h2>
            <Plan2D design={design} readOnly className="mt-2 aspect-[4/3] w-full" />
            <p className="mt-2 text-xs text-muted-foreground">
              Ruimte {design.room.length} × {design.room.width} cm, hoogte {design.room.height} cm.
              Maten in cm.
            </p>
          </section>
          <section className={card}>
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Afwerking
            </h2>
            <dl className="mt-3 divide-y divide-border text-sm">
              {finishes.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3 py-2">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        {(design.fittings ?? []).length > 0 && (
          <section className={card}>
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Gekozen kranen & toebehoren
            </h2>
            <ul className="mt-3 divide-y divide-border">
              {design.fittings.map((fitting) => {
                const item = catalog.find((c) => c.id === fitting.catalogItemId);
                return (
                  <li key={fitting.id} className="py-2 text-sm">
                    <p className="font-semibold">
                      {fitting.quantity} ×{" "}
                      {item ? fittingModel(item) : "Kraan niet meer in catalogus"}
                    </p>
                    <p className="text-muted-foreground">
                      {item?.kleur ? labelOf(KRAAN_FINISHES, item.kleur) : "Grijs inbouwdeel"}
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        <section className={card}>
          <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
            Producten en prijsindicatie
          </h2>
          <div className="mt-2">
            <PriceTable summary={summary} showLinks />
          </div>
        </section>
      </main>
    </div>
  );
}
