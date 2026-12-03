import { Cyl, RBox, Tap } from "../shared3d";
import type { ProductTypeDef } from "../types";

const def: ProductTypeDef = {
  id: "losse-wastafel",
  label: "Losse wastafel",
  order: 40,
  defaults: { width: 50, depth: 40, height: 15, elevation: 75 },
  ranges: { width: [30, 100], depth: [22, 55], height: [10, 25] },
  wallMounted: true,
  collides: true,
  Render2D: ({ w, d }) => (
    <g className="plan-shape">
      <rect x={-w / 2} y={-d / 2} width={w} height={d} rx={6} />
      <rect x={-w / 2 + 5} y={-d / 2 + 10} width={w - 10} height={d - 15} rx={5} />
      <circle cx={0} cy={-d / 2 + 5.5} r={1.8} />
    </g>
  ),
  Render3D: ({ w, d, h, mats, hideDefaultTap }) => (
    <group>
      <RBox size={[w, h, d]} position={[0, h / 2, 0]} radius={4} material={mats.sanitair} />
      <RBox
        size={[w - 10, 0.6, d - 16]}
        position={[0, h + 0.1, 2.5]}
        radius={0.25}
        material={mats.inset}
        shadow={false}
      />
      {!hideDefaultTap && <Tap position={[0, h, -d / 2 + 5.5]} mats={mats} />}
      <Cyl radius={1.8} height={24} position={[0, -12, -d / 2 + 8]} material={mats.kraan} />
    </group>
  ),
};

export default def;
