import { RoundedBox } from "@react-three/drei";
import type { Material } from "three";
import type { SceneMaterials } from "./types";

type Vec3 = [number, number, number];

/** Box with softened edges; the radius is clamped so thin boxes stay valid. */
export function RBox({
  size,
  position,
  radius = 1,
  material,
  shadow = true,
}: {
  size: Vec3;
  position: Vec3;
  radius?: number;
  material: Material;
  shadow?: boolean;
}) {
  const safe: Vec3 = [Math.max(size[0], 0.2), Math.max(size[1], 0.2), Math.max(size[2], 0.2)];
  const r = Math.max(0.05, Math.min(radius, Math.min(...safe) / 2 - 0.02));
  return (
    <RoundedBox
      args={safe}
      radius={r}
      smoothness={4}
      position={position}
      material={material}
      castShadow={shadow}
      receiveShadow
    />
  );
}

export function Box({
  size,
  position,
  material,
  shadow = true,
}: {
  size: Vec3;
  position: Vec3;
  material: Material;
  shadow?: boolean;
}) {
  return (
    <mesh position={position} material={material} castShadow={shadow} receiveShadow>
      <boxGeometry args={size} />
    </mesh>
  );
}

/** Upright cylinder; `position` is its centre. */
export function Cyl({
  radius,
  height,
  position,
  material,
  rotation,
}: {
  radius: number;
  height: number;
  position: Vec3;
  material: Material;
  rotation?: Vec3;
}) {
  return (
    <mesh position={position} material={material} castShadow {...(rotation ? { rotation } : {})}>
      <cylinderGeometry args={[radius, radius, height, 24]} />
    </mesh>
  );
}

/** Basin tap standing on a surface at `position`, spout pointing to +z. Forma is square, Stilo round. */
export function Tap({
  position,
  mats,
  height = 14,
  reach = 12,
  style,
  material,
}: {
  position: Vec3;
  mats: SceneMaterials;
  height?: number;
  reach?: number;
  style?: "forma" | "stilo" | undefined;
  material?: Material | undefined;
}) {
  const m = material ?? mats.kraan;
  if (style === "forma")
    return (
      <group position={position}>
        <RBox size={[5, 0.6, 5]} position={[0, 0.3, 0]} radius={0.25} material={m} />
        <RBox size={[3.4, height, 3.4]} position={[0, height / 2, 0]} radius={0.6} material={m} />
        <RBox
          size={[3.2, 1.5, reach]}
          position={[0, height - 1.6, reach / 2]}
          radius={0.5}
          material={m}
        />
        <RBox size={[1.8, 0.6, 6]} position={[0, height + 0.9, -1.2]} radius={0.25} material={m} />
      </group>
    );
  if (style === "stilo")
    return (
      <group position={position}>
        <Cyl radius={2.4} height={0.5} position={[0, 0.25, 0]} material={m} />
        <Cyl radius={1.4} height={height} position={[0, height / 2, 0]} material={m} />
        <Cyl
          radius={0.9}
          height={reach}
          position={[0, height - 1.5, reach / 2]}
          rotation={[Math.PI / 2, 0, 0]}
          material={m}
        />
        <Cyl
          radius={0.35}
          height={6}
          position={[2.6, height - 3, 0]}
          rotation={[0, 0, Math.PI / 2.6]}
          material={m}
        />
      </group>
    );
  return (
    <group position={position}>
      <Cyl radius={1.3} height={height} position={[0, height / 2, 0]} material={m} />
      <Cyl
        radius={1}
        height={reach}
        position={[0, height - 1, reach / 2]}
        rotation={[Math.PI / 2, 0, 0]}
        material={m}
      />
      <Box size={[1.2, 0.8, 5]} position={[0, height + 0.6, 1.5]} material={m} />
    </group>
  );
}

/** Wall-mounted rain shower with thermostat, against the back at z = -d/2. */
export function RainShower({ d, mats, x = 0 }: { d: number; mats: SceneMaterials; x?: number }) {
  const z = -d / 2 + 3;
  return (
    <group position={[x, 0, 0]}>
      <Box size={[28, 5, 5]} position={[0, 105, z]} material={mats.kraan} />
      <Cyl radius={1.1} height={108} position={[0, 160, z]} material={mats.kraan} />
      <Box size={[2, 2, 36]} position={[0, 214, z + 17]} material={mats.kraan} />
      <Cyl radius={12} height={1.4} position={[0, 212, z + 33]} material={mats.kraan} />
    </group>
  );
}
