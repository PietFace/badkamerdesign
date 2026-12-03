import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useMetal } from "../look3d";
import { Box } from "../shared3d";
import type { ProductTypeDef, Render3DProps } from "../types";

const FRAME = 1.2;

/** Wall niche, drawn as a framed recess on the wall. */
const def: ProductTypeDef = {
  id: "nis",
  label: "Nis",
  order: 120,
  defaults: { width: 60, depth: 10, height: 30, elevation: 110 },
  ranges: { width: [20, 150], depth: [5, 20], height: [20, 120] },
  wallMounted: true,
  collides: false,
  Render2D: ({ w, d }) => (
    <g>
      <rect className="plan-shape plan-niche" x={-w / 2} y={-d / 2} width={w} height={d} />
    </g>
  ),
  Render3D: (props) =>
    props.product.look?.serie === "regn" ? <RegnNiche {...props} /> : <PlainNiche {...props} />,
};

/** Regn inbouwnis: a recessed tray finished entirely in its colour, with a thin flange. */
function RegnNiche({ w, d, h, product, mats }: Render3DProps) {
  const metal = useMetal(product.look?.afwerking ?? "#f2f2ef", mats.kraan);
  const shade = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.28 }),
    [],
  );
  useEffect(() => () => shade.dispose(), [shade]);
  // The wall is solid, so the recess is suggested: the inside in the niche colour,
  // a shadow along the top and one side, and a thin flange around the opening.
  const z = -d / 2 + 0.3;
  const f = 0.9;
  const ds = Math.min(4, d * 0.4);
  return (
    <group>
      <Box size={[w, h, 0.2]} position={[0, h / 2, z]} material={metal} shadow={false} />
      <Box
        size={[w, ds, 0.1]}
        position={[0, h - ds / 2, z + 0.15]}
        material={shade}
        shadow={false}
      />
      <Box
        size={[ds * 0.7, h - ds, 0.1]}
        position={[-w / 2 + (ds * 0.7) / 2, (h - ds) / 2, z + 0.15]}
        material={shade}
        shadow={false}
      />
      <Box
        size={[w + 2 * f, f, 0.3]}
        position={[0, -f / 2, z + 0.2]}
        material={metal}
        shadow={false}
      />
      <Box
        size={[w + 2 * f, f, 0.3]}
        position={[0, h + f / 2, z + 0.2]}
        material={metal}
        shadow={false}
      />
      {[-1, 1].map((s) => (
        <Box
          key={s}
          size={[f, h, 0.3]}
          position={[s * (w / 2 + f / 2), h / 2, z + 0.2]}
          material={metal}
          shadow={false}
        />
      ))}
    </group>
  );
}

function PlainNiche({ w, d, h, mats }: Render3DProps) {
  const z = -d / 2 + 0.5;
  return (
    <group>
      <Box
        size={[w, h, 0.4]}
        position={[0, h / 2, -d / 2 + 0.25]}
        material={mats.niche}
        shadow={false}
      />
      <Box
        size={[w, FRAME, FRAME]}
        position={[0, FRAME / 2, z]}
        material={mats.kraan}
        shadow={false}
      />
      <Box
        size={[w, FRAME, FRAME]}
        position={[0, h - FRAME / 2, z]}
        material={mats.kraan}
        shadow={false}
      />
      <Box
        size={[FRAME, h, FRAME]}
        position={[-w / 2 + FRAME / 2, h / 2, z]}
        material={mats.kraan}
        shadow={false}
      />
      <Box
        size={[FRAME, h, FRAME]}
        position={[w / 2 - FRAME / 2, h / 2, z]}
        material={mats.kraan}
        shadow={false}
      />
    </group>
  );
}

export default def;
