import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Editor } from "@/components/editor/Editor";
import { Button } from "@/components/ui/button";
import type { Design } from "@/domain/types";
import { designRepository } from "@/lib/storage";
import { useEditorStore } from "@/store/editor-store";

export const Route = createFileRoute("/ontwerp/$id")({
  // The editor is WebGL plus browser storage; nothing useful to render on the server.
  ssr: false,
  head: () => ({
    meta: [
      { title: "Ontwerp – BadkamerSchets" },
      { name: "description", content: "Badkamer schetsen: plattegrond, 3D-weergave en prijsindicatie." },
      { property: "og:title", content: "Ontwerp – BadkamerSchets" },
      { property: "og:description", content: "Badkamer schetsen: plattegrond, 3D-weergave en prijsindicatie." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: EditorRoute,
});

function EditorRoute() {
  const { id } = Route.useParams();
  const design = useEditorStore((s) => s.design);
  const [missing, setMissing] = useState(false);
  // The design object as last written, so an unchanged design is never re-saved.
  const saved = useRef<Design | null>(null);

  useEffect(() => {
    let active = true;
    setMissing(false);
    designRepository.get(id).then((d) => {
      if (!active) return;
      if (d) {
        saved.current = d;
        useEditorStore.getState().load(d);
      }
      else setMissing(true);
    });
    return () => {
      active = false;
    };
  }, [id]);

  // Autosave shortly after every change, and once more when leaving.
  useEffect(() => {
    const flush = () => {
      const current = useEditorStore.getState().design;
      if (!current || current === saved.current) return;
      saved.current = current;
      void designRepository.save({ ...current, updatedAt: new Date().toISOString() });
    };
    if (!design || design.id !== id) return;
    const timer = setTimeout(flush, 400);
    return () => clearTimeout(timer);
  }, [design, id]);
  useEffect(
    () => () => {
      const current = useEditorStore.getState().design;
      if (current && current !== saved.current) {
        saved.current = current;
        void designRepository.save({ ...current, updatedAt: new Date().toISOString() });
      }
    },
    [],
  );

  if (missing) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
        <h1 className="text-xl font-bold text-foreground">Ontwerp niet gevonden</h1>
        <p className="text-sm text-muted-foreground">Dit ontwerp bestaat niet (meer) op dit apparaat.</p>
        <Button asChild className="h-11">
          <Link to="/">Naar ontwerpen</Link>
        </Button>
      </div>
    );
  }
  if (!design || design.id !== id) {
    return <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">Ontwerp laden…</div>;
  }
  return <Editor design={design} />;
}
