import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { PlacedProduct } from "@/domain/types";
import { Box, RBox, Tap } from "../shared3d";
import type { ProductTypeDef, Render3DProps } from "../types";

const basins = (w: number, product: PlacedProduct) => {
  const pos = product.look?.wasbak ?? (product.variant === "dubbel" ? "dubbel" : "midden");
  if (pos === "dubbel")
    return [
      { cx: -w / 4, bw: w / 2 - 12 },
      { cx: w / 4, bw: w / 2 - 12 },
    ];
  const bw = Math.min(w - 16, 60);
  const side = w / 2 - bw / 2 - 10;
  return [{ cx: pos === "links" ? -side : pos === "rechts" ? side : 0, bw }];
};

const rounding = (product: PlacedProduct) => {
  const r = product.look?.ronding;
  return { left: r === "links" || r === "beide", right: r === "rechts" || r === "beide" };
};

/** Plan outline with fully rounded ends where the furniture has them. */
function outline(w: number, d: number, left: boolean, right: boolean) {
  const r = Math.min(d / 2, w / 4);
  const x0 = -w / 2;
  const x1 = w / 2;
  const t = -d / 2;
  const b = d / 2;
  return [
    `M ${left ? x0 + r : x0} ${t}`,
    right ? `L ${x1 - r} ${t} A ${r} ${d / 2} 0 0 1 ${x1 - r} ${b}` : `L ${x1} ${t} L ${x1} ${b}`,
    left ? `L ${x0 + r} ${b} A ${r} ${d / 2} 0 0 1 ${x0 + r} ${t}` : `L ${x0} ${b} L ${x0} ${t}`,
    "Z",
  ].join(" ");
}

function useColour(colour: string | null | undefined, fallback: THREE.Material, roughness = 0.55) {
  const mat = useMemo(
    () => (colour ? new THREE.MeshStandardMaterial({ color: colour, roughness }) : null),
    [colour, roughness],
  );
  useEffect(() => () => mat?.dispose(), [mat]);
  return mat ?? fallback;
}

/** Vertical flutes (Kurve front), tinted with the front colour; repeats every 2.4 cm. */
function useFlutedMaterial(colour: string, w: number) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 8;
    const g = c.getContext("2d")!;
    g.fillStyle = colour;
    g.fillRect(0, 0, 64, 8);
    const grad = g.createLinearGradient(0, 0, 64, 0);
    grad.addColorStop(0, "rgba(0,0,0,0.38)");
    grad.addColorStop(0.18, "rgba(255,255,255,0.10)");
    grad.addColorStop(0.5, "rgba(255,255,255,0.16)");
    grad.addColorStop(0.82, "rgba(0,0,0,0.05)");
    grad.addColorStop(1, "rgba(0,0,0,0.38)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 8);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    return t;
  }, [colour]);
  useEffect(() => {
    tex.repeat.set(Math.max(1, Math.round(w / 2.4)), 1);
    tex.needsUpdate = true;
  }, [tex, w]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 }), [tex]);
  useEffect(
    () => () => {
      mat.dispose();
      tex.dispose();
    },
    [mat, tex],
  );
  return mat;
}

/** Mondiaz Kurve: one fluted handleless front, thin solid-surface top with a deep integrated basin. */
function KurveShape({
  w,
  d,
  h,
  product,
  mats,
  hideDefaultTap,
}: Render3DProps) {
  const look = product.look!;
  const { left, right } = rounding(product);
  const front = useFlutedMaterial(look.front ?? "#b98c5c", w);
  const top = useColour(look.sink, mats.sanitair, 0.4);
  const slab = 5;
  const cabinet = h - slab;
  const gaten = look.kraangaten ?? 1;
  return (
    <group>
      <Body
        w={w - 1}
        h={cabinet}
        d={d - 2}
        y={cabinet / 2}
        z={-1}
        left={left}
        right={right}
        material={front}
      />
      <Body w={w} h={slab} d={d} y={h - slab / 2} z={0} left={left} right={right} material={top} />
      {basins(w, product).map((b) => (
        <group key={b.cx}>
          <RBox
            size={[b.bw, 0.8, d - 13]}
            position={[b.cx, h + 0.05, 2]}
            radius={0.35}
            material={mats.inset}
            shadow={false}
          />
          {!hideDefaultTap &&
            gaten > 0 &&
            Array.from({ length: Math.min(gaten, 2) }, (_, i) => (
              <Tap
                key={i}
                position={[gaten === 2 ? b.cx + (i === 0 ? -6 : 6) : b.cx, h, -d / 2 + 4.5]}
                mats={mats}
              />
            ))}
        </group>
      ))}
    </group>
  );
}

