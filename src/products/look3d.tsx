import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { Box, RBox } from "./shared3d";

/** Plain coloured material, or the fallback when no colour is known. */
export function useColour(
  colour: string | null | undefined,
  fallback: THREE.Material,
  roughness = 0.55,
) {
  const mat = useMemo(
    () => (colour ? new THREE.MeshStandardMaterial({ color: colour, roughness }) : null),
    [colour, roughness],
  );
  useEffect(() => () => mat?.dispose(), [mat]);
  return mat ?? fallback;
}

/** Vertical flutes (Kurve front), tinted with the front colour; repeats every 2.4 cm. */
export function useFlutedMaterial(colour: string, w: number) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 8;
    const g = c.getContext("2d")!;
    g.fillStyle = colour;
    g.fillRect(0, 0, 64, 8);
    const grad = g.createLinearGradient(0, 0, 64, 0);
    grad.addColorStop(0, "rgba(0,0,0,0.38)");
    grad.addColorStop(0.18, "rgba(255,255,255,0.10)");
    grad.addColorStop(0.5, "rgba(255,255,255,0.16)");
    grad.addColorStop(0.82, "rgba(0,0,0,0.05)");
    grad.addColorStop(1, "rgba(0,0,0,0.38)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 8);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    return t;
  }, [colour]);
  useEffect(() => {
    tex.repeat.set(Math.max(1, Math.round(w / 2.4)), 1);
    tex.needsUpdate = true;
  }, [tex, w]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 }), [tex]);
  useEffect(
    () => () => {
      mat.dispose();
      tex.dispose();
    },
    [mat, tex],
  );
  return mat;
}

/** Brushed or lacquered metal in a given colour. */
export function useMetal(colour: string | null | undefined, fallback: THREE.Material) {
  const mat = useMemo(() => {
    if (!colour) return null;
    const c = new THREE.Color(colour);
    const hsl = { h: 0, s: 0, l: 0 };
    c.getHSL(hsl);
    const lacquer = hsl.s < 0.08 && (hsl.l < 0.2 || hsl.l > 0.85);
    return new THREE.MeshStandardMaterial({
      color: colour,
      metalness: lacquer ? 0.2 : 0.9,
      roughness: lacquer ? 0.55 : 0.35,
    });
  }, [colour]);
  useEffect(() => () => mat?.dispose(), [mat]);
  return mat ?? fallback;
}

/** Cabinet-like block whose ends can be half-round (as seen from above). */
export function Body({
  w,
  h,
  d,
  y,
  z,
  left,
  right,
  material,
}: {
  w: number;
  h: number;
  d: number;
  y: number;
  z: number;
  left: boolean;
  right: boolean;
  material: THREE.Material;
}) {
  const r = Math.min(d / 2, w / 4);
  const x0 = -w / 2 + (left ? r : 0);
  const x1 = w / 2 - (right ? r : 0);
  const cyl = (x: number, start: number) => (
    <mesh
      position={[x, y, z]}
      scale={[1, 1, d / 2 / r]}
      material={material}
      castShadow
      receiveShadow
    >
      <cylinderGeometry args={[r, r, h, 32, 1, false, start, Math.PI]} />
    </mesh>
  );
  return (
    <group>
      {left || right ? (
        <Box size={[x1 - x0, h, d]} position={[(x0 + x1) / 2, y, z]} material={material} />
      ) : (
        <RBox size={[w, h, d]} position={[0, y, z]} radius={0.8} material={material} />
      )}
      {left && cyl(x0, Math.PI)}
      {right && cyl(x1, 0)}
    </group>
  );
}
