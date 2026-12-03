import { Box, RBox } from "../shared3d";
import type { ProductTypeDef, Render3DProps } from "../types";

/** Clou InBe 4: compact egg-shaped rimless bowl with a thin flush seat, concealed cistern. */
function CloudBowl({ w, d, h, mats }: Render3DProps) {
  const body = 32;
  return (
    <group>
      <mesh
        position={[0, h - body / 2, 1]}
        scale={[w / 2, 1, (d - 2) / 2]}
        material={mats.sanitair}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[1, 0.72, body, 48]} />
      </mesh>
      <Box
        size={[w - 4, body * 0.6, 6]}
        position={[0, h - body / 2, -d / 2 + 3]}
        material={mats.sanitair}
      />
      <mesh
        position={[0, h + 0.7, 1.5]}
        scale={[w / 2 - 0.5, 0.7, (d - 4) / 2]}
        material={mats.sanitair}
        castShadow
      >
        <cylinderGeometry args={[1, 1, 1, 40]} />
      </mesh>
      <Box
        size={[24, 15, 0.8]}
        position={[0, 108, -d / 2 + 0.4]}
        material={mats.kraan}
        shadow={false}
      />
    </group>
  );
}

const def: ProductTypeDef = {
  id: "hangtoilet",
  label: "Hangtoilet",
  order: 10,
  defaults: { width: 36, depth: 53, height: 40, elevation: 0 },
  ranges: { width: [34, 40], depth: [48, 60], height: [38, 48] },
  wallMounted: false,
  collides: true,
  Render2D: ({ w, d }) => (
    <g className="plan-shape">
      <rect x={-w / 2} y={-d / 2} width={w} height={d} rx={w * 0.45} />
      <rect x={-w / 2} y={-d / 2} width={w} height={d * 0.3} rx={2} />
      <ellipse cx={0} cy={d * 0.1} rx={w * 0.3} ry={d * 0.28} />
    </g>
  ),
  Render3D: (props) =>
    props.product.look?.serie === "clou" ? <CloudBowl {...props} /> : <PlainBowl {...props} />,
};

function PlainBowl({ w, d, h, mats }: Render3DProps) {
  return (
    <group>
      <RBox size={[w, 30, d - 1]} position={[0, h - 15, 0.5]} radius={9} material={mats.sanitair} />
      <RBox
        size={[w - 2, 2.5, d - 9]}
        position={[0, h + 1.2, 3.5]}
        radius={1}
        material={mats.sanitair}
      />
      <Box
        size={[25, 16, 1]}
        position={[0, 108, -d / 2 + 0.5]}
        material={mats.kraan}
        shadow={false}
      />
    </group>
  );
}

export default def;