/** Cabinet-like block whose ends can be half-round (as seen from above). */
function Body({
  w,
  h,
  d,
  y,
  z,
  left,
  right,
  material,
}: {
  w: number;
  h: number;
  d: number;
  y: number;
  z: number;
  left: boolean;
  right: boolean;
  material: THREE.Material;
}) {
  const r = Math.min(d / 2, w / 4);
  const x0 = -w / 2 + (left ? r : 0);
  const x1 = w / 2 - (right ? r : 0);
  const cyl = (x: number, start: number) => (
    <mesh
      position={[x, y, z]}
      scale={[1, 1, d / 2 / r]}
      material={material}
      castShadow
      receiveShadow
    >
      <cylinderGeometry args={[r, r, h, 32, 1, false, start, Math.PI]} />
    </mesh>
  );
  return (
    <group>
      {left || right ? (
        <Box size={[x1 - x0, h, d]} position={[(x0 + x1) / 2, y, z]} material={material} />
      ) : (
        <RBox size={[w, h, d]} position={[0, y, z]} radius={0.8} material={material} />
      )}
      {left && cyl(x0, Math.PI)}
      {right && cyl(x1, 0)}
    </group>
  );
}

const def: ProductTypeDef = {
  id: "wastafelmeubel",
  label: "Wastafelmeubel",
  order: 30,
  defaults: { width: 80, depth: 46, height: 55, elevation: 30 },
  ranges: { width: [40, 200], depth: [35, 55], height: [30, 90] },
  widthPresets: [60, 80, 100, 120],
  variants: [
    { id: "enkel", label: "Enkel" },
    { id: "dubbel", label: "Dubbel" },
  ],
  wallMounted: true,
  collides: true,
  Render2D: ({ w, d, product }) => {
    const { left, right } = rounding(product);
    return (
      <g className="plan-shape">
        {left || right ? (
          <path
            d={outline(w, d, left, right)}
            style={
              product.look?.front ? { fill: product.look.front, fillOpacity: 0.35 } : undefined
            }
          />
        ) : (
          <rect
            x={-w / 2}
            y={-d / 2}
            width={w}
            height={d}
            rx={2}
            style={
              product.look?.front ? { fill: product.look.front, fillOpacity: 0.35 } : undefined
            }
          />
        )}
        {basins(w, product).map((b) => (
          <g key={b.cx}>
            <rect x={b.cx - b.bw / 2} y={-d / 2 + 11} width={b.bw} height={d - 17} rx={5} />
            <circle cx={b.cx} cy={-d / 2 + 6} r={1.8} />
          </g>
        ))}
      </g>
    );
  },
  Render3D: (props) => {
    if (props.product.look?.serie === "kurve") return <KurveShape {...props} />;
    return <DefaultShape {...props} />;
  },
};

function DefaultShape({
  w,
  d,
  h,
  product,
  mats,
  hideDefaultTap,
}: Render3DProps) {
  const cabinet = h - 6;
  const { left, right } = rounding(product);
  const front = useColour(product.look?.front, mats.meubel, 0.6);
  const top = useColour(product.look?.sink, mats.sanitair, 0.35);
  return (
    <group>
      <Body
        w={w}
        h={cabinet}
        d={d - 1}
        y={cabinet / 2}
        z={-0.5}
        left={left}
        right={right}
        material={front}
      />
      <Box
        size={[w - 1, 0.5, 0.4]}
        position={[0, cabinet / 2, d / 2 - 0.9]}
        material={mats.dark}
        shadow={false}
      />
      {[0.75, 0.25].map((f) => (
        <Box
          key={f}
          size={[w * 0.3, 1, 1.4]}
          position={[0, cabinet * f, d / 2 - 0.2]}
          material={mats.kraan}
        />
      ))}
      <Body w={w + 1} h={6} d={d} y={h - 3} z={0} left={left} right={right} material={top} />
      {basins(w, product).map((b) => (
        <group key={b.cx}>
          <RBox
            size={[b.bw, 0.6, d - 17]}
            position={[b.cx, h + 0.1, 2.5]}
            radius={0.25}
            material={mats.inset}
            shadow={false}
          />
          {!hideDefaultTap && <Tap position={[b.cx, h, -d / 2 + 5.5]} mats={mats} />}
        </group>
      ))}
    </group>
  );
}

export default def;
