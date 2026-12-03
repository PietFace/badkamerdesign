import * as THREE from "three";
import { KRAAN_FINISHES, MEUBEL_FINISHES, SANITAIR_FINISHES } from "@/domain/finishes";
import type { Finishes } from "@/domain/types";
import type { SceneMaterials } from "@/products/types";

const colorOf = <T extends string>(list: { id: T; color: string }[], id: T) =>
  list.find((f) => f.id === id)?.color ?? "#ffffff";

/** Builds the shared product materials for a set of finishes. Dispose them when replaced. */
export function createSceneMaterials(finishes: Finishes): SceneMaterials {
  const black = finishes.sanitair === "mat-zwart";
  const kraan = {
    chroom: { metalness: 1, roughness: 0.14 },
    nikkel: { metalness: 0.95, roughness: 0.45 },
    koper: { metalness: 0.95, roughness: 0.45 },
    "carbon-black": { metalness: 0.9, roughness: 0.5 },
    "mat-zwart": { metalness: 0.35, roughness: 0.55 },
    goud: { metalness: 0.95, roughness: 0.45 },
  }[finishes.kraan];
  const niche = new THREE.Color(finishes.wall.color).multiplyScalar(0.72);

  return {
    sanitair: new THREE.MeshStandardMaterial({
      color: colorOf(SANITAIR_FINISHES, finishes.sanitair),
      roughness: black ? 0.6 : 0.14,
    }),
    inset: new THREE.MeshStandardMaterial({
      color: black ? "#0d0d0e" : "#dfe5e7",
      roughness: 0.25,
    }),
    meubel: new THREE.MeshStandardMaterial({
      color: colorOf(MEUBEL_FINISHES, finishes.meubel),
      roughness: finishes.meubel === "eiken" ? 0.7 : 0.5,
    }),
    kraan: new THREE.MeshStandardMaterial({
      color: colorOf(KRAAN_FINISHES, finishes.kraan),
      ...kraan,
    }),
    glass: new THREE.MeshStandardMaterial({
      color: "#cfe6e8",
      transparent: true,
      opacity: 0.24,
      roughness: 0.05,
      metalness: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    mirror: new THREE.MeshStandardMaterial({ color: "#dfe8ea", metalness: 1, roughness: 0.04 }),
    dark: new THREE.MeshStandardMaterial({ color: "#2a2c2e", roughness: 0.6 }),
    niche: new THREE.MeshStandardMaterial({ color: niche, roughness: 0.6 }),
    showerFloor: new THREE.MeshStandardMaterial({
      color: "#5f6c70",
      transparent: true,
      opacity: 0.22,
      roughness: 0.3,
      depthWrite: false,
    }),
  };
}

export function disposeMaterials(mats: SceneMaterials): void {
  for (const m of Object.values(mats)) (m as THREE.Material).dispose();
}
