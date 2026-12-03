import {
  forwardRef,
  useImperativeHandle,
  useRef,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  doorSwing,
  footprint,
  snap,
  WALL_THICKNESS,
  wallDistances,
  wallFrame,
  wallPoint,
  type ConflictKind,
  type Point,
} from "@/domain/geometry";
import type { Design, Opening, PlacedProduct } from "@/domain/types";
import { productType, typeLabel } from "@/products/registry";
import type { Selection } from "@/store/editor-store";

const MARGIN = 46;
const T = WALL_THICKNESS;

export interface Plan2DHandle {
  /** Converts a screen position to plan coordinates (cm); null when outside the drawing. */
  clientToPlan(clientX: number, clientY: number): Point | null;
}

interface Plan2DProps {
  design: Design;
  readOnly?: boolean;
  selection?: Selection;
  conflicts?: Record<string, ConflictKind[]>;
  onSelect?(selection: Selection): void;
  /** Called once when a drag actually starts moving. */
  onDragStart?(): void;
  onMoveProduct?(id: string, x: number, y: number): void;
  onMoveOpening?(id: string, offset: number): void;
  className?: string;
}

type Drag =
  | { kind: "product"; id: string; dx: number; dy: number; moved: boolean; sx: number; sy: number }
  | { kind: "opening"; id: string; dt: number; moved: boolean; sx: number; sy: number };

function DimLine({ a, b, label, fs }: { a: Point; b: Point; label: string; fs: number }) {
  const vertical = Math.abs(a.x - b.x) < 0.01;
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const tick = fs * 0.45;
  return (
    <g className="plan-dim">
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
      {[a, b].map((p, i) =>
        vertical ? (
          <line key={i} x1={p.x - tick} y1={p.y} x2={p.x + tick} y2={p.y} />
        ) : (
          <line key={i} x1={p.x} y1={p.y - tick} x2={p.x} y2={p.y + tick} />
        ),
      )}
      <text
        x={mx}
        y={my}
        fontSize={fs}
        textAnchor="middle"
        dominantBaseline="central"
        transform={vertical ? `rotate(-90 ${mx} ${my})` : undefined}
      >
        {label}
      </text>
    </g>
  );
}

const cm = (n: number) => `${Math.round(n * 10) / 10}`.replace(".", ",");

function OpeningShape({ design, o, selected }: { design: Design; o: Opening; selected: boolean }) {
  const f = wallFrame(design.room, o.wall);
  const a = wallPoint(f, o.offset, -T);
  const b = wallPoint(f, o.offset + o.width, 0);
  const rect = {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x),
    h: Math.abs(a.y - b.y),
  };
  const swing = doorSwing(o, design.room);
  let arc = "";
  if (swing) {
    const v1 = { x: swing.open.x - swing.hinge.x, y: swing.open.y - swing.hinge.y };
    const v2 = { x: swing.closed.x - swing.hinge.x, y: swing.closed.y - swing.hinge.y };
    const sweep = v1.x * v2.y - v1.y * v2.x > 0 ? 1 : 0;
    arc = `M ${swing.hinge.x} ${swing.hinge.y} L ${swing.open.x} ${swing.open.y} A ${o.width} ${o.width} 0 0 ${sweep} ${swing.closed.x} ${swing.closed.y}`;
  }
  const m1 = wallPoint(f, o.offset, -T / 2);
  const m2 = wallPoint(f, o.offset + o.width, -T / 2);
  return (
    <g className={selected ? "plan-opening plan-selected" : "plan-opening"}>
      <rect className="plan-opening-gap" x={rect.x} y={rect.y} width={rect.w} height={rect.h} />
      {o.kind === "window" ? (
        <line className="plan-glassline" x1={m1.x} y1={m1.y} x2={m2.x} y2={m2.y} />
      ) : (
        <path className="plan-swing" d={arc} />
      )}
    </g>
  );
}

