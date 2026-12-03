import { Box } from "../shared3d";
import type { ProductTypeDef } from "../types";

const def: ProductTypeDef = {
  id: "designradiator",
  label: "Designradiator",
  order: 100,
  defaults: { width: 50, depth: 8, height: 120, elevation: 60 },
  ranges: { width: [40, 75], depth: [5, 12], height: [70, 180] },
  wallMounted: true,
  collides: true,
  Render2D: ({ w, d }) => (
    <g className="plan-shape">
      <rect x={-w / 2} y={-d / 2} width={w} height={d} rx={1} />
      {[-0.3, -0.15, 0, 0.15, 0.3].map((f) => (
        <line key={f} x1={w * f} y1={-d / 2} x2={w * f} y2={d / 2} />
      ))}
    </g>
  ),
  Render3D: ({ w, d, h, mats }) => {
    const rungs = Math.max(4, Math.floor(h / 7));
    const z = d / 2 - 2;
    return (
      <group>
        {[-1, 1].map((s) => (
          <Box key={s} size={[3, h, 3]} position={[s * (w / 2 - 1.5), h / 2, z]} material={mats.sanitair} />
        ))}
        {Array.from({ length: rungs }, (_, i) => (
          <Box key={i} size={[w - 3, 3.4, 1.8]} position={[0, ((i + 0.5) * h) / rungs, z]} material={mats.sanitair} />
        ))}
      </group>
    );
  },
};

export default def;
