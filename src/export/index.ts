import { dxfExporter } from "./dxf";
import { jsonExporter } from "./json";
import { pngExporter } from "./png";
import type { Exporter, ExportResult } from "./types";

export type { Exporter, ExportContext, ExportResult } from "./types";
export { dxfExporter, jsonExporter, pngExporter };

/** Every available export format. Add new exporters here. */
export const EXPORTERS: Exporter[] = [dxfExporter, jsonExporter, pngExporter];

export function download({ filename, blob }: ExportResult): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