export const Plan2D = forwardRef<Plan2DHandle, Plan2DProps>(function Plan2D(
  {
    design,
    readOnly = false,
    selection = null,
    conflicts = {},
    onSelect,
    onDragStart,
    onMoveProduct,
    onMoveOpening,
    className,
  },
  ref,
) {
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<Drag | null>(null);
  const { room } = design;
  const vbW = room.length + 2 * MARGIN;
  const vbH = room.width + 2 * MARGIN;
  const fs = Math.max(vbW, vbH) / 46;

  const toPlan = (clientX: number, clientY: number): Point | null => {
    const el = svg.current;
    const ctm = el?.getScreenCTM();
    if (!el || !ctm) return null;
    const p = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  };

  useImperativeHandle(ref, () => ({
    clientToPlan(clientX, clientY) {
      const r = svg.current?.getBoundingClientRect();
      if (!r || clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom)
        return null;
      return toPlan(clientX, clientY);
    },
  }));

  const startProduct = (e: ReactPointerEvent, p: PlacedProduct) => {
    if (readOnly) return;
    e.stopPropagation();
    onSelect?.({ kind: "product", id: p.id });
    const pt = toPlan(e.clientX, e.clientY);
    if (!pt) return;
    svg.current?.setPointerCapture(e.pointerId);
    drag.current = {
      kind: "product",
      id: p.id,
      dx: pt.x - p.x,
      dy: pt.y - p.y,
      moved: false,
      sx: e.clientX,
      sy: e.clientY,
    };
  };

  const startOpening = (e: ReactPointerEvent, o: Opening) => {
    if (readOnly) return;
    e.stopPropagation();
    onSelect?.({ kind: "opening", id: o.id });
    const pt = toPlan(e.clientX, e.clientY);
    if (!pt) return;
    const f = wallFrame(room, o.wall);
    const t = (pt.x - f.origin.x) * f.dir.x + (pt.y - f.origin.y) * f.dir.y;
    svg.current?.setPointerCapture(e.pointerId);
    drag.current = {
      kind: "opening",
      id: o.id,
      dt: t - o.offset,
      moved: false,
      sx: e.clientX,
      sy: e.clientY,
    };
  };

  const onPointerMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved) {
      if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 4) return;
      d.moved = true;
      onDragStart?.();
    }
    const pt = toPlan(e.clientX, e.clientY);
    if (!pt) return;
    if (d.kind === "product") onMoveProduct?.(d.id, pt.x - d.dx, pt.y - d.dy);
    else {
      const o = design.openings.find((x) => x.id === d.id);
      if (!o) return;
      const f = wallFrame(room, o.wall);
      const t = (pt.x - f.origin.x) * f.dir.x + (pt.y - f.origin.y) * f.dir.y;
      onMoveOpening?.(d.id, snap(t - d.dt));
    }
  };

  const endDrag = (e: ReactPointerEvent) => {
    if (drag.current && svg.current?.hasPointerCapture(e.pointerId)) {
      svg.current.releasePointerCapture(e.pointerId);
    }
    drag.current = null;
  };

  const selectedProduct =
    selection?.kind === "product" ? design.products.find((p) => p.id === selection.id) : undefined;
  // Wall-hung items without a floor footprint are drawn on top.
  const ordered = [...design.products].sort(
    (a, b) =>
      Number(productType(a.typeId)?.collides === false) -
      Number(productType(b.typeId)?.collides === false),
  );

  return (
    <svg
      ref={svg}
      className={className}
      viewBox={`${-MARGIN} ${-MARGIN} ${vbW} ${vbH}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Plattegrond"
      style={{ touchAction: "none", userSelect: "none" }}
      onPointerDown={() => !readOnly && onSelect?.(null)}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <defs>
        <pattern id="plan-grid-small" width={10} height={10} patternUnits="userSpaceOnUse">
          <path className="plan-grid" d="M 10 0 H 0 V 10" />
        </pattern>
        <pattern id="plan-grid-large" width={50} height={50} patternUnits="userSpaceOnUse">
          <rect width={50} height={50} fill="url(#plan-grid-small)" />
          <path className="plan-grid plan-grid-strong" d="M 50 0 H 0 V 50" />
        </pattern>
      </defs>

      <path
        className="plan-wall"
        fillRule="evenodd"
        d={`M ${-T} ${-T} H ${room.length + T} V ${room.width + T} H ${-T} Z M 0 0 V ${room.width} H ${room.length} V 0 Z`}
      />
      <rect className="plan-floor" x={0} y={0} width={room.length} height={room.width} />
      {!readOnly && (
        <rect x={0} y={0} width={room.length} height={room.width} fill="url(#plan-grid-large)" />
      )}

      {design.openings.map((o) => (
        <g
          key={o.id}
          onPointerDown={(e) => startOpening(e, o)}
          style={readOnly ? undefined : { cursor: "grab" }}
        >
          <OpeningShape
            design={design}
            o={o}
            selected={selection?.kind === "opening" && selection.id === o.id}
          />
        </g>
      ))}

      {ordered.map((p) => {
        const def = productType(p.typeId);
        if (!def) return null;
        const r = footprint(p);
        const isSelected = selectedProduct?.id === p.id;
        const warn = (conflicts[p.id]?.length ?? 0) > 0;
        return (
          <g
            key={p.id}
            data-testid={`plan-product-${p.typeId}`}
            onPointerDown={(e) => startProduct(e, p)}
            style={readOnly ? undefined : { cursor: "grab" }}
          >
            <g transform={`translate(${p.x} ${p.y}) rotate(${p.rotation})`}>
              <def.Render2D w={p.width} d={p.depth} product={p} />
              {(design.fittings ?? []).some((f) => f.attachedToProductId === p.id) && (
                <circle className="plan-fitting" cx={0} cy={-p.depth / 2 + 5} r={3}>
                  <title>Kraan uit catalogus</title>
                </circle>
              )}
            </g>
            <rect
              className={`plan-hit${isSelected ? " plan-hit-selected" : ""}${warn ? " plan-hit-warn" : ""}`}
              x={r.x - 1}
              y={r.y - 1}
              width={r.w + 2}
              height={Math.max(r.h, 6) + 2}
            >
              {warn && <title>Let op: overlap of geblokkeerde deur</title>}
            </rect>
            {readOnly && def.collides && (
              <text
                className="plan-label"
                x={p.x}
                y={p.y}
                fontSize={fs * 0.82}
                textAnchor="middle"
                dominantBaseline="central"
              >
                {typeLabel(p.typeId)}
              </text>
            )}
          </g>
        );
      })}

      {/* Room size */}
      <DimLine
        a={{ x: 0, y: -T - 16 }}
        b={{ x: room.length, y: -T - 16 }}
        label={`${cm(room.length)} cm`}
        fs={fs}
      />
      <DimLine
        a={{ x: -T - 16, y: 0 }}
        b={{ x: -T - 16, y: room.width }}
        label={`${cm(room.width)} cm`}
        fs={fs}
      />

      {selectedProduct && !readOnly && <ProductDims design={design} p={selectedProduct} fs={fs} />}
    </svg>
  );
});

function ProductDims({ design, p, fs }: { design: Design; p: PlacedProduct; fs: number }) {
  const r = footprint(p);
  const d = wallDistances(p, design.room);
  const { room } = design;
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const lines: { a: Point; b: Point; label: string }[] = [];
  // Product size: along the side with the most free space.
  const below = d.bottom >= d.top;
  const sizeY = below ? r.y + r.h + fs * 1.3 : r.y - fs * 1.3;
  lines.push({ a: { x: r.x, y: sizeY }, b: { x: r.x + r.w, y: sizeY }, label: cm(r.w) });
  const rightSide = d.right >= d.left;
  const sizeX = rightSide ? r.x + r.w + fs * 1.3 : r.x - fs * 1.3;
  lines.push({ a: { x: sizeX, y: r.y }, b: { x: sizeX, y: r.y + r.h }, label: cm(r.h) });
  // Distance to the nearest wall in each direction.
  // A side that touches the wall is skipped in favour of the other side.
  const pick = (a: number, b: number) =>
    a > 0.5 && (a <= b || b <= 0.5) ? "a" : b > 0.5 ? "b" : null;
  const h = pick(d.left, d.right);
  if (h === "a") lines.push({ a: { x: 0, y: cy }, b: { x: r.x, y: cy }, label: cm(d.left) });
  if (h === "b")
    lines.push({ a: { x: r.x + r.w, y: cy }, b: { x: room.length, y: cy }, label: cm(d.right) });
  const v = pick(d.top, d.bottom);
  if (v === "a") lines.push({ a: { x: cx, y: 0 }, b: { x: cx, y: r.y }, label: cm(d.top) });
  if (v === "b")
    lines.push({ a: { x: cx, y: r.y + r.h }, b: { x: cx, y: room.width }, label: cm(d.bottom) });
  return (
    <g className="plan-dim-selected" pointerEvents="none">
      {lines.map((l, i) => (
        <DimLine key={i} {...l} fs={fs} />
      ))}
    </g>
  );
}
