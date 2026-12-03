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
  /** Look taken from the linked catalogue item (colour, rounding, basin position). */
  look?: ProductLook | null;
}

export interface ProductLook {
  front: string | null;
  sink: string | null;
  ronding: "links" | "rechts" | "beide" | null;
  wasbak: "dubbel" | "links" | "midden" | "rechts" | null;
  /** Series with its own 3D shape. */
  serie?: "kurve" | "arancia" | "regn" | "alvoro-pure" | "clou" | "elara" | null;
  /** Tap holes in the top; 0 = tap on the wall. */
  kraangaten?: number | null;
  /** Metal or lacquer finish (niche, radiator, shower profile). */
  afwerking?: string | null;
  /** Shower glass: helder, rookglas, matglas (half) or raster (black grid). */
  glas?: "helder" | "rookglas" | "matglas" | "raster" | null;
  /** Shower profile all around the glass. */
  rondom?: boolean;
  /** Width of a fixed shower glass panel (cm). */
  paneel?: number | null;
  /** Grid pattern on raster glass. */
  raster?: "lijn" | "vierkant" | null;
  /** Kurve basin model (cloud, big, stor, grunne, leaf). */
  wastafel?: string | null;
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
  /** Catalogue tile; when set, its size and image replace preset, colour and tileSize in 3D. */
  item?: TileItemRef | null;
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
  /** product = drawn in the room; kraan = tap fitting; tegel = floor/wall tile (prijs per m²); toebehoren = loose part. */
  kind?: "product" | "kraan" | "tegel" | "toebehoren";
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
  /** Series or offer line the item belongs to (e.g. "Mondiaz Kurve badmeubel"). */
  groep?: string;
  /** Colour/finish as the shop names it. */
  kleurNaam?: string;
  /** Tiles: price unit; prijs is then € per m². */
  eenheid?: "stuk" | "m2";
  doosPrijs?: number | null;
  doosM2?: number | null;
  glans?: boolean;
  /** Tiles: image of the tile face, relative to the app (public/), e.g. "tegels/x.jpg". */
  textuur?: string | null;
  /** Tiles without a usable photo: colour measured from the shop image. */
  tegelKleur?: string | null;
  /** Shop label "OP = OP": sold while stocks last. */
  opOp?: boolean;
}

/** Snapshot of a catalogue tile chosen for the floor or wall, kept in the design. */
export interface TileItemRef {
  id: string;
  naam: string;
  /** Tile size in cm as laid: w horizontal, h vertical (wall) / along the room width (floor). */
  w: number;
  h: number;
  textuur: string | null;
  glans: boolean;
  url: string;
}
