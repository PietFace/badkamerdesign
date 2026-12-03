/** Pure, immutable operations on a Design. */
import { clampOpening, footprintSize, placeInRoom } from "./geometry";
import type { Design, Opening, PlacedProduct, Room, Rotation, WallId } from "./types";

export const newId = (): string =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export function createEmptyDesign(now = new Date()): Design {
  const iso = now.toISOString();
  return {
    id: newId(),
    naam: "Nieuw ontwerp",
    klantnaam: "",
    adres: "",
    createdAt: iso,
    updatedAt: iso,
    room: { length: 250, width: 200, height: 260 },
    openings: [
      {
        id: newId(),
        kind: "door",
        wall: "bottom",
        offset: 160,
        width: 80,
        height: 210,
        sillHeight: 0,
        hinge: "end",
        opensInward: true,
      },
    ],
    products: [],
    finishes: {
      floor: { presetId: "betonlook", color: "#a9a9a4", tileSize: "60x60" },
      wall: { presetId: "wit-glans", color: "#f6f5f1", tileSize: "30x60" },
      wallTileHeight: "full",
      sanitair: "wit",
      meubel: "eiken",
      kraan: "chroom",
    },
    pricing: {
      includeTiles: true,
      floorTilePrice: 45,
      wallTilePrice: 40,
      includeLabour: false,
      labour: 0,
    },
  };
}

export function duplicateDesign(d: Design, now = new Date()): Design {
  const iso = now.toISOString();
  return {
    ...structuredClone(d),
    id: newId(),
    naam: `${d.naam} (kopie)`,
    createdAt: iso,
    updatedAt: iso,
  };
}

export function addProduct(d: Design, p: PlacedProduct): Design {
  return { ...d, products: [...d.products, p] };
}

export function updateProduct(d: Design, id: string, patch: Partial<PlacedProduct>): Design {
  return { ...d, products: d.products.map((p) => (p.id === id ? { ...p, ...patch } : p)) };
}

/** Moves a product, snapping to grid and walls. */
export function moveProduct(d: Design, id: string, cx: number, cy: number): Design {
  const p = d.products.find((x) => x.id === id);
  if (!p) return d;
  return updateProduct(d, id, placeInRoom(p, d.room, cx, cy));
}

/**
 * Resizes a product. A side that touches a wall stays against that wall, so a
 * wider vanity grows away from the corner instead of through it.
 */
export function resizeProduct(
  d: Design,
  id: string,
  patch: Partial<Pick<PlacedProduct, "width" | "depth" | "height" | "elevation">>,
): Design {
  const p = d.products.find((x) => x.id === id);
  if (!p) return d;
  const next = { ...p, ...patch };
  const before = footprintSize(p);
  const after = footprintSize(next);
  const anchor = (centre: number, oldSize: number, newSize: number, roomSize: number) => {
    const min = centre - oldSize / 2;
    const max = centre + oldSize / 2;
    if (min <= 0.5) return newSize / 2;
    if (max >= roomSize - 0.5) return roomSize - newSize / 2;
    return centre;
  };
  const cx = anchor(p.x, before.w, after.w, d.room.length);
  const cy = anchor(p.y, before.h, after.h, d.room.width);
  const s = footprintSize(next);
  const x = Math.min(Math.max(cx, s.w / 2), Math.max(s.w / 2, d.room.length - s.w / 2));
  const y = Math.min(Math.max(cy, s.h / 2), Math.max(s.h / 2, d.room.width - s.h / 2));
  return updateProduct(d, id, { ...patch, x, y });
}

export function rotateProduct(d: Design, id: string): Design {
  const p = d.products.find((x) => x.id === id);
  if (!p) return d;
  const rotation = ((p.rotation + 90) % 360) as Rotation;
  const pos = placeInRoom({ ...p, rotation }, d.room, p.x, p.y);
  return updateProduct(d, id, { rotation, ...pos });
}

export function removeProduct(d: Design, id: string): Design {
  return { ...d, products: d.products.filter((p) => p.id !== id) };
}

export function duplicateProduct(d: Design, id: string): { design: Design; newId: string | null } {
  const p = d.products.find((x) => x.id === id);
  if (!p) return { design: d, newId: null };
  const copy: PlacedProduct = { ...p, id: newId() };
  const pos = placeInRoom(copy, d.room, p.x + 20, p.y + 20);
  return { design: addProduct(d, { ...copy, ...pos }), newId: copy.id };
}

export function createOpening(kind: Opening["kind"], wall: WallId, room: Room): Opening {
  const base: Opening =
    kind === "door"
      ? { id: newId(), kind, wall, offset: 20, width: 80, height: 210, sillHeight: 0, hinge: "start", opensInward: true }
      : { id: newId(), kind, wall, offset: 60, width: 80, height: 100, sillHeight: 110, hinge: "start", opensInward: true };
  return clampOpening(base, room);
}

export function addOpening(d: Design, o: Opening): Design {
  return { ...d, openings: [...d.openings, o] };
}

export function updateOpening(d: Design, id: string, patch: Partial<Opening>): Design {
  return {
    ...d,
    openings: d.openings.map((o) => (o.id === id ? clampOpening({ ...o, ...patch }, d.room) : o)),
  };
}

export function removeOpening(d: Design, id: string): Design {
  return { ...d, openings: d.openings.filter((o) => o.id !== id) };
}

/** Changes the room size and pulls openings and products back inside. */
export function setRoom(d: Design, patch: Partial<Room>): Design {
  const room = { ...d.room, ...patch };
  return {
    ...d,
    room,
    openings: d.openings.map((o) => clampOpening(o, room)),
    products: d.products.map((p) => {
      const s = footprintSize(p);
      return {
        ...p,
        x: Math.min(Math.max(p.x, s.w / 2), Math.max(s.w / 2, room.length - s.w / 2)),
        y: Math.min(Math.max(p.y, s.h / 2), Math.max(s.h / 2, room.width - s.h / 2)),
      };
    }),
  };
}
