import * as THREE from "three";
import { tilePreset, tileSize } from "@/domain/finishes";
import type { TileFinish } from "@/domain/types";

/** Small deterministic random generator so a finish always looks the same. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shade(hex: string, amount: number): string {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.min(1, Math.max(0, hsl.l + amount)));
  return `#${c.getHexString()}`;
}

export interface TileTexture {
  texture: THREE.CanvasTexture;
  roughness: number;
}

/**
 * Draws a 2 × 2 tile patch with grout lines. Geometry UVs are in centimetres,
 * so `repeat` maps one patch onto its real size.
 */
export function makeTileTexture(finish: TileFinish): TileTexture {
  const preset = tilePreset(finish.presetId);
  const size = tileSize(finish.tileSize);
  const patchW = size.w * 2;
  const patchH = size.h * 2;
  const pxPerCm = Math.min(16, 1024 / patchW);
  const cw = Math.round(patchW * pxPerCm);
  const ch = Math.round(patchH * pxPerCm);
  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext("2d")!;
  const rnd = seeded(finish.presetId.length * 7919 + size.w * 31);
  const tw = cw / 2;
  const th = ch / 2;
  const grout = Math.max(2, 0.3 * pxPerCm);

  ctx.fillStyle = shade(finish.color, new THREE.Color(finish.color).getHSL({ h: 0, s: 0, l: 0 }).l > 0.5 ? -0.24 : 0.14);
  ctx.fillRect(0, 0, cw, ch);

  const drawTile = (x: number, y: number) => {
    const g = grout / 2;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + g, y + g, tw - grout, th - grout);
    ctx.clip();
    ctx.fillStyle = shade(finish.color, (rnd() - 0.5) * 0.03);
    ctx.fillRect(x, y, tw, th);
    if (preset.pattern === "beton") {
      for (let i = 0; i < 90; i++) {
        ctx.fillStyle = `rgba(${rnd() > 0.5 ? "255,255,255" : "0,0,0"},${0.008 + rnd() * 0.016})`;
        const r = 30 + rnd() * 110;
        ctx.beginPath();
        ctx.ellipse(x + rnd() * tw, y + rnd() * th, r, r * (0.4 + rnd() * 0.6), rnd() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (preset.pattern === "hout") {
      for (let i = 0; i < 46; i++) {
        ctx.strokeStyle = `rgba(60,35,15,${0.05 + rnd() * 0.13})`;
        ctx.lineWidth = 0.6 + rnd() * 2;
        const yy = y + rnd() * th;
        ctx.beginPath();
        ctx.moveTo(x, yy);
        ctx.bezierCurveTo(x + tw * 0.3, yy + (rnd() - 0.5) * 8, x + tw * 0.7, yy + (rnd() - 0.5) * 8, x + tw, yy);
        ctx.stroke();
      }
    } else if (preset.pattern === "terrazzo") {
      const chips = ["#8d8478", "#c9b79c", "#f7f3ea", "#6f7a7d", "#b98f73"];
      for (let i = 0; i < 150; i++) {
        ctx.fillStyle = chips[Math.floor(rnd() * chips.length)] ?? "#8d8478";
        ctx.globalAlpha = 0.55 + rnd() * 0.4;
        const r = 1.5 + rnd() * 6;
        ctx.beginPath();
        ctx.ellipse(x + rnd() * tw, y + rnd() * th, r, r * (0.5 + rnd() * 0.5), rnd() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  };

  for (let row = 0; row < 2; row++) {
    const shift = size.brick && row === 1 ? tw / 2 : 0;
    for (let col = -1; col < 3; col++) drawTile(col * tw + shift, row * th);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1 / patchW, 1 / patchH);
  texture.anisotropy = 8;
  return { texture, roughness: preset.roughness };
}
