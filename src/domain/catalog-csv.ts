import type { CatalogItem } from "./types";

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
] as const;

const quote = (value: string) => (/[";\n\r,]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);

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
    const ch = text[i]!;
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
  items: Omit<CatalogItem, "id">[];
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
  const items: Omit<CatalogItem, "id">[] = [];
  let skipped = 0;
  for (const row of rows.slice(1)) {
    const naam = col(row, "naam");
    const typeId = resolveType(col(row, "type"));
    if (!naam || !typeId) {
      skipped++;
      continue;
    }
    items.push({
      naam,
      typeId,
      merk: col(row, "merk"),
      breedte: parseNumber(col(row, "breedte")),
      diepte: parseNumber(col(row, "diepte")),
      hoogte: parseNumber(col(row, "hoogte")),
      prijs: parseNumber(col(row, "prijs")),
      url: col(row, "url"),
      notities: col(row, "notities"),
      voorbeeld: false,
      modelUrl: null,
    });
  }
  return { items, skipped };
}
