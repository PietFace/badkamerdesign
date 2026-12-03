import { Cyl, RBox } from "../shared3d";
import type { ProductTypeDef } from "../types";

const def: ProductTypeDef = {
  id: "staand-toilet",
  label: "Staand toilet",
  order: 20,
  defaults: { width: 38, depth: 65, height: 78, elevation: 0 },
  ranges: { width: [34, 42], depth: [58, 72], height: [70, 90] },
  wallMounted: false,
  collides: true,
  Render2D: ({ w, d }) => (
    <g className="plan-shape">
      <rect x={-w * 0.45} y={-d / 2 + 16} width={w * 0.9} height={d - 16} rx={w * 0.42} />
      <rect x={-w / 2} y={-d / 2} width={w} height={18} rx={2} />
      <ellipse cx={0} cy={d * 0.16} rx={w * 0.27} ry={d * 0.22} />
    </g>
  ),
  Render3D: ({ w, d, h, mats }) => (
    <group>
      <RBox
        size={[w, h - 42, 18]}
        position={[0, 42 + (h - 42) / 2, -d / 2 + 9]}
        radius={3}
        material={mats.sanitair}
      />
      <RBox
        size={[w * 0.9, 40, d - 14]}
        position={[0, 20, 7]}
        radius={8}
        material={mats.sanitair}
      />
      <RBox
        size={[w * 0.9 - 2, 2.5, d - 20]}
        position={[0, 41.2, 9]}
        radius={1}
        material={mats.sanitair}
      />
      <Cyl radius={2.5} height={1} position={[0, h + 0.4, -d / 2 + 9]} material={mats.kraan} />
    </group>
  ),
};

export default def;
