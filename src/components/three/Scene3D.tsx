import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import {
  tileHeightFor,
  WALL_IDS,
  WALL_THICKNESS,
  wallCells,
  wallFrame,
  wallPoint,
  type WallCell,
  type WallFrame,
} from "@/domain/geometry";
import type { CatalogItem, Design, Opening, PlacedProduct, WallId } from "@/domain/types";
import { productType } from "@/products/registry";
import type { SceneMaterials } from "@/products/types";
import { createSceneMaterials, disposeMaterials } from "./materials";
import { makeTileTexture } from "./tile-texture";
import { FittingMesh } from "./FittingMesh";

/* Scene units are centimetres: plan x → x, plan y → z, height → y. */

interface WallMaterials {
  floor: THREE.Material;
  wallTile: THREE.Material;
  paint: THREE.Material;
  shell: THREE.Material;
  frame: THREE.Material;
}

function useDisposable<T>(create: () => T, dispose: (value: T) => void, deps: unknown[]): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const value = useMemo(create, deps);
  useEffect(() => () => dispose(value), [value, dispose]);
  return value;
}

const disposeWallMaterials = (m: WallMaterials) => {
  for (const mat of Object.values(m) as THREE.Material[]) {
    const map = (mat as THREE.MeshStandardMaterial).map;
    if (map) map.dispose();
    mat.dispose();
  }
};

