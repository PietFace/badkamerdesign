import type { Exporter } from "./types";
import { fileBase } from "./types";

/** Snapshot of the 3D view. Needs the 3D view on screen. */
export const pngExporter: Exporter = {
  id: "png",
  label: "Afbeelding opslaan",
  extension: "png",
  async run(design, { canvas3d }) {
    if (!canvas3d) throw new Error("De 3D-weergave is niet zichtbaar.");
    const blob = await new Promise<Blob | null>((resolve) => canvas3d.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("De afbeelding kon niet worden gemaakt.");
    return { filename: `${fileBase(design)}-3d.png`, blob };
  },
};
