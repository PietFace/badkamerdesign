import { Box } from "../shared3d";
import type { ProductTypeDef } from "../types";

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
  Render3D: ({ w, d, h, mats }) => {
    const z = -d / 2 + 0.5;
    return (
      <group>
        <Box size={[w, h, 0.4]} position={[0, h / 2, -d / 2 + 0.25]} material={mats.niche} shadow={false} />
        <Box size={[w, FRAME, FRAME]} position={[0, FRAME / 2, z]} material={mats.kraan} shadow={false} />
        <Box size={[w, FRAME, FRAME]} position={[0, h - FRAME / 2, z]} material={mats.kraan} shadow={false} />
        <Box size={[FRAME, h, FRAME]} position={[-w / 2 + FRAME / 2, h / 2, z]} material={mats.kraan} shadow={false} />
        <Box size={[FRAME, h, FRAME]} position={[w / 2 - FRAME / 2, h / 2, z]} material={mats.kraan} shadow={false} />
      </group>
    );
  },
};

export default def;