function buildQuads(
  quads: {
    corners: [number, number, number][];
    uvs: [number, number][];
    normal: [number, number, number];
  }[],
) {
  const pos: number[] = [];
  const uv: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  quads.forEach((q, i) => {
    for (const c of q.corners) pos.push(...c);
    for (const u of q.uvs) uv.push(...u);
    for (let k = 0; k < 4; k++) nor.push(...q.normal);
    const o = i * 4;
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

function wallFaceGeometry(f: WallFrame, cells: WallCell[]) {
  return buildQuads(
    cells.map((c) => {
      const a = wallPoint(f, c.t0);
      const b = wallPoint(f, c.t1);
      return {
        corners: [
          [a.x, c.y0, a.y],
          [b.x, c.y0, b.y],
          [b.x, c.y1, b.y],
          [a.x, c.y1, a.y],
        ],
        uvs: [
          [c.t0, c.y0],
          [c.t1, c.y0],
          [c.t1, c.y1],
          [c.t0, c.y1],
        ],
        normal: [f.inward.x, 0, f.inward.y],
      };
    }),
  );
}

/** Axis-aligned box given in wall coordinates: t along the wall, y up, n into the room. */
function WallBox({
  f,
  t,
  y,
  n,
  material,
  shadow = false,
}: {
  f: WallFrame;
  t: [number, number];
  y: [number, number];
  n: [number, number];
  material: THREE.Material;
  shadow?: boolean;
}) {
  const c = wallPoint(f, (t[0] + t[1]) / 2, (n[0] + n[1]) / 2);
  const along = Math.abs(t[1] - t[0]);
  const deep = Math.abs(n[1] - n[0]);
  const size: [number, number, number] =
    f.dir.x !== 0 ? [along, y[1] - y[0], deep] : [deep, y[1] - y[0], along];
  return (
    <mesh position={[c.x, (y[0] + y[1]) / 2, c.y]} material={material} castShadow={shadow}>
      <boxGeometry args={size} />
    </mesh>
  );
}

function OpeningMesh({
  f,
  o,
  wm,
  glass,
}: {
  f: WallFrame;
  o: Opening;
  wm: WallMaterials;
  glass: THREE.Material;
}) {
  const t0 = o.offset;
  const t1 = o.offset + o.width;
  const y0 = o.sillHeight;
  const y1 = o.sillHeight + o.height;
  const T = WALL_THICKNESS;
  const bar = 4;
  const depth: [number, number] = [-T, 0.6];
  return (
    <group>
      <WallBox f={f} t={[t0, t0 + bar]} y={[y0, y1]} n={depth} material={wm.frame} />
      <WallBox f={f} t={[t1 - bar, t1]} y={[y0, y1]} n={depth} material={wm.frame} />
      <WallBox f={f} t={[t0, t1]} y={[y1 - bar, y1]} n={depth} material={wm.frame} />
      {o.kind === "window" ? (
        <>
          <WallBox f={f} t={[t0, t1]} y={[y0, y0 + bar]} n={[-T, 2]} material={wm.frame} />
          <WallBox
            f={f}
            t={[t0 + bar, t1 - bar]}
            y={[y0 + bar, y1 - bar]}
            n={[-T / 2 - 0.4, -T / 2 + 0.4]}
            material={glass}
          />
        </>
      ) : (
        // Door leaf, standing open at 90° like the swing in the floor plan.
        <WallBox
          f={f}
          t={o.hinge === "start" ? [t0 + bar, t0 + bar + 4] : [t1 - bar - 4, t1 - bar]}
          y={[0.5, y1 - bar]}
          n={o.opensInward ? [0, o.width - bar] : [-T - o.width + bar, -T]}
          material={wm.frame}
          shadow
        />
      )}
    </group>
  );
}

function Wall({
  design,
  wall,
  wm,
  glass,
  groupRef,
}: {
  design: Design;
  wall: WallId;
  wm: WallMaterials;
  glass: THREE.Material;
  groupRef: (g: THREE.Group | null) => void;
}) {
  const { room, openings, finishes } = design;
  const f = useMemo(() => wallFrame(room, wall), [room, wall]);
  const own = useMemo(() => openings.filter((o) => o.wall === wall), [openings, wall]);
  const tileH = tileHeightFor(room, finishes.wallTileHeight);

  const { tiled, painted, shell } = useMemo(() => {
    const cells = wallCells(f.length, room.height, own, tileH);
    return {
      tiled: wallFaceGeometry(
        f,
        cells.filter((c) => c.tiled),
      ),
      painted: wallFaceGeometry(
        f,
        cells.filter((c) => !c.tiled),
      ),
      shell: wallCells(f.length, room.height, own, room.height),
    };
  }, [f, own, room.height, tileH]);
  useEffect(
    () => () => {
      tiled.dispose();
      painted.dispose();
    },
    [tiled, painted],
  );

  return (
    <group ref={groupRef}>
      <mesh geometry={tiled} material={wm.wallTile} receiveShadow />
      <mesh geometry={painted} material={wm.paint} receiveShadow />
      {shell.map((c) => (
        <WallBox
          key={`${c.t0}-${c.y0}`}
          f={f}
          t={[
            c.t0 - (c.t0 === 0 ? WALL_THICKNESS : 0),
            c.t1 + (c.t1 === f.length ? WALL_THICKNESS : 0),
          ]}
          y={[c.y0, c.y1]}
          n={[-WALL_THICKNESS, -0.15]}
          material={wm.shell}
        />
      ))}
      {own.map((o) => (
        <OpeningMesh key={o.id} f={f} o={o} wm={wm} glass={glass} />
      ))}
    </group>
  );
}

function ProductMesh({
  product,
  mats,
  design,
  catalog,
}: {
  product: PlacedProduct;
  mats: SceneMaterials;
  design: Design;
  catalog: CatalogItem[];
}) {
  const def = productType(product.typeId);
  if (!def) return null;
  // EXTENSION POINT: when def.modelUrl (or the linked catalogue item's modelUrl)
  // is set, load that GLB here, scale it to width × height × depth and render
  // it instead of the parametric shape.
  const Shape = def.Render3D;
  const fitting = (design.fittings ?? []).find((f) => f.attachedToProductId === product.id);
  const item = catalog.find((c) => c.id === fitting?.catalogItemId);
  return (
    <group
      position={[product.x, product.elevation, product.y]}
      rotation={[0, (-product.rotation * Math.PI) / 180, 0]}
    >
      <Shape
        w={product.width}
        d={product.depth}
        h={product.height}
        product={product}
        mats={mats}
        hideDefaultTap={!!item}
      />
      {item && fitting && (
        <FittingMesh
          item={item}
          product={product}
          finishes={design.finishes}
          roomHeight={design.room.height}
          quantity={fitting.quantity}
        />
      )}
    </group>
  );
}

function RoomScene({ design, catalog }: { design: Design; catalog: CatalogItem[] }) {
  const { room, finishes } = design;
  const mats = useDisposable(() => createSceneMaterials(finishes), disposeMaterials, [
    finishes.sanitair,
    finishes.meubel,
    finishes.kraan,
    finishes.wall.color,
  ]);
  const wm = useDisposable<WallMaterials>(
    () => {
      const floor = makeTileTexture(finishes.floor);
      const wall = makeTileTexture(finishes.wall);
      return {
        floor: new THREE.MeshStandardMaterial({
          map: floor.texture,
          roughness: floor.roughness,
          side: THREE.DoubleSide,
        }),
        wallTile: new THREE.MeshStandardMaterial({
          map: wall.texture,
          roughness: wall.roughness,
          side: THREE.DoubleSide,
        }),
        paint: new THREE.MeshStandardMaterial({
          color: "#f4f2ee",
          roughness: 0.95,
          side: THREE.DoubleSide,
        }),
        shell: new THREE.MeshStandardMaterial({ color: "#e7e3dc", roughness: 0.95 }),
        frame: new THREE.MeshStandardMaterial({ color: "#f5f4f1", roughness: 0.5 }),
      };
    },
    disposeWallMaterials,
    [
      finishes.floor.presetId,
      finishes.floor.color,
      finishes.floor.tileSize,
      finishes.floor.item?.id,
      finishes.wall.presetId,
      finishes.wall.color,
      finishes.wall.tileSize,
      finishes.wall.item?.id,
    ],
  );

  const floorGeometry = useMemo(
    () =>
      buildQuads([
        {
          corners: [
            [0, 0, 0],
            [room.length, 0, 0],
            [room.length, 0, room.width],
            [0, 0, room.width],
          ],
          uvs: [
            [0, 0],
            [room.length, 0],
            [room.length, room.width],
            [0, room.width],
          ],
          normal: [0, 1, 0],
        },
      ]),
    [room.length, room.width],
  );
  useEffect(() => () => floorGeometry.dispose(), [floorGeometry]);

  // Walls between the camera and the room are hidden so you can look in.
  const walls = useRef<Partial<Record<WallId, THREE.Group | null>>>({});
  useFrame(({ camera }) => {
    const p = camera.position;
    const hidden: Record<WallId, boolean> = {
      top: p.z < 0,
      bottom: p.z > room.width,
      left: p.x < 0,
      right: p.x > room.length,
    };
    for (const id of WALL_IDS) {
      const g = walls.current[id];
      if (g) g.visible = !hidden[id];
    }
  });

  const T = WALL_THICKNESS;
  return (
    <>
      <mesh geometry={floorGeometry} material={wm.floor} receiveShadow />
      <mesh position={[room.length / 2, -3.1, room.width / 2]} material={wm.shell}>
        <boxGeometry args={[room.length + 2 * T, 6, room.width + 2 * T]} />
      </mesh>
      {WALL_IDS.map((id) => (
        <Wall
          key={id}
          design={design}
          wall={id}
          wm={wm}
          glass={mats.glass}
          groupRef={(g) => {
            walls.current[id] = g;
          }}
        />
      ))}
      {design.products.map((p) => (
        <ProductMesh key={p.id} product={p} mats={mats} design={design} catalog={catalog} />
      ))}
    </>
  );
}

/** Keeps the whole room in view when the pane changes shape or the room changes size. */
function FitCamera({ radius, target }: { radius: number; target: [number, number, number] }) {
  const camera = useThree((s) => s.camera);
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  useEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera) || height === 0) return;
    const v = (camera.fov * Math.PI) / 180;
    const h = 2 * Math.atan(Math.tan(v / 2) * (width / height));
    const distance = radius / Math.sin(Math.min(v, h) / 2);
    const centre = new THREE.Vector3(...target);
    const direction = camera.position.clone().sub(centre).normalize();
    camera.position.copy(centre).addScaledVector(direction, distance);
    camera.lookAt(centre);
  }, [camera, width, height, radius, target]);
  return null;
}

