import type { Exporter } from "./types";
import { fileBase } from "./types";

export const JSON_FORMAT = "badkamerschets-design";
export const JSON_VERSION = 1;

/** Full design plus the catalogue items it links to, so the file stands on its own. */
export const jsonExporter: Exporter = {
  id: "json",
  label: "Exporteer JSON",
  extension: "json",
  async run(design, { catalog }) {
    const linked = new Set(design.products.map((p) => p.catalogItemId).filter(Boolean));
    for (const fitting of design.fittings ?? []) linked.add(fitting.catalogItemId);
    const payload = {
      format: JSON_FORMAT,
      version: JSON_VERSION,
      units: "cm",
      exportedAt: new Date().toISOString(),
      design: { ...design, fittings: design.fittings ?? [] },
      catalogItems: catalog.filter((c) => linked.has(c.id)),
    };
    return {
      filename: `${fileBase(design)}.json`,
      blob: new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }),
    };
  },
};
