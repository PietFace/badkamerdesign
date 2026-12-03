import { Box, RainShower } from "../shared3d";
import type { ProductTypeDef } from "../types";

/** Walk-in shower: floor area with a fixed glass wall along the front, open at the sides. */
const def: ProductTypeDef = {
  id: "inloopdouche",
  label: "Inloopdouche",
  order: 60,
  defaults: { width: 120, depth: 90, height: 200, elevation: 0 },
  ranges: { width: [90, 140], depth: [70, 120], height: [180, 220] },
  widthPresets: [90, 100, 120, 140],
  wallMounted: false,
  collides: true,
  Render2D: ({ w, d }) => (
    <g>
      <rect className="plan-shape plan-wet" x={-w / 2} y={-d / 2} width={w} height={d} />
      <line className="plan-shape" x1={-w / 4} y1={-d / 2 + 6} x2={w / 4} y2={-d / 2 + 6} />
      <circle className="plan-shape" cx={0} cy={-d / 2 + 30} r={11} />
      <line className="plan-glassline" x1={-w / 2} y1={d / 2 - 1} x2={w / 2} y2={d / 2 - 1} />
    </g>
  ),
  Render3D: ({ w, d, h, mats, hideDefaultTap }) => (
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
  ),
};

export default def;
