import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Copy, Plus, Presentation, Trash2 } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { createEmptyDesign, duplicateDesign } from "@/domain/design-ops";
import type { Design } from "@/domain/types";
import { designRepository } from "@/lib/storage";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Ontwerpen – BadkamerSchets" },
      { name: "description", content: "Al je badkamerschetsen per klant: openen, dupliceren of een nieuw ontwerp starten." },
      { property: "og:title", content: "Ontwerpen – BadkamerSchets" },
      { property: "og:description", content: "Al je badkamerschetsen per klant: openen, dupliceren of een nieuw ontwerp starten." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProjectsPage,
});

const DESIGNS = ["designs"] as const;
const dateFmt = new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "long", year: "numeric" });

function ProjectsPage() {
  const navigate = useNavigate();
  const client = useQueryClient();
  const { data: designs } = useQuery({ queryKey: DESIGNS, queryFn: () => designRepository.list() });
  const refresh = () => client.invalidateQueries({ queryKey: DESIGNS });

  const create = useMutation({
    mutationFn: async () => {
      const design = createEmptyDesign();
      await designRepository.save(design);
      return design;
    },
    onSuccess: (design) => navigate({ to: "/ontwerp/$id", params: { id: design.id } }),
  });
  const duplicate = useMutation({
    mutationFn: (design: Design) => designRepository.save(duplicateDesign(design)),
    onSuccess: refresh,
  });
  const remove = useMutation({ mutationFn: (id: string) => designRepository.remove(id), onSuccess: refresh });

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
          <div className="min-w-0">
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Ontwerpen</h1>
            <p className="mt-1 text-sm text-muted-foreground">Een snelle schets per klant, voordat je in Palette CAD begint.</p>
          </div>
          <Button className="h-12 px-5 text-base" onClick={() => create.mutate()} disabled={create.isPending}>
            <Plus /> Nieuw ontwerp
          </Button>
        </div>

        {designs === undefined ? (
          <p className="mt-10 text-sm text-muted-foreground">Ontwerpen laden…</p>
        ) : designs.length === 0 ? (
          <div className="mt-10 rounded-xl border border-dashed border-border bg-card p-10 text-center">
            <p className="text-lg font-semibold text-foreground">Nog geen ontwerpen</p>
            <p className="mt-1 text-sm text-muted-foreground">Start je eerste schets met "Nieuw ontwerp".</p>
          </div>
        ) : (
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {designs.map((d) => (
              <li key={d.id} className="flex flex-col rounded-xl border border-border bg-card shadow-xs">
                <Link
                  to="/ontwerp/$id"
                  params={{ id: d.id }}
                  className="block flex-1 rounded-t-xl p-5 hover:bg-accent/50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <h2 className="truncate text-lg font-bold text-foreground">{d.naam}</h2>
                  <p className="mt-2 truncate text-sm font-semibold text-foreground">{d.klantnaam || "Geen klantnaam"}</p>
                  <p className="truncate text-sm text-muted-foreground">{d.adres || "Geen adres"}</p>
                  <p className="mt-3 text-xs text-muted-foreground">
                    {dateFmt.format(new Date(d.updatedAt))} · {d.room.length} × {d.room.width} cm · {d.products.length} producten
                  </p>
                </Link>
                <div className="flex items-center gap-1 border-t border-border p-2">
                  <Button asChild variant="ghost" className="h-11 flex-1">
                    <Link to="/klant/$id" params={{ id: d.id }}>
                      <Presentation /> Klantweergave
                    </Link>
                  </Button>
                  <Button variant="ghost" className="size-11" aria-label={`Dupliceer ${d.naam}`} title="Dupliceren" onClick={() => duplicate.mutate(d)}>
                    <Copy />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" className="size-11 text-destructive hover:text-destructive" aria-label={`Verwijder ${d.naam}`} title="Verwijderen">
                        <Trash2 />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Ontwerp verwijderen?</AlertDialogTitle>
                        <AlertDialogDescription>"{d.naam}" wordt definitief verwijderd. Dit kan niet ongedaan worden gemaakt.</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Annuleren</AlertDialogCancel>
                        <AlertDialogAction onClick={() => remove.mutate(d.id)}>Verwijderen</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
