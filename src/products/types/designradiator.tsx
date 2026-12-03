import { useMetal } from "../look3d";
import { Box, Cyl } from "../shared3d";
import type { ProductTypeDef, Render3DProps } from "../types";

/** Wiesbaden Elara: round side tubes, round rungs in groups, electric element bottom right. */
function Elara({ w, d, h, product, mats }: Render3DProps) {
  const metal = useMetal(product.look?.afwerking ?? "#f2f2ef", mats.sanitair);
  const z = d / 2 - 2.5;
  const groups = Math.max(2, Math.round(h / 40));
  const perGroup = 6;
  const gap = 7;
  const usable = h - 8 - (groups - 1) * gap;
  const step = usable / (groups * perGroup);
  const rungs: number[] = [];
  for (let g = 0; g < groups; g++)
    for (let i = 0; i < perGroup; i++)
      rungs.push(4 + g * (perGroup * step + gap) + (i + 0.5) * step);
  return (
    <group>
      {[-1, 1].map((s) => (
        <Cyl
          key={s}
          radius={1.5}
          height={h}
          position={[s * (w / 2 - 1.5), h / 2, z]}
          material={metal}
        />
      ))}
      {rungs.map((y) => (
        <Cyl
          key={y}
          radius={0.8}
          height={w - 3}
          position={[0, y, z]}
          rotation={[0, 0, Math.PI / 2]}
          material={metal}
        />
      ))}
      <Cyl radius={1.2} height={9} position={[w / 2 - 1.5, -4.5, z]} material={metal} />
      <Box size={[3, 5, 3]} position={[w / 2 + 2, 6, z + 1]} material={metal} />
      {[-1, 1]
        .flatMap((s) => [0.15, 0.85].map((f) => [s, f] as const))
        .map(([s, f]) => (
          <Box
            key={`b${s}${f}`}
            size={[1.5, 1.5, d - 3]}
            position={[s * (w / 2 - 1.5), h * f, -1.5]}
            material={metal}
          />
        ))}
    </group>
  );
}

const def: ProductTypeDef = {
  id: "designradiator",
  label: "Designradiator",
  order: 100,
  defaults: { width: 50, depth: 8, height: 120, elevation: 60 },
  ranges: { width: [40, 75], depth: [5, 12], height: [70, 200] },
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
  Render3D: (props) =>
    props.product.look?.serie === "elara" ? <Elara {...props} /> : <PlainRadiator {...props} />,
};

function PlainRadiator({ w, d, h, mats }: Render3DProps) {
  const rungs = Math.max(4, Math.floor(h / 7));
  const z = d / 2 - 2;
  return (
    <group>
      {[-1, 1].map((s) => (
        <Box
          key={s}
          size={[3, h, 3]}
          position={[s * (w / 2 - 1.5), h / 2, z]}
          material={mats.sanitair}
        />
      ))}
      {Array.from({ length: rungs }, (_, i) => (
        <Box
          key={i}
          size={[w - 3, 3.4, 1.8]}
          position={[0, ((i + 0.5) * h) / rungs, z]}
          material={mats.sanitair}
        />
      ))}
    </group>
  );
}

export default def;
