import { Body, useFlutedMaterial } from "../look3d";
import { Box, RBox } from "../shared3d";
import type { ProductTypeDef, Render3DProps } from "../types";

/** Mondiaz Kurve column cabinet: fully rounded fluted body with rounded doors, dark top. */
function KurveColumn({ w, d, h, product, mats }: Render3DProps) {
  const front = useFlutedMaterial(product.look?.front ?? "#b98c5c", w * 2);
  const doors = h > 120 ? 4 : 2;
  return (
    <group>
      <Body w={w} h={h} d={d - 1} y={h / 2} z={-0.5} left right material={front} />
      <Body w={w - 0.6} h={1.2} d={d - 1.6} y={h + 0.4} z={-0.5} left right material={mats.dark} />
      {Array.from({ length: doors - 1 }, (_, i) => (
        <Box
          key={i}
          size={[w * 0.5, 0.35, 0.3]}
          position={[0, ((i + 1) * h) / doors, d / 2 - 0.85]}
          material={mats.dark}
          shadow={false}
        />
      ))}
    </group>
  );
}

const def: ProductTypeDef = {
  id: "hoge-kast",
  label: "Hoge kast",
  order: 110,
  defaults: { width: 40, depth: 35, height: 170, elevation: 20 },
  ranges: { width: [30, 60], depth: [20, 50], height: [60, 200] },
  wallMounted: true,
  collides: true,
  Render2D: ({ w, d, product }) => (
    <g className="plan-shape">
      <rect
        x={-w / 2}
        y={-d / 2}
        width={w}
        height={d}
        rx={product.look?.serie === "kurve" ? Math.min(w, d) / 2 : 1}
      />
      <line x1={-w / 2} y1={d / 2 - 3} x2={w / 2} y2={d / 2 - 3} />
      <path
        d={`M ${-w / 2} ${-d / 2} L ${w / 2} ${d / 2 - 3} M ${w / 2} ${-d / 2} L ${-w / 2} ${d / 2 - 3}`}
        strokeOpacity={0.35}
      />
    </g>
  ),
  Render3D: (props) =>
    props.product.look?.serie === "kurve" ? <KurveColumn {...props} /> : <PlainColumn {...props} />,
};

function PlainColumn({ w, d, h, mats }: Render3DProps) {
  return (
    <group>
      <RBox size={[w, h, d - 1]} position={[0, h / 2, -0.5]} radius={0.8} material={mats.meubel} />
      <Box
        size={[w - 1, 0.5, 0.4]}
        position={[0, h * 0.58, d / 2 - 0.9]}
        material={mats.dark}
        shadow={false}
      />
      {[0.42, 0.74].map((f) => (
        <Box
          key={f}
          size={[1, 16, 1.4]}
          position={[w / 2 - 5, h * f, d / 2 - 0.2]}
          material={mats.kraan}
        />
      ))}
    </group>
  );
}

export default def;
