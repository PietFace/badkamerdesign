import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useMetal } from "../look3d";
import { Box, RainShower } from "../shared3d";
import type { ProductTypeDef, Render3DProps } from "../types";

/** Alvoro Pure: one fixed glass panel from the wall, wall profile, stabiliser bar, optional frame or grid. */
function AlvoroPure({ w, d, h, product, mats, hideDefaultTap }: Render3DProps) {
  const look = product.look!;
  const metal = useMetal(look.afwerking ?? "#d9dbdd", mats.kraan);
  const glass = useMemo(() => {
    const tint = look.glas === "rookglas" ? "#8a6a52" : "#d6eaec";
    return new THREE.MeshStandardMaterial({
      color: tint,
      transparent: true,
      opacity: look.glas === "rookglas" ? 0.45 : 0.22,
      roughness: 0.05,
      metalness: 0.1,
    });
  }, [look.glas]);
  const frosted = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#f4f6f6",
        transparent: true,
        opacity: 0.8,
        roughness: 0.9,
      }),
    [],
  );
  useEffect(
    () => () => {
      glass.dispose();
      frosted.dispose();
    },
    [glass, frosted],
  );
  const panel = Math.min(look.paneel ?? w, w);
  const gh = h;
  const x0 = -w / 2;
  const cx = x0 + panel / 2;
  const z = d / 2 - 1;
  const p = 1.6;
  const frame = look.rondom;
  const grid = look.glas === "raster";
  const square = look.raster === "vierkant";
  const rows = square
    ? Math.max(2, Math.round(gh / (panel / Math.max(1, Math.round(panel / 45)))))
    : 4;
  const cols = square ? Math.max(1, Math.round(panel / 45)) : 2;
  return (
    <group>
      <Box size={[w, 0.5, d]} position={[0, 0.3, 0]} material={mats.showerFloor} shadow={false} />
      <Box
        size={[w * 0.5, 0.5, 6]}
        position={[0, 0.5, -d / 2 + 7]}
        material={metal}
        shadow={false}
      />
      <Box size={[panel, gh, 0.8]} position={[cx, gh / 2, z]} material={glass} shadow={false} />
      {look.glas === "matglas" && (
        <Box size={[panel, 90, 0.85]} position={[cx, 100, z]} material={frosted} shadow={false} />
      )}
      {/* wall profile */}
      <Box size={[p, gh, 2.2]} position={[x0 + p / 2, gh / 2, z]} material={metal} />
      {frame && (
        <>
          <Box size={[panel, p, 2]} position={[cx, gh - p / 2, z]} material={metal} />
          <Box size={[panel, p, 2]} position={[cx, p / 2, z]} material={metal} />
          <Box size={[p, gh, 2]} position={[x0 + panel - p / 2, gh / 2, z]} material={metal} />
        </>
      )}
      {grid &&
        Array.from({ length: rows - 1 }, (_, i) => (
          <Box
            key={`r${i}`}
            size={[panel, 1, 1.2]}
            position={[cx, ((i + 1) * gh) / rows, z]}
            material={metal}
            shadow={false}
          />
        ))}
      {grid &&
        Array.from({ length: cols - 1 }, (_, i) => (
          <Box
            key={`c${i}`}
            size={[1, gh, 1.2]}
            position={[x0 + ((i + 1) * panel) / cols, gh / 2, z]}
            material={metal}
            shadow={false}
          />
        ))}
      {/* stabiliser bar from the far top corner of the panel to the back wall */}
      <mesh
        position={[x0 + panel - 4, gh - 2, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={metal}
        castShadow
      >
        <cylinderGeometry args={[0.7, 0.7, d, 12]} />
      </mesh>
      {!hideDefaultTap && <RainShower d={d} mats={mats} />}
    </group>
  );
}

/** Walk-in shower: floor area with a fixed glass wall along the front, open at the sides. */
const def: ProductTypeDef = {
  id: "inloopdouche",
  label: "Inloopdouche",
  order: 60,
  defaults: { width: 120, depth: 90, height: 200, elevation: 0 },
  ranges: { width: [80, 200], depth: [70, 140], height: [180, 220] },
  widthPresets: [90, 100, 120, 140],
  wallMounted: false,
  collides: true,
  Render2D: ({ w, d, product }) => (
    <g>
      <rect className="plan-shape plan-wet" x={-w / 2} y={-d / 2} width={w} height={d} />
      <line className="plan-shape" x1={-w / 4} y1={-d / 2 + 6} x2={w / 4} y2={-d / 2 + 6} />
      <circle className="plan-shape" cx={0} cy={-d / 2 + 30} r={11} />
      <line
        className="plan-glassline"
        x1={-w / 2}
        y1={d / 2 - 1}
        x2={product.look?.paneel ? -w / 2 + Math.min(product.look.paneel, w) : w / 2}
        y2={d / 2 - 1}
      />
    </g>
  ),
  Render3D: (props) =>
    props.product.look?.serie === "alvoro-pure" ? (
      <AlvoroPure {...props} />
    ) : (
      <PlainWalkIn {...props} />
    ),
};

function PlainWalkIn({ w, d, h, mats, hideDefaultTap }: Render3DProps) {
  return (
    <group>
      <Box size={[w, 0.5, d]} position={[0, 0.3, 0]} material={mats.showerFloor} shadow={false} />
      <Box
        size={[w * 0.5, 0.5, 6]}
        position={[0, 0.5, -d / 2 + 7]}
        material={mats.kraan}
        shadow={false}
      />
      <Box
        size={[w, h, 0.8]}
        position={[0, h / 2, d / 2 - 0.4]}
        material={mats.glass}
        shadow={false}
      />
      <Box size={[w, 1.5, 1.6]} position={[0, h, d / 2 - 0.4]} material={mats.kraan} />
      <Box size={[w, 1.5, 1.6]} position={[0, 0.75, d / 2 - 0.4]} material={mats.kraan} />
      <Box size={[1.5, 1.5, d]} position={[0, h - 4, 0]} material={mats.kraan} />
      {!hideDefaultTap && <RainShower d={d} mats={mats} />}
    </group>
  );
}

export default def;
