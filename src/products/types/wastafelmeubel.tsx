import { Box, RBox, Tap } from "../shared3d";
import type { ProductTypeDef } from "../types";

const basins = (w: number, variant: string | null) =>
  variant === "dubbel"
    ? [
        { cx: -w / 4, bw: w / 2 - 12 },
        { cx: w / 4, bw: w / 2 - 12 },
      ]
    : [{ cx: 0, bw: Math.min(w - 16, 60) }];

const def: ProductTypeDef = {
  id: "wastafelmeubel",
  label: "Wastafelmeubel",
  order: 30,
  defaults: { width: 80, depth: 46, height: 55, elevation: 30 },
  ranges: { width: [40, 160], depth: [35, 55], height: [30, 90] },
  widthPresets: [60, 80, 100, 120],
  variants: [
    { id: "enkel", label: "Enkel" },
    { id: "dubbel", label: "Dubbel" },
  ],
  wallMounted: true,
  collides: true,
  Render2D: ({ w, d, product }) => (
    <g className="plan-shape">
      <rect x={-w / 2} y={-d / 2} width={w} height={d} rx={2} />
      {basins(w, product.variant).map((b) => (
        <g key={b.cx}>
          <rect x={b.cx - b.bw / 2} y={-d / 2 + 11} width={b.bw} height={d - 17} rx={5} />
          <circle cx={b.cx} cy={-d / 2 + 6} r={1.8} />
        </g>
      ))}
    </g>
  ),
  Render3D: ({ w, d, h, product, mats, hideDefaultTap }) => {
    const cabinet = h - 6;
    return (
      <group>
        <RBox
          size={[w, cabinet, d - 1]}
          position={[0, cabinet / 2, -0.5]}
          radius={0.8}
          material={mats.meubel}
        />
        <Box
          size={[w - 1, 0.5, 0.4]}
          position={[0, cabinet / 2, d / 2 - 0.9]}
          material={mats.dark}
          shadow={false}
        />
        {[0.75, 0.25].map((f) => (
          <Box
            key={f}
            size={[w * 0.3, 1, 1.4]}
            position={[0, cabinet * f, d / 2 - 0.2]}
            material={mats.kraan}
          />
        ))}
        <RBox size={[w + 1, 6, d]} position={[0, h - 3, 0]} radius={1.2} material={mats.sanitair} />
        {basins(w, product.variant).map((b) => (
          <group key={b.cx}>
            <RBox
              size={[b.bw, 0.6, d - 17]}
              position={[b.cx, h + 0.1, 2.5]}
              radius={0.25}
              material={mats.inset}
              shadow={false}
            />
            {!hideDefaultTap && <Tap position={[b.cx, h, -d / 2 + 5.5]} mats={mats} />}
          </group>
        ))}
      </group>
    );
  },
};

export default def;
