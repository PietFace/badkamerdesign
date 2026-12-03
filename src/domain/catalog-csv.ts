import type { CatalogItem } from "./types";
import { KRAAN_CATEGORIES } from "./may-catalog";
import { KRAAN_FINISHES } from "./finishes";

export const CSV_COLUMNS = [
  "naam",
  "type",
  "merk",
  "breedte",
  "diepte",
  "hoogte",
  "prijs",
  "url",
  "notities",
  "kind",
  "categorie",
  "serie",
  "kleur",
  "bron",
  "bronDatum",
  "importSet",
  "id",
] as const;

const quote = (value: string) =>
  /[";\n\r,]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

/** Semicolon separated with decimal comma, which is what Dutch Excel opens directly. */
export function catalogToCsv(items: CatalogItem[]): string {
  const rows = items.map((i) =>
    [
      i.naam,
      i.typeId,
      i.merk,
      String(i.breedte),
      String(i.diepte),
      String(i.hoogte),
      i.prijs.toFixed(2).replace(".", ","),
      i.url,
      i.notities,
      i.kind ?? "product",
      i.categorie ?? "",
      i.serie ?? "",
      i.kleur ?? "",
      i.bron ?? "",
      i.bronDatum ?? "",
      i.importSet ?? "",
      i.id,
    ]
      .map(quote)
      .join(";"),
  );
  return [CSV_COLUMNS.join(";"), ...rows].join("\r\n") + "\r\n";
}

function splitRows(text: string, sep: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i] ?? "";
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

function parseNumber(value: string): number {
  const cleaned = value.replace(/[€\s]/g, "");
  const normalised =
    cleaned.includes(",") && cleaned.includes(".")
      ? cleaned.replace(/\./g, "").replace(",", ".")
      : cleaned.replace(",", ".");
  const n = Number(normalised);
  return Number.isFinite(n) ? n : 0;
}

export interface CsvImportResult {
  items: (Omit<CatalogItem, "id"> & { id?: string })[];
  skipped: number;
}

/**
 * Reads a catalogue CSV (`;` or `,` separated, header row required). Rows
 * without a name or with an unknown product type are skipped and counted.
 */
export function parseCatalogCsv(
  text: string,
  resolveType: (value: string) => string | null,
): CsvImportResult {
  const clean = text.replace(/^\uFEFF/, "");
  const firstLine = clean.split(/\r?\n/)[0] ?? "";
  const sep = firstLine.split(";").length >= firstLine.split(",").length ? ";" : ",";
  const rows = splitRows(clean, sep);
  const header = (rows[0] ?? []).map((h) => h.trim().toLowerCase());
  const col = (row: string[], name: string) => (row[header.indexOf(name)] ?? "").trim();
  const items: (Omit<CatalogItem, "id"> & { id?: string })[] = [];
  let skipped = 0;
  for (const row of rows.slice(1)) {
    const naam = col(row, "naam");
    const kind = col(row, "kind") === "kraan" ? "kraan" : "product";
    const typeId = kind === "kraan" ? "kraan" : resolveType(col(row, "type"));
    if (!naam || !typeId) {
      skipped++;
      continue;
    }
    const categorie = KRAAN_CATEGORIES.find((c) => c === col(row, "categorie"));
    const kleur = KRAAN_FINISHES.find((c) => c.id === col(row, "kleur"))?.id;
    items.push({
      naam,
      typeId,
      kind,
      ...(col(row, "id") ? { id: col(row, "id") } : {}),
      ...(categorie ? { categorie } : {}),
      ...(col(row, "serie") === "Forma"
        ? { serie: "Forma" as const }
        : col(row, "serie") === "Stilo"
          ? { serie: "Stilo" as const }
          : kind === "kraan"
            ? { serie: null }
            : {}),
      ...(kleur ? { kleur } : {}),
      ...(col(row, "bron") ? { bron: col(row, "bron") } : {}),
      ...(col(row, "brondatum") ? { bronDatum: col(row, "brondatum") } : {}),
      ...(col(row, "importset") ? { importSet: col(row, "importset") } : {}),
      merk: col(row, "merk"),
      breedte: kind === "kraan" ? 0 : parseNumber(col(row, "breedte")),
      diepte: kind === "kraan" ? 0 : parseNumber(col(row, "diepte")),
      hoogte: kind === "kraan" ? 0 : parseNumber(col(row, "hoogte")),
      prijs: parseNumber(col(row, "prijs")),
      url: col(row, "url"),
      notities: col(row, "notities"),
      voorbeeld: false,
      modelUrl: null,
    });
  }
  return { items, skipped };
}
