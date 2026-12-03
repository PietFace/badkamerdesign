import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { CatalogItem, Finishes, PlacedProduct } from "@/domain/types";
import { fittingModel } from "@/domain/may-catalog";
import { Box, Cyl, RBox, Tap } from "@/products/shared3d";
import { createSceneMaterials, disposeMaterials } from "./materials";

/** Fitting shapes use the same centimetres and local back wall as their host product. */
export function FittingMesh({
  item,
  product,
  finishes,
  roomHeight,
  quantity,
}: {
  item: CatalogItem;
  product: PlacedProduct;
  finishes: Finishes;
  roomHeight: number;
  quantity: number;
}) {
  const colour = item.kleur ?? finishes.kraan;
  const mats = useMemo(
    () => createSceneMaterials({ ...finishes, kraan: colour }),
    [colour, finishes.sanitair, finishes.meubel, finishes.wall.color],
  );
  useEffect(() => () => disposeMaterials(mats), [mats]);
  const name = fittingModel(item).toLowerCase();
  const basin =
    product.typeId === "wastafelmeubel" ||
    product.typeId === "losse-wastafel" ||
    product.typeId === "fontein";
  const bath = product.typeId === "ligbad" || product.typeId === "vrijstaand-bad";
  const z = -product.depth / 2 + 3;
  const material = mats.kraan;
  const curvedGeometry = useMemo(
    () =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0, 5, 0),
          new THREE.Vector3(0, 6, 7),
          new THREE.Vector3(0, 1, 12),
        ]),
        24,
        1,
        12,
        false,
      ),
    [],
  );
  useEffect(() => () => curvedGeometry.dispose(), [curvedGeometry]);
  const style = item.serie === "Forma" ? "forma" : item.serie === "Stilo" ? "stilo" : undefined;
  if (basin) {
    const wall = name.includes("inbouw") || name.includes("wandfontein");
    const tall =
      name.includes("model l") || name.includes("verhoogd") || name.includes("draaibare");
    const small = item.categorie === "fonteinkraan" || item.categorie === "fonteinkraan-combiset";
    const xs =
      product.variant === "dubbel" && quantity >= 2 ? [-product.width / 4, product.width / 4] : [0];
    return (
      <group>
        {xs.map((x) =>
          wall ? (
            <group key={x} position={[x, product.height + 20, z]}>
              <Cyl
                radius={2.8}
                height={1}
                position={[0, 0, 0]}
                rotation={[Math.PI / 2, 0, 0]}
                material={material}
              />
              <Cyl
                radius={1.1}
                height={18}
                position={[0, 0, 9]}
                rotation={[Math.PI / 2, 0, 0]}
                material={material}
              />
              <Cyl radius={1.1} height={3} position={[0, -1.5, 18]} material={material} />
              {style === "forma" ? (
                <RBox size={[6, 6, 1]} position={[9, 0, 0]} radius={0.4} material={material} />
              ) : (
                <Cyl
                  radius={3}
                  height={1}
                  position={[9, 0, 0]}
                  rotation={[Math.PI / 2, 0, 0]}
                  material={material}
                />
              )}
              <Box size={[1, 1, 6]} position={[9, 1, 3]} material={material} />
            </group>
          ) : name.includes("draaibare") ? (
            <group key={x} position={[x, product.height, z + 2.5]}>
              <Cyl radius={1.4} height={24} position={[0, 12, 0]} material={material} />
              <mesh
                geometry={curvedGeometry}
                position={[0, 24, 0]}
                material={material}
                castShadow
              />
              <Box size={[1, 1, 6]} position={[3, 9, 1]} material={material} />
            </group>
          ) : (
            <Tap
              key={x}
              position={[x, product.height, z + 2.5]}
              mats={mats}
              height={tall ? 28 : small ? 11 : 14}
              reach={small ? 9 : 12}
              style={style}
            />
          ),
        )}
      </group>
    );
  }
  const rain =
    item.categorie === "regendoucheset-opbouw" || item.categorie === "regendoucheset-inbouw";
  const builtIn = item.categorie === "regendoucheset-inbouw";
  const ceiling = builtIn && name.includes("plafondbuis");
  const headY = ceiling ? roomHeight - product.elevation - 20 : 214;
  const thermostatY = bath ? product.height + 12 : 105;
  const glijstang = name.includes("glijstang");
  const hand = name.includes("handdouche") || item.categorie === "glijstang-handdoucheset";
  const headZ = z + (ceiling ? Math.min(product.depth / 2, 40) : builtIn ? 40 : 33);
  return (
    <group>
      {builtIn ? (
        style === "forma" ? (
          <RBox
            size={[12, 18, 1.5]}
            position={[0, thermostatY, z]}
            radius={0.5}
            material={material}
          />
        ) : (
          <Cyl
            radius={7}
            height={1.5}
            position={[0, thermostatY, z]}
            rotation={[Math.PI / 2, 0, 0]}
            material={material}
          />
        )
      ) : (
        <group position={[0, thermostatY, z + 3]}>
          <Cyl
            radius={2.6}
            height={24}
            position={[0, 0, 0]}
            rotation={[0, 0, Math.PI / 2]}
            material={material}
          />
          {[-1, 1].map((s) => (
            <Cyl
              key={s}
              radius={3.2}
              height={3.5}
              position={[s * 13.5, 0, 0]}
              rotation={[0, 0, Math.PI / 2]}
              material={material}
            />
          ))}
          {[-1, 1].map((s) => (
            <Cyl
              key={`w${s}`}
              radius={1}
              height={4}
              position={[s * 8, 0, -2.5]}
              rotation={[Math.PI / 2, 0, 0]}
              material={material}
            />
          ))}
        </group>
      )}
      {builtIn && (
        <>
          <Cyl
            radius={2}
            height={3}
            position={[0, thermostatY + 4, z + 2]}
            rotation={[Math.PI / 2, 0, 0]}
            material={material}
          />
          <Cyl
            radius={2}
            height={3}
            position={[0, thermostatY - 4, z + 2]}
            rotation={[Math.PI / 2, 0, 0]}
            material={material}
          />
        </>
      )}
      {rain && (
        <>
          {ceiling ? (
            <Cyl radius={1.1} height={20} position={[0, headY + 10, headZ]} material={material} />
          ) : (
            <>
              {!builtIn && (
                <Cyl
                  radius={1.1}
                  height={headY - thermostatY}
                  position={[0, (headY + thermostatY) / 2, z]}
                  material={material}
                />
              )}
              <Cyl
                radius={1.1}
                height={builtIn ? 40 : 33}
                position={[0, headY + 2, (z + headZ) / 2]}
                rotation={[Math.PI / 2, 0, 0]}
                material={material}
              />
            </>
          )}
          <Cyl radius={12.5} height={1.4} position={[0, headY, headZ]} material={material} />
        </>
      )}
      {hand && (
        <group position={[20, 0, z + 2]}>
          {glijstang && <Cyl radius={0.8} height={70} position={[0, 145, 0]} material={material} />}
          <Box size={[4, 3, 5]} position={[0, 153, 1]} material={material} />
          <Cyl radius={1.2} height={15} position={[0, 161, 4]} material={material} />
          {!name.includes("staaf") && (
            <Cyl
              radius={6}
              height={1.5}
              position={[0, 171, 4]}
              rotation={[Math.PI / 2, 0, 0]}
              material={material}
            />
          )}
          <Cyl radius={0.6} height={50} position={[0, 127, 4]} material={material} />
        </group>
      )}
      {(bath || name.includes("baduitloop")) && (
        <Cyl
          radius={1.5}
          height={18}
          position={[0, thermostatY - 1, z + 9]}
          rotation={[Math.PI / 2, 0, 0]}
          material={material}
        />
      )}
    </group>
  );
}
