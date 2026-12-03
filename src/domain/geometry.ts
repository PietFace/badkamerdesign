/**
 * Pure geometry helpers: no React, no three.js. Everything in centimetres
 * unless a function name says otherwise.
 */
import type { Opening, PlacedProduct, Room, WallId } from "./types";

export const GRID = 5;
export const WALL_SNAP = 8;
export const WALL_THICKNESS = 10;
export const HALF_TILE_HEIGHT = 120;

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function snap(value: number, grid: number = GRID): number {
  return Math.round(value / grid) * grid;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

type Sized = Pick<PlacedProduct, "width" | "depth" | "rotation">;
type Positioned = Sized & Pick<PlacedProduct, "x" | "y">;

/** Axis-aligned size of the footprint after rotation. */
export function footprintSize(p: Sized): { w: number; h: number } {
  return p.rotation % 180 === 0 ? { w: p.width, h: p.depth } : { w: p.depth, h: p.width };
}

export function footprint(p: Positioned): Rect {
  const s = footprintSize(p);
  return { x: p.x - s.w / 2, y: p.y - s.h / 2, w: s.w, h: s.h };
}

/** Corners of the rotated footprint, clockwise starting at the back-left corner. */
export function footprintCorners(p: Positioned): Point[] {
  const rad = (p.rotation * Math.PI) / 180;
  const cos = Math.round(Math.cos(rad));
  const sin = Math.round(Math.sin(rad));
  const hw = p.width / 2;
  const hd = p.depth / 2;
  const local: Point[] = [
    { x: -hw, y: -hd },
    { x: hw, y: -hd },
    { x: hw, y: hd },
    { x: -hw, y: hd },
  ];
  return local.map((c) => ({ x: p.x + c.x * cos - c.y * sin, y: p.y + c.x * sin + c.y * cos }));
}

/** True when the rectangles share area; touching edges do not count. */
export function rectsOverlap(a: Rect, b: Rect, eps = 0.5): boolean {
  return (
    a.x + a.w > b.x + eps && b.x + b.w > a.x + eps && a.y + a.h > b.y + eps && b.y + b.h > a.y + eps
  );
}

export function rectInsideRoom(r: Rect, room: Room, eps = 0.5): boolean {
  return (
    r.x >= -eps && r.y >= -eps && r.x + r.w <= room.length + eps && r.y + r.h <= room.width + eps
  );
}

/**
 * Snap a product centre: footprint edge to the grid, then to a wall when it is
 * within WALL_SNAP, then clamped inside the room.
 */
export function placeInRoom(p: Sized, room: Room, cx: number, cy: number): Point {
  const s = footprintSize(p);
  const axis = (centre: number, size: number, roomSize: number) => {
    let min = snap(centre - size / 2);
    if (min < WALL_SNAP) min = 0;
    if (roomSize - (min + size) < WALL_SNAP) min = roomSize - size;
    return clamp(min, 0, roomSize - size) + size / 2;
  };
  return { x: axis(cx, s.w, room.length), y: axis(cy, s.h, room.width) };
}

export interface WallDistances {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export function wallDistances(p: Positioned, room: Room): WallDistances {
  const r = footprint(p);
  return {
    left: r.x,
    top: r.y,
    right: room.length - (r.x + r.w),
    bottom: room.width - (r.y + r.h),
  };
}

/* ------------------------------------------------------------------ walls */

export interface WallFrame {
  wall: WallId;
  /** Start corner of the wall in plan coordinates. */
  origin: Point;
  /** Unit vector along the wall. */
  dir: Point;
  /** Unit vector pointing into the room. */
  inward: Point;
  length: number;
}

export const WALL_IDS: WallId[] = ["top", "right", "bottom", "left"];

export const WALL_LABELS: Record<WallId, string> = {
  top: "Achterwand (boven)",
  right: "Rechterwand",
  bottom: "Voorwand (onder)",
  left: "Linkerwand",
};

export function wallFrame(room: Room, wall: WallId): WallFrame {
  switch (wall) {
    case "top":
      return {
        wall,
        origin: { x: 0, y: 0 },
        dir: { x: 1, y: 0 },
        inward: { x: 0, y: 1 },
        length: room.length,
      };
    case "bottom":
      return {
        wall,
        origin: { x: 0, y: room.width },
        dir: { x: 1, y: 0 },
        inward: { x: 0, y: -1 },
        length: room.length,
      };
    case "left":
      return {
        wall,
        origin: { x: 0, y: 0 },
        dir: { x: 0, y: 1 },
        inward: { x: 1, y: 0 },
        length: room.width,
      };
    case "right":
      return {
        wall,
        origin: { x: room.length, y: 0 },
        dir: { x: 0, y: 1 },
        inward: { x: -1, y: 0 },
        length: room.width,
      };
  }
}

/** Point at distance t along the wall and n into the room (negative n = into the wall). */
export function wallPoint(f: WallFrame, t: number, n = 0): Point {
  return {
    x: f.origin.x + f.dir.x * t + f.inward.x * n,
    y: f.origin.y + f.dir.y * t + f.inward.y * n,
  };
}

/** Keeps an opening inside its wall and under the ceiling. */
export function clampOpening(o: Opening, room: Room): Opening {
  const len = wallFrame(room, o.wall).length;
  const width = clamp(o.width, 30, len);
  const sillHeight = o.kind === "door" ? 0 : clamp(o.sillHeight, 0, room.height - 20);
  return {
    ...o,
    width,
    offset: clamp(o.offset, 0, len - width),
    sillHeight,
    height: clamp(o.height, 20, room.height - sillHeight),
  };
}

export interface DoorSwing {
  hinge: Point;
  /** Tip of the leaf when the door is closed (the opposite jamb). */
  closed: Point;
  /** Tip of the leaf when the door stands open at 90°. */
  open: Point;
  /** Floor area the leaf sweeps over. */
  rect: Rect;
}

export function doorSwing(o: Opening, room: Room): DoorSwing | null {
  if (o.kind !== "door") return null;
  const f = wallFrame(room, o.wall);
  const tHinge = o.hinge === "start" ? o.offset : o.offset + o.width;
  const tClosed = o.hinge === "start" ? o.offset + o.width : o.offset;
  const n = o.opensInward ? o.width : -o.width;
  const hinge = wallPoint(f, tHinge);
  const closed = wallPoint(f, tClosed);
  const open = wallPoint(f, tHinge, n);
  const far = wallPoint(f, tClosed, n);
  const x = Math.min(hinge.x, far.x);
  const y = Math.min(hinge.y, far.y);
  return {
    hinge,
    closed,
    open,
    rect: { x, y, w: Math.abs(far.x - hinge.x), h: Math.abs(far.y - hinge.y) },
  };
}

/* -------------------------------------------------------------- conflicts */

export type ConflictKind = "overlap" | "door" | "outside";

export const CONFLICT_LABELS: Record<ConflictKind, string> = {
  overlap: "Overlapt met een ander product",
  door: "Staat in de draaicirkel van de deur",
  outside: "Steekt buiten de ruimte",
};

/**
 * Finds products that overlap each other, block an inward door swing or stick
 * out of the room. `collides` tells whether a product type takes up floor space
 * (mirrors and niches do not).
 */
export function findConflicts(
  room: Room,
  openings: Opening[],
  products: PlacedProduct[],
  collides: (typeId: string) => boolean,
): Record<string, ConflictKind[]> {
  const result: Record<string, ConflictKind[]> = {};
  const add = (id: string, kind: ConflictKind) => {
    const list = result[id] ?? [];
    if (!list.includes(kind)) list.push(kind);
    result[id] = list;
  };
  const solid = products.filter((p) => collides(p.typeId));
  const rects = solid.map((p) => footprint(p));
  const swings = openings
    .filter((o) => o.kind === "door" && o.opensInward)
    .map((o) => doorSwing(o, room)?.rect)
    .filter((r): r is Rect => r !== undefined);

  solid.forEach((p, i) => {
    const r = rects[i]!;
    for (let j = i + 1; j < solid.length; j++) {
      if (rectsOverlap(r, rects[j]!)) {
        add(p.id, "overlap");
        add(solid[j]!.id, "overlap");
      }
    }
    if (swings.some((s) => rectsOverlap(r, s))) add(p.id, "door");
  });
  for (const p of products) {
    if (!rectInsideRoom(footprint(p), room)) add(p.id, "outside");
  }
  return result;
}

/* ------------------------------------------------------------------ areas */

/** Floor area in m². */
export function floorAreaM2(room: Room): number {
  return (room.length * room.width) / 10000;
}

export function tileHeightFor(room: Room, mode: "full" | "half"): number {
  return mode === "half" ? Math.min(HALF_TILE_HEIGHT, room.height) : room.height;
}

/** Tiled wall area in m², minus the part of doors and windows inside the tiled band. */
export function wallTileAreaM2(room: Room, openings: Opening[], mode: "full" | "half"): number {
  const tileH = tileHeightFor(room, mode);
  let area = 2 * (room.length + room.width) * tileH;
  for (const o of openings) {
    const top = Math.min(o.sillHeight + o.height, tileH);
    const bottom = Math.min(o.sillHeight, tileH);
    area -= o.width * Math.max(0, top - bottom);
  }
  return Math.max(0, area) / 10000;
}

export interface WallCell {
  t0: number;
  t1: number;
  y0: number;
  y1: number;
  tiled: boolean;
}

/**
 * Splits a wall face into rectangles around its openings, so it can be drawn
 * without holes. Cells below `tileHeight` are tiled, the rest is painted.
 */
export function wallCells(
  length: number,
  height: number,
  openings: Pick<Opening, "offset" | "width" | "sillHeight" | "height">[],
  tileHeight: number,
): WallCell[] {
  const uniq = (values: number[], max: number) =>
    [...new Set(values.map((v) => clamp(v, 0, max)))].sort((a, b) => a - b);
  const ts = uniq([0, length, ...openings.flatMap((o) => [o.offset, o.offset + o.width])], length);
  const ys = uniq(
    [0, height, tileHeight, ...openings.flatMap((o) => [o.sillHeight, o.sillHeight + o.height])],
    height,
  );
  const cells: WallCell[] = [];
  for (let i = 0; i < ts.length - 1; i++) {
    for (let j = 0; j < ys.length - 1; j++) {
      const t0 = ts[i]!;
      const t1 = ts[i + 1]!;
      const y0 = ys[j]!;
      const y1 = ys[j + 1]!;
      const tm = (t0 + t1) / 2;
      const ym = (y0 + y1) / 2;
      const open = openings.some(
        (o) =>
          tm > o.offset &&
          tm < o.offset + o.width &&
          ym > o.sillHeight &&
          ym < o.sillHeight + o.height,
      );
      if (!open) cells.push({ t0, t1, y0, y1, tiled: ym < tileHeight });
    }
  }
  return cells;
}
