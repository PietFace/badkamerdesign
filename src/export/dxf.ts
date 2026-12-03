import {
  doorSwing,
  footprintCorners,
  WALL_IDS,
  WALL_THICKNESS,
  wallFrame,
  wallPoint,
  type Point,
} from "@/domain/geometry";
import type { Design } from "@/domain/types";
import type { Exporter } from "./types";
import { fileBase } from "./types";

/**
 * Minimal ASCII DXF (R12 / AC1009), the most widely importable flavour.
 * Units: millimetres. Origin: bottom-left inner corner of the room, y up.
 * Layers: WANDEN, DEUREN, RAMEN, TEKST and one PRODUCT_<TYPE> per product type.
 */

const layerName = (typeId: string) => `PRODUCT_${typeId.toUpperCase().replace(/[^A-Z0-9]/g, "_")}`;
const fmt = (n: number) => (Math.round(n * 1000) / 1000).toString();

export function designToDxf(design: Design, typeLabel: (typeId: string) => string): string {
  const { room } = design;
  // Plan coordinates (cm, y down) to DXF coordinates (mm, y up).
  const mm = (p: Point): Point => ({ x: p.x * 10, y: (room.width - p.y) * 10 });

  const productLayers = [...new Set(design.products.map((p) => layerName(p.typeId)))];
  const layers: [string, number][] = [
    ["WANDEN", 7],
    ["DEUREN", 1],
    ["RAMEN", 5],
    ["TEKST", 8],
    ...productLayers.map((name, i): [string, number] => [name, 2 + (i % 5)]),
  ];

  const out: string[] = [];
  const add = (...pairs: (string | number)[]) => {
    for (const v of pairs) out.push(String(v));
  };

  const line = (layer: string, a: Point, b: Point) => {
    const p = mm(a);
    const q = mm(b);
    add(0, "LINE", 8, layer, 10, fmt(p.x), 20, fmt(p.y), 30, 0, 11, fmt(q.x), 21, fmt(q.y), 31, 0);
  };
  const polyline = (layer: string, points: Point[], closed: boolean) => {
    add(0, "POLYLINE", 8, layer, 66, 1, 10, 0, 20, 0, 30, 0, 70, closed ? 1 : 0);
    for (const pt of points) {
      const p = mm(pt);
      add(0, "VERTEX", 8, layer, 10, fmt(p.x), 20, fmt(p.y), 30, 0);
    }
    add(0, "SEQEND", 8, layer);
  };
  const text = (layer: string, at: Point, height: number, value: string) => {
    const p = mm(at);
    add(0, "TEXT", 8, layer, 10, fmt(p.x), 20, fmt(p.y), 30, 0, 40, height, 1, value.replace(/[^\x20-\x7E]/g, "-"));
  };

  add(999, "BadkamerSchets - eenheden: mm - oorsprong: linksonder binnenhoek ruimte");
  add(0, "SECTION", 2, "HEADER");
  add(9, "$ACADVER", 1, "AC1009");
  add(9, "$INSUNITS", 70, 4);
  add(9, "$EXTMIN", 10, -WALL_THICKNESS * 10, 20, -WALL_THICKNESS * 10, 30, 0);
  add(9, "$EXTMAX", 10, (room.length + WALL_THICKNESS) * 10, 20, (room.width + WALL_THICKNESS) * 10, 30, 0);
  add(0, "ENDSEC");

  add(0, "SECTION", 2, "TABLES");
  add(0, "TABLE", 2, "LTYPE", 70, 1);
  add(0, "LTYPE", 2, "CONTINUOUS", 70, 64, 3, "Solid line", 72, 65, 73, 0, 40, 0);
  add(0, "ENDTAB");
  add(0, "TABLE", 2, "LAYER", 70, layers.length);
  for (const [name, color] of layers) add(0, "LAYER", 2, name, 70, 0, 62, color, 6, "CONTINUOUS");
  add(0, "ENDTAB");
  add(0, "ENDSEC");

  add(0, "SECTION", 2, "ENTITIES");

  // Outer wall contour.
  const T = WALL_THICKNESS;
  polyline(
    "WANDEN",
    [
      { x: -T, y: -T },
      { x: room.length + T, y: -T },
      { x: room.length + T, y: room.width + T },
      { x: -T, y: room.width + T },
    ],
    true,
  );

  // Inner wall faces, interrupted at doors and windows.
  for (const wall of WALL_IDS) {
    const f = wallFrame(room, wall);
    const openings = design.openings
      .filter((o) => o.wall === wall)
      .sort((a, b) => a.offset - b.offset);
    let t = 0;
    for (const o of openings) {
      if (o.offset > t) line("WANDEN", wallPoint(f, t), wallPoint(f, o.offset));
      // Jambs through the wall thickness.
      line("WANDEN", wallPoint(f, o.offset), wallPoint(f, o.offset, -T));
      line("WANDEN", wallPoint(f, o.offset + o.width), wallPoint(f, o.offset + o.width, -T));
      t = Math.max(t, o.offset + o.width);

      if (o.kind === "window") {
        polyline(
          "RAMEN",
          [
            wallPoint(f, o.offset, -T * 0.35),
            wallPoint(f, o.offset + o.width, -T * 0.35),
            wallPoint(f, o.offset + o.width, -T * 0.65),
            wallPoint(f, o.offset, -T * 0.65),
          ],
          true,
        );
      } else {
        const swing = doorSwing(o, room);
        if (swing) {
          line("DEUREN", swing.hinge, swing.open);
          const c = mm(swing.hinge);
          const a1 = angle(c, mm(swing.open));
          const a2 = angle(c, mm(swing.closed));
          // DXF arcs run counter-clockwise; pick the order that spans 90°.
          const [start, end] = (a2 - a1 + 360) % 360 <= 180 ? [a1, a2] : [a2, a1];
          add(0, "ARC", 8, "DEUREN", 10, fmt(c.x), 20, fmt(c.y), 30, 0, 40, fmt(o.width * 10), 50, fmt(start), 51, fmt(end));
        }
      }
    }
    if (t < f.length) line("WANDEN", wallPoint(f, t), wallPoint(f, f.length));
  }

  // Product outlines as closed polylines, one layer per product type.
  for (const p of design.products) {
    const layer = layerName(p.typeId);
    polyline(layer, footprintCorners(p), true);
    text("TEKST", { x: p.x - 15, y: p.y + 2 }, 30, typeLabel(p.typeId));
  }

  add(0, "ENDSEC");
  add(0, "EOF");
  return out.join("\r\n") + "\r\n";
}

function angle(centre: Point, p: Point): number {
  return ((Math.atan2(p.y - centre.y, p.x - centre.x) * 180) / Math.PI + 360) % 360;
}

export const dxfExporter: Exporter = {
  id: "dxf",
  label: "Exporteer DXF",
  extension: "dxf",
  async run(design, { typeLabel }) {
    return {
      filename: `${fileBase(design)}.dxf`,
      blob: new Blob([designToDxf(design, typeLabel)], { type: "application/dxf" }),
    };
  },
};
