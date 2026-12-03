import { describe, expect, it } from "vitest";
import {
  doorSwing,
  findConflicts,
  floorAreaM2,
  footprint,
  placeInRoom,
  wallCells,
  wallDistances,
  wallTileAreaM2,
} from "@/domain/geometry";
import { createSampleDesign } from "@/domain/sample";
import type { Opening, PlacedProduct, Room } from "@/domain/types";

const room: Room = { length: 250, width: 200, height: 260 };
const product = (patch: Partial<PlacedProduct>): PlacedProduct => ({
  id: "p",
  typeId: "ligbad",
  x: 100,
  y: 100,
  rotation: 0,
  width: 80,
  depth: 40,
  height: 50,
  elevation: 0,
  variant: null,
  catalogItemId: null,
  ...patch,
});
const door: Opening = { id: "d", kind: "door", wall: "bottom", offset: 160, width: 80, height: 210, sillHeight: 0, hinge: "end", opensInward: true };
const solid = () => true;

describe("geometry", () => {
  it("swaps width and depth of the footprint when rotated 90°", () => {
    expect(footprint(product({ rotation: 90 }))).toEqual({ x: 80, y: 60, w: 40, h: 80 });
  });

  it("snaps a dragged product to the 5 cm grid", () => {
    expect(placeInRoom(product({}), room, 123, 98)).toEqual({ x: 125, y: 100 });
  });

  it("snaps to a wall within 8 cm and never leaves the room", () => {
    expect(placeInRoom(product({}), room, 46, 26)).toEqual({ x: 40, y: 20 });
    expect(placeInRoom(product({}), room, 900, -50)).toEqual({ x: 210, y: 20 });
  });

  it("measures the distance to each wall", () => {
    expect(wallDistances(product({ x: 60, y: 30 }), room)).toEqual({ left: 20, top: 10, right: 150, bottom: 150 });
  });

  it("flags overlapping products but not products that only touch", () => {
    const a = product({ id: "a", x: 40, y: 20 });
    const touching = product({ id: "b", x: 120, y: 20 });
    const overlapping = product({ id: "c", x: 100, y: 30 });
    expect(findConflicts(room, [], [a, touching], solid)).toEqual({});
    expect(findConflicts(room, [], [a, overlapping], solid)).toEqual({ a: ["overlap"], c: ["overlap"] });
  });

  it("ignores wall-hung products without floor space for overlap", () => {
    const a = product({ id: "a" });
    const mirror = product({ id: "m", typeId: "spiegel" });
    expect(findConflicts(room, [], [a, mirror], (t) => t !== "spiegel")).toEqual({});
  });

  it("flags a product inside the swing of an inward opening door only", () => {
    const inSwing = product({ id: "a", x: 200, y: 170 });
    expect(doorSwing(door, room)?.rect).toEqual({ x: 160, y: 120, w: 80, h: 80 });
    expect(findConflicts(room, [door], [inSwing], solid)).toEqual({ a: ["door"] });
    expect(findConflicts(room, [{ ...door, opensInward: false }], [inSwing], solid)).toEqual({});
  });

  it("has no warnings in the example design", () => {
    const d = createSampleDesign();
    expect(findConflicts(d.room, d.openings, d.products, (t) => t !== "spiegel" && t !== "nis")).toEqual({});
  });

  it("computes floor and wall tile areas, minus openings", () => {
    expect(floorAreaM2(room)).toBe(5);
    // 9 m perimeter × 2.6 m = 23.4 m², minus the 0.8 × 2.1 m door.
    expect(wallTileAreaM2(room, [door], "full")).toBeCloseTo(21.72);
    // 9 m × 1.2 m = 10.8 m², minus 0.8 × 1.2 m of door.
    expect(wallTileAreaM2(room, [door], "half")).toBeCloseTo(9.84);
  });

  it("leaves a hole in the wall where the door is and splits at the tile height", () => {
    const cells = wallCells(250, 260, [door], 120);
    const area = cells.reduce((sum, c) => sum + (c.t1 - c.t0) * (c.y1 - c.y0), 0);
    expect(area).toBe(250 * 260 - 80 * 210);
    const tiled = cells.filter((c) => c.tiled).reduce((sum, c) => sum + (c.t1 - c.t0) * (c.y1 - c.y0), 0);
    expect(tiled).toBe(250 * 120 - 80 * 120);
  });
});
