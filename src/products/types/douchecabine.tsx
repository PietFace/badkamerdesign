import { Box, RainShower, RBox } from "../shared3d";
import type { ProductTypeDef } from "../types";

const TRAY = 6;
const QUARTER = Math.PI / 2;

/** Corner cabin: the back and the left side stand against walls. */
const def: ProductTypeDef = {
  id: "douchecabine",
  label: "Douchecabine",
  order: 70,
  defaults: { width: 90, depth: 90, height: 200, elevation: 0 },
  ranges: { width: [70, 120], depth: [70, 120], height: [180, 220] },
  widthPresets: [80, 90, 100],
  variants: [
    { id: "kwartrond", label: "Kwartrond" },
    { id: "vierkant", label: "Vierkant" },
  ],
  wallMounted: false,
  collides: true,
  Render2D: ({ w, d, product }) =>
    product.variant === "vierkant" ? (
      <g>
        <rect className="plan-shape plan-wet" x={-w / 2} y={-d / 2} width={w} height={d} />
        <path
          className="plan-glassline"
          d={`M ${-w / 2} ${d / 2 - 1} H ${w / 2 - 1} V ${-d / 2}`}
        />
        <circle className="plan-shape" cx={-w / 2 + 28} cy={-d / 2 + 28} r={10} />
      </g>
    ) : (
      <g>
        <path
          className="plan-shape plan-wet"
          d={`M ${-w / 2} ${-d / 2} L ${w / 2} ${-d / 2} A ${w} ${d} 0 0 1 ${-w / 2} ${d / 2} Z`}
        />
        <path
          className="plan-glassline"
          d={`M ${w / 2} ${-d / 2} A ${w} ${d} 0 0 1 ${-w / 2} ${d / 2}`}
        />
        <circle className="plan-shape" cx={-w / 2 + 28} cy={-d / 2 + 28} r={10} />
      </g>
    ),
  Render3D: ({ w, d, h, product, mats, hideDefaultTap }) => {
    const glassH = h - TRAY;
    const y = TRAY + glassH / 2;
    return (
      <group>
        {product.variant === "vierkant" ? (
          <>
            <RBox
              size={[w, TRAY, d]}
              position={[0, TRAY / 2, 0]}
              radius={1.5}
              material={mats.sanitair}
            />
            <Box
              size={[w, glassH, 0.8]}
              position={[0, y, d / 2 - 0.4]}
              material={mats.glass}
              shadow={false}
            />
            <Box
              size={[0.8, glassH, d]}
              position={[w / 2 - 0.4, y, 0]}
              material={mats.glass}
              shadow={false}
            />
            <Box size={[w, 1.5, 1.6]} position={[0, h, d / 2 - 0.4]} material={mats.kraan} />
            <Box size={[1.6, 1.5, d]} position={[w / 2 - 0.4, h, 0]} material={mats.kraan} />
            <Box
              size={[1.6, glassH, 1.6]}
              position={[w / 2 - 0.4, y, d / 2 - 0.4]}
              material={mats.kraan}
            />
          </>
        ) : (
          <group position={[-w / 2, 0, -d / 2]} scale={[w, 1, d]}>
            <mesh position={[0, TRAY / 2, 0]} material={mats.sanitair} castShadow receiveShadow>
              <cylinderGeometry args={[1, 1, TRAY, 40, 1, false, 0, QUARTER]} />
            </mesh>
            <mesh position={[0, y, 0]} material={mats.glass}>
              <cylinderGeometry args={[0.995, 0.995, glassH, 40, 1, true, 0, QUARTER]} />
            </mesh>
          </group>
        )}
        {product.variant !== "vierkant" && (
          <>
            <Box
              size={[1.6, glassH, 1.6]}
              position={[-w / 2 + 0.8, y, d / 2 - 0.8]}
              material={mats.kraan}
            />
            <Box
              size={[1.6, glassH, 1.6]}
              position={[w / 2 - 0.8, y, -d / 2 + 0.8]}
              material={mats.kraan}
            />
          </>
        )}
        {!hideDefaultTap && <RainShower d={d} mats={mats} x={-w / 2 + 28} />}
      </group>
    );
  },
};

export default def;
