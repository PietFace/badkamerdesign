import type { CatalogItem, Design } from "@/domain/types";

export interface ExportContext {
  catalog: CatalogItem[];
  /** The WebGL canvas of the 3D view, when one is on screen. */
  canvas3d: HTMLCanvasElement | null;
  typeLabel(typeId: string): string;
}

export interface ExportResult {
  filename: string;
  blob: Blob;
}

/**
 * Common shape of every export format. To add one (IFC, PDF, …): create a
 * file in this folder that exports an Exporter and list it in ./index.ts.
 */
export interface Exporter {
  id: string;
  /** Dutch button label. */
  label: string;
  extension: string;
  run(design: Design, context: ExportContext): Promise<ExportResult>;
}

export function fileBase(design: Design): string {
  const name = [design.klantnaam, design.naam].filter(Boolean).join(" ") || "badkamer";
  return (
    name
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .toLowerCase() || "badkamer"
  );
}
