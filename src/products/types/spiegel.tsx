import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { Box } from "../shared3d";
import type { ProductTypeDef, Render3DProps } from "../types";

/** Basic Line Arancia: round frameless mirror with indirect LED light all around. */
function RoundLedMirror({ w, h }: Render3DProps) {
  const r = Math.min(w, h) / 2;
  const glow = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#fff6e0",
        emissive: "#ffe9b8",
        emissiveIntensity: 1.6,
        roughness: 1,
      }),
    [],
  );
  const face = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const grad = g.createLinearGradient(0, 0, 128, 128);
    grad.addColorStop(0, "#f4f8f9");
    grad.addColorStop(0.45, "#c9d4d7");
    grad.addColorStop(0.55, "#dfe7e9");
    grad.addColorStop(1, "#9eaaae");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: t, metalness: 0.2, roughness: 0.08 });
  }, []);
  const halo = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#fff1cf", transparent: true, opacity: 0.55 }),
    [],
  );
  useEffect(
    () => () => {
      glow.dispose();
      halo.dispose();
      face.map?.dispose();
      face.dispose();
    },
    [glow, halo, face],
  );
  return (
    <group position={[0, h / 2, 0]}>
      <mesh position={[0, 0, -0.4]} rotation={[Math.PI / 2, 0, 0]} material={glow}>
        <cylinderGeometry args={[r - 0.5, r - 0.5, 1.6, 64]} />
      </mesh>
      <mesh position={[0, 0, 0.8]} rotation={[Math.PI / 2, 0, 0]} material={face}>
        <cylinderGeometry args={[r, r, 0.6, 64]} />
      </mesh>
      <mesh position={[0, 0, -1.1]} material={halo}>
        <ringGeometry args={[r - 1, r + 6, 64]} />
      </mesh>
    </group>
  );
}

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
      <rect
        className="plan-shape plan-glass"
        x={-w / 2}
        y={-d / 2}
        width={w}
        height={Math.max(d, 2.5)}
      />
    </g>
  ),
  Render3D: (props) => {
    if (props.product.look?.serie === "arancia") return <RoundLedMirror {...props} />;
    const { w, d, h, product, mats } = props;
    const kast = product.variant === "spiegelkast";
    return (
      <group>
        <Box
          size={[w, h, d - 0.4]}
          position={[0, h / 2, -0.2]}
          material={kast ? mats.meubel : mats.dark}
        />
        <Box
          size={[w - (kast ? 0.6 : 0), h - (kast ? 0.6 : 0), 0.4]}
          position={[0, h / 2, d / 2 - 0.2]}
          material={mats.mirror}
          shadow={false}
        />
        {kast && (
          <Box
            size={[0.4, h - 0.6, 0.5]}
            position={[0, h / 2, d / 2 - 0.2]}
            material={mats.dark}
            shadow={false}
          />
        )}
      </group>
    );
  },
};

export default def;
