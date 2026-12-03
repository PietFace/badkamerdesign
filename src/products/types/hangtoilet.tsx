import { Box, RBox } from "../shared3d";
import type { ProductTypeDef } from "../types";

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
  Render3D: ({ w, d, h, mats }) => (
    <group>
      <RBox size={[w, 30, d - 1]} position={[0, h - 15, 0.5]} radius={9} material={mats.sanitair} />
      <RBox size={[w - 2, 2.5, d - 9]} position={[0, h + 1.2, 3.5]} radius={1} material={mats.sanitair} />
      <Box size={[25, 16, 1]} position={[0, 108, -d / 2 + 0.5]} material={mats.kraan} shadow={false} />
    </group>
  ),
};

export default def;
