import type { KraanFinish, MeubelFinish, SanitairFinish, TileSizeId } from "./types";

export type TilePattern = "plain" | "beton" | "hout" | "terrazzo";

export interface TilePreset {
  id: string;
  label: string;
  color: string;
  pattern: TilePattern;
  roughness: number;
}

export const TILE_PRESETS: TilePreset[] = [
  { id: "wit-glans", label: "Wit glans", color: "#f6f5f1", pattern: "plain", roughness: 0.15 },
  { id: "betonlook", label: "Betonlook grijs", color: "#a9a9a4", pattern: "beton", roughness: 0.8 },
  { id: "antraciet", label: "Antraciet", color: "#45484b", pattern: "beton", roughness: 0.7 },
  { id: "warm-beige", label: "Warm beige", color: "#d9c9b2", pattern: "plain", roughness: 0.6 },
  { id: "houtlook", label: "Houtlook", color: "#b48a5e", pattern: "hout", roughness: 0.65 },
  { id: "terrazzo", label: "Terrazzo", color: "#e4ded4", pattern: "terrazzo", roughness: 0.45 },
];

export function tilePreset(id: string): TilePreset {
  return (
    TILE_PRESETS.find((p) => p.id === id) ?? {
      id: "wit-glans",
      label: "Wit glans",
      color: "#f6f5f1",
      pattern: "plain",
      roughness: 0.15,
    }
  );
}

export interface TileSize {
  id: TileSizeId;
  label: string;
  /** Tile size as laid: w along the wall / room length, h vertical / along room width (cm). */
  w: number;
  h: number;
  /** Half-brick offset per row. */
  brick: boolean;
}

export const TILE_SIZES: TileSize[] = [
  { id: "30x60", label: "30 × 60 cm", w: 60, h: 30, brick: false },
  { id: "60x60", label: "60 × 60 cm", w: 60, h: 60, brick: false },
  { id: "60x120", label: "60 × 120 cm", w: 120, h: 60, brick: false },
  { id: "metro", label: "7,5 × 15 cm metro", w: 15, h: 7.5, brick: true },
];

export function tileSize(id: TileSizeId): TileSize {
  return (
    TILE_SIZES.find((s) => s.id === id) ?? {
      id: "30x60",
      label: "30 × 60 cm",
      w: 60,
      h: 30,
      brick: false,
    }
  );
}

export const SANITAIR_FINISHES: { id: SanitairFinish; label: string; color: string }[] = [
  { id: "wit", label: "Wit", color: "#f7f7f4" },
  { id: "mat-zwart", label: "Mat zwart", color: "#1f1f21" },
];

export const MEUBEL_FINISHES: { id: MeubelFinish; label: string; color: string }[] = [
  { id: "wit", label: "Wit", color: "#f1f0ec" },
  { id: "eiken", label: "Eiken", color: "#c39a6b" },
  { id: "antraciet", label: "Antraciet", color: "#3b3e41" },
];

export const KRAAN_FINISHES: { id: KraanFinish; label: string; color: string }[] = [
  { id: "chroom", label: "Chroom", color: "#d5dadd" },
  { id: "nikkel", label: "Geborsteld nickel PVD", color: "#b9b3a8" },
  { id: "koper", label: "Geborsteld mat koper PVD", color: "#b8754a" },
  { id: "carbon-black", label: "carbon black (donkergrijs/zwart)", color: "#3b3b3d" },
  { id: "mat-zwart", label: "Mat zwart", color: "#161616" },
  { id: "goud", label: "Geborsteld mat goud PVD", color: "#c8a45a" },
];
