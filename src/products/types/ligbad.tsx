import { RBox, Tap } from "../shared3d";
import type { ProductTypeDef } from "../types";

const def: ProductTypeDef = {
  id: "ligbad",
  label: "Ligbad",
  order: 80,
  defaults: { width: 170, depth: 75, height: 58, elevation: 0 },
  ranges: { width: [140, 200], depth: [70, 90], height: [50, 65] },
  widthPresets: [160, 170, 180],
  wallMounted: false,
  collides: true,
  Render2D: ({ w, d }) => (
    <g className="plan-shape">
      <rect x={-w / 2} y={-d / 2} width={w} height={d} rx={2} />
      <rect x={-w / 2 + 7} y={-d / 2 + 7} width={w - 14} height={d - 14} rx={14} />
      <circle cx={w / 2 - 22} cy={0} r={2.5} />
    </g>
  ),
  Render3D: ({ w, d, h, mats, hideDefaultTap }) => (
    <group>
      <RBox size={[w, h, d]} position={[0, h / 2, 0]} radius={2.5} material={mats.sanitair} />
      <RBox
        size={[w - 14, 0.6, d - 14]}
        position={[0, h + 0.1, 0]}
        radius={0.25}
        material={mats.inset}
        shadow={false}
      />
      {!hideDefaultTap && (
        <Tap position={[0, h, -d / 2 + 3.5]} mats={mats} height={12} reach={14} />
      )}
    </group>
  ),
};

export default def;
