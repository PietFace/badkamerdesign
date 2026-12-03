/**
 * Central design model for BadkamerSchets.
 * All measurements are in centimetres. Plan coordinates: origin in the top-left
 * inner corner of the room, x runs along the room length, y along the room width.
 */

export type WallId = "top" | "right" | "bottom" | "left";
export type Rotation = 0 | 90 | 180 | 270;

export interface Room {
  /** Size along the x axis (cm). */
  length: number;
  /** Size along the y axis (cm). */
  width: number;
  height: number;
}

export interface Opening {
  id: string;
  kind: "door" | "window";
  wall: WallId;
  /** Distance from the wall's start corner (left corner for top/bottom, top corner for left/right). */
  offset: number;
  width: number;
  height: number;
  /** Height of the sill above the floor (0 for doors). */
  sillHeight: number;
  /** Doors only: which side of the opening carries the hinges. */
  hinge: "start" | "end";
  /** Doors only: whether the door swings into the room. */
  opensInward: boolean;
}

export interface PlacedProduct {
  id: string;
  typeId: string;
  /** Centre of the footprint. */
  x: number;
  y: number;
  /** Clockwise in the plan. At 0 the back of the product faces the top wall. */
  rotation: Rotation;
  width: number;
  depth: number;
  height: number;
  /** Height of the underside above the floor (wall-hung products). */
  elevation: number;
  variant: string | null;
  catalogItemId: string | null;
}

export type TileSizeId = "30x60" | "60x60" | "60x120" | "metro";
export type SanitairFinish = "wit" | "mat-zwart";
export type MeubelFinish = "wit" | "eiken" | "antraciet";
export type KraanFinish = "chroom" | "nikkel" | "goud" | "koper" | "carbon-black" | "mat-zwart";
export type KraanCategorie =
  | "wastafelkraan"
  | "inbouwdeel-wastafelkraan"
  | "fonteinkraan"
  | "fonteinkraan-combiset"
  | "regendoucheset-opbouw"
  | "regendoucheset-inbouw"
  | "douchethermostaat"
  | "badthermostaat"
  | "glijstang-handdoucheset"
  | "losse-douche"
  | "onderdeel";

export interface DesignFitting {
  id: string;
  catalogItemId: string;
  quantity: number;
  attachedToProductId: string | null;
}

export interface TileFinish {
  presetId: string;
  color: string;
  tileSize: TileSizeId;
}

export interface Finishes {
  floor: TileFinish;
  wall: TileFinish;
  wallTileHeight: "full" | "half";
  sanitair: SanitairFinish;
  meubel: MeubelFinish;
  kraan: KraanFinish;
}

export interface Pricing {
  includeTiles: boolean;
  /** € per m², incl. btw. */
  floorTilePrice: number;
  wallTilePrice: number;
  includeLabour: boolean;
  /** Fixed amount in €, incl. btw. */
  labour: number;
}

export interface Design {
  id: string;
  naam: string;
  klantnaam: string;
  adres: string;
  createdAt: string;
  updatedAt: string;
  room: Room;
  openings: Opening[];
  products: PlacedProduct[];
  fittings: DesignFitting[];
  finishes: Finishes;
  pricing: Pricing;
}

export interface CatalogItem {
  kind?: "product" | "kraan";
  categorie?: KraanCategorie;
  serie?: "Forma" | "Stilo" | null;
  kleur?: KraanFinish;
  bron?: string;
  bronDatum?: string;
  importSet?: string;
  id: string;
  naam: string;
  typeId: string;
  merk: string;
  breedte: number;
  diepte: number;
  hoogte: number;
  /** € incl. btw. */
  prijs: number;
  url: string;
  notities: string;
  /** Seeded example item, not a real product. */
  voorbeeld: boolean;
  /** Future: GLB model from the manufacturer that replaces the parametric shape. */
  modelUrl: string | null;
}
