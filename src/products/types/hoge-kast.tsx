import { Box, RBox } from "../shared3d";
import type { ProductTypeDef } from "../types";

const def: ProductTypeDef = {
  id: "hoge-kast",
  label: "Hoge kast",
  order: 110,
  defaults: { width: 40, depth: 35, height: 170, elevation: 20 },
  ranges: { width: [30, 60], depth: [20, 50], height: [120, 200] },
  wallMounted: true,
  collides: true,
  Render2D: ({ w, d }) => (
    <g className="plan-shape">
      <rect x={-w / 2} y={-d / 2} width={w} height={d} rx={1} />
      <line x1={-w / 2} y1={d / 2 - 3} x2={w / 2} y2={d / 2 - 3} />
      <path d={`M ${-w / 2} ${-d / 2} L ${w / 2} ${d / 2 - 3} M ${w / 2} ${-d / 2} L ${-w / 2} ${d / 2 - 3}`} strokeOpacity={0.35} />
    </g>
  ),
  Render3D: ({ w, d, h, mats }) => (
    <group>
      <RBox size={[w, h, d - 1]} position={[0, h / 2, -0.5]} radius={0.8} material={mats.meubel} />
      <Box size={[w - 1, 0.5, 0.4]} position={[0, h * 0.58, d / 2 - 0.9]} material={mats.dark} shadow={false} />
      {[0.42, 0.74].map((f) => (
        <Box key={f} size={[1, 16, 1.4]} position={[w / 2 - 5, h * f, d / 2 - 0.2]} material={mats.kraan} />
      ))}
    </group>
  ),
};

export default def;
