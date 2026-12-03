import type { ComponentType } from "react";
import type { Material } from "three";
import type { PlacedProduct } from "@/domain/types";

export interface Render2DProps {
  /** Unrotated size in cm. Draw centred on 0,0 with the back (wall side) at y = -d/2. */
  w: number;
  d: number;
  product: PlacedProduct;
}

/** Materials shared by all products, built from the design's finishes. */
export interface SceneMaterials {
  sanitair: Material;
  /** Inside of basins and baths. */
  inset: Material;
  meubel: Material;
  kraan: Material;
  glass: Material;
  mirror: Material;
  dark: Material;
  /** Darker tone of the wall tile, for niches. */
  niche: Material;
  showerFloor: Material;
}

export interface Render3DProps {
  /** A fitting-specific shape is rendered by the scene instead of the default tap. */
  hideDefaultTap?: boolean;
  /**
   * Size in cm. Draw around x = 0 and z = 0 with the back (wall side) at
   * z = -d/2 and the underside at y = 0; the scene handles position, rotation
   * and mounting height.
   */
  w: number;
  d: number;
  h: number;
  product: PlacedProduct;
  mats: SceneMaterials;
}

type Range = [min: number, max: number];

export interface ProductTypeDef {
  id: string;
  label: string;
  /** Position in the palette. */
  order: number;
  defaults: { width: number; depth: number; height: number; elevation: number };
  ranges: { width: Range; depth: Range; height: Range };
  /** Quick-pick widths shown as buttons. */
  widthPresets?: number[];
  variants?: {
    id: string;
    label: string;
    size?: Partial<{ width: number; depth: number; height: number }>;
  }[];
  /** Hangs on the wall: the mounting height is editable. */
  wallMounted: boolean;
  /** Takes up floor space: counts for overlap and door-swing warnings. */
  collides: boolean;
  /**
   * EXTENSION POINT: GLB model from the manufacturer. When set (here or on the
   * linked catalogue item) it should replace Render3D; see ProductMesh in
   * src/components/three/Scene3D.tsx.
   */
  modelUrl?: string;
  Render2D: ComponentType<Render2DProps>;
  Render3D: ComponentType<Render3DProps>;
}