export interface Scene3DProps {
  design: Design;
  catalog?: CatalogItem[];
  /** Receives the WebGL canvas, for PNG export and printing. */
  canvasRef?: MutableRefObject<HTMLCanvasElement | null>;
  className?: string;
}

export function Scene3D({ design, catalog = [], canvasRef, className }: Scene3DProps) {
  const { room } = design;
  const wrapper = useRef<HTMLDivElement>(null);
  const span = Math.max(room.length, room.width, room.height);
  const target = useMemo<[number, number, number]>(
    () => [room.length / 2, room.height * 0.35, room.width / 2],
    [room.length, room.width, room.height],
  );
  // Initial viewpoint only: orbiting is left alone when the room changes.
  const initialCamera = useRef<[number, number, number]>([
    room.length * 0.72,
    room.height * 1.25,
    room.width + span * 1.35,
  ]);

  return (
    <div ref={wrapper} className={className} style={{ touchAction: "none" }}>
      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{ preserveDrawingBuffer: true, antialias: true }}
        camera={{ fov: 40, near: 5, far: 6000, position: initialCamera.current }}
        onCreated={({ gl }) => {
          if (canvasRef) canvasRef.current = gl.domElement;
          wrapper.current?.setAttribute("data-scene-ready", "true");
        }}
      >
        <color attach="background" args={["#f3f1ed"]} />
        <ambientLight intensity={0.45} />
        <hemisphereLight args={["#ffffff", "#cfc8bd", 0.35]} />
        <directionalLight
          castShadow
          position={[room.length * 0.65, room.height * 2.4, room.width * 1.1]}
          intensity={1.5}
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
          shadow-normalBias={0.6}
          shadow-camera-near={10}
          shadow-camera-far={room.height * 4 + span}
          shadow-camera-left={-span}
          shadow-camera-right={span}
          shadow-camera-top={span}
          shadow-camera-bottom={-span}
        />
        <Environment resolution={256}>
          <color attach="background" args={["#b4afa7"]} />
          <Lightformer
            intensity={2.2}
            position={[0, 6, 0]}
            rotation-x={Math.PI / 2}
            scale={[12, 12, 1]}
          />
          <Lightformer
            intensity={1.2}
            color="#fff4e6"
            position={[-6, 2, 2]}
            rotation-y={Math.PI / 2}
            scale={[10, 4, 1]}
          />
          <Lightformer
            intensity={1}
            color="#e6f2f4"
            position={[6, 2, -2]}
            rotation-y={-Math.PI / 2}
            scale={[10, 4, 1]}
          />
          <Lightformer
            intensity={0.8}
            position={[0, 2, 7]}
            rotation-y={Math.PI}
            scale={[10, 4, 1]}
          />
        </Environment>
        <RoomScene design={design} catalog={catalog} />
        <FitCamera
          radius={0.46 * Math.hypot(room.length, room.width, room.height)}
          target={target}
        />
        <OrbitControls
          makeDefault
          target={target}
          minDistance={span * 0.3}
          maxDistance={span * 10}
          maxPolarAngle={Math.PI / 2 - 0.03}
          enableDamping
        />
      </Canvas>
    </div>
  );
}
