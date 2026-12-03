import { Box } from "../shared3d";
import type { ProductTypeDef } from "../types";

const def: ProductTypeDef = {
  id: "spiegel",
  label: "Spiegel / spiegelkast",
  order: 50,
  defaults: { width: 80, depth: 3, height: 70, elevation: 110 },
  ranges: { width: [30, 200], depth: [2, 20], height: [30, 120] },
  variants: [
    { id: "spiegel", label: "Spiegel", size: { depth: 3 } },
    { id: "spiegelkast", label: "Spiegelkast", size: { depth: 14 } },
  ],
  wallMounted: true,
  collides: false,
  Render2D: ({ w, d }) => (
    <g>
      <rect className="plan-shape plan-glass" x={-w / 2} y={-d / 2} width={w} height={Math.max(d, 2.5)} />
    </g>
  ),
  Render3D: ({ w, d, h, product, mats }) => {
    const kast = product.variant === "spiegelkast";
    return (
      <group>
        <Box size={[w, h, d - 0.4]} position={[0, h / 2, -0.2]} material={kast ? mats.meubel : mats.dark} />
        <Box size={[w - (kast ? 0.6 : 0), h - (kast ? 0.6 : 0), 0.4]} position={[0, h / 2, d / 2 - 0.2]} material={mats.mirror} shadow={false} />
        {kast && <Box size={[0.4, h - 0.6, 0.5]} position={[0, h / 2, d / 2 - 0.2]} material={mats.dark} shadow={false} />}
      </group>
    );
  },
};

export default def;
