import { Cyl, RBox } from "../shared3d";
import type { ProductTypeDef } from "../types";

const def: ProductTypeDef = {
  id: "vrijstaand-bad",
  label: "Vrijstaand bad",
  order: 90,
  defaults: { width: 170, depth: 80, height: 60, elevation: 0 },
  ranges: { width: [150, 190], depth: [70, 90], height: [55, 70] },
  wallMounted: false,
  collides: true,
  Render2D: ({ w, d }) => (
    <g className="plan-shape">
      <rect x={-w / 2} y={-d / 2 + 8} width={w} height={d - 8} rx={(d - 8) / 2} />
      <rect x={-w / 2 + 8} y={-d / 2 + 16} width={w - 16} height={d - 24} rx={(d - 24) / 2} />
      <circle cx={0} cy={-d / 2 + 3.5} r={2.5} />
    </g>
  ),
  Render3D: ({ w, d, h, mats, hideDefaultTap }) => {
    const body = d - 8;
    return (
      <group>
        <RBox size={[w, h, body]} position={[0, h / 2, 4]} radius={13} material={mats.sanitair} />
        <mesh
          position={[0, h + 0.1, 4]}
          scale={[(w - 30) / 2, 1, (body - 30) / 2]}
          material={mats.inset}
        >
          <cylinderGeometry args={[1, 1, 0.6, 48]} />
        </mesh>
        {!hideDefaultTap && (
          <>
            <Cyl
              radius={1.6}
              height={h + 28}
              position={[0, (h + 28) / 2, -d / 2 + 3]}
              material={mats.kraan}
            />
            <Cyl
              radius={1.2}
              height={18}
              position={[0, h + 26, -d / 2 + 11]}
              rotation={[Math.PI / 2, 0, 0]}
              material={mats.kraan}
            />
          </>
        )}
      </group>
    );
  },
};

export default def;
