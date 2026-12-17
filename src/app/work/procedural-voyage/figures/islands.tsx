"use client";

import { useMemo, useRef, useState } from "react";
import { C, CREAM, INK, TAU, clamp, dot, dprNow, duotoneImage, fillMaterial, label, lerp, line, mulberry32, perlin, range, texture, useCanvas, type Material } from "../lib";
import { Controls, FigureCanvas, PillButton, Slider } from "../ui";
import { buildIsland, heightAt, hillshade, type IslandField, type OutlineMode } from "./islandGen";
import { Key } from "./key";

/* ---------- duotone map rendering ---------- */
function bilinear(arr: Float32Array, n: number, u: number, v: number) {
  // u, v in 0..1 with v = 0 at the top of the image (+z up)
  const gx = clamp(u) * n, gz = clamp(1 - v) * n;
  const ix = Math.min(n - 1, Math.floor(gx)), iz = Math.min(n - 1, Math.floor(gz));
  const fx = gx - ix, fz = gz - iz, row = n + 1;
  const a = iz * row + ix, b = a + row;
  return lerp(lerp(arr[a], arr[a + 1], fx), lerp(arr[b], arr[b + 1], fx), fz);
}

/** Shading and slope per grid point, computed once per island. */
function surfaceInfo(f: IslandField) {
  const row = f.n + 1, cell = (2 * f.radius) / f.n;
  const shade = new Float32Array(row * row), slope = new Float32Array(row * row);
  for (let z = 0; z < row; z++)
    for (let x = 0; x < row; x++) {
      const i = z * row + x;
      shade[i] = f.height[i] >= 0 ? hillshade(f, i) : 1;
      const hx = f.height[z * row + Math.min(row - 1, x + 1)] - f.height[z * row + Math.max(0, x - 1)];
      const hz = f.height[Math.min(row - 1, z + 1) * row + x] - f.height[Math.max(0, z - 1) * row + x];
      slope[i] = (Math.atan(Math.hypot(hx, hz) / (2 * cell)) * 180) / Math.PI;
    }
  return { shade, slope };
}

/** Which material a point of the island is, by height and slope. */
function materialOf(h: number, slope: number, radius: number): Material {
  if (h < 0) return h < -4 ? "deep" : h < -1.5 ? "water" : "shallow";
  if (h < 1.4) return "sand";
  if (slope > 42 || h > radius * 0.75) return "rock";
  return "veg";
}

/** Cache an image per key (island, size, options) so redraws are cheap. */
function useImageCache() {
  const ref = useRef<{ key: string; img: HTMLCanvasElement } | null>(null);
  return (key: string, make: () => HTMLCanvasElement) => {
    if (ref.current?.key !== key) ref.current = { key, img: make() };
    return ref.current.img;
  };
}

function useSeed(initial: number) {
  const [seed, setSeed] = useState(initial);
  return [seed, () => setSeed((s) => (s * 48271 + 11) % 2147483647)] as const;
}

/* ------------------------------------------------------------------ */
/* 1. Rejection-sampled placement                                       */
/* ------------------------------------------------------------------ */
type Attempt = { x: number; z: number; r: number; ok: boolean; island: number };

function simulatePlacement(seed: number, count = 16, worldRadius = 240) {
  const rand = mulberry32(seed);
  const placed: { x: number; z: number; r: number }[] = [];
  const attempts: Attempt[] = [];
  for (let n = 0; n < count; n++) {
    const radius = range(rand, 19, 39);
    for (let a = 0; a < 260; a++) {
      const angle = range(rand, 0, TAU);
      const d = lerp(58, worldRadius, Math.sqrt(rand()));
      const x = Math.sin(angle) * d, z = Math.cos(angle) * d;
      const ok = placed.every((o) => (x - o.x) ** 2 + (z - o.z) ** 2 > (radius + o.r + 9) ** 2);
      attempts.push({ x, z, r: radius, ok, island: n });
      if (ok) {
        placed.push({ x, z, r: radius });
        break;
      }
    }
  }
  return { attempts, placed };
}

export function Placement() {
  const [seed, reseed] = useSeed(2026);
  const [run, setRun] = useState(0);
  const sim = useMemo(() => simulatePlacement(seed), [seed]);
  const { canvasRef, timeRef } = useCanvas(
    (ctx, w, h, t) => {
      const cx = w * 0.4, cy = h / 2, s = (h * 0.46) / 240;
      const X = (x: number) => cx + x * s, Y = (z: number) => cy - z * s;
      const shown = Math.min(sim.attempts.length, Math.floor(t * 14));
      // the world: open water
      ctx.beginPath();
      ctx.arc(cx, cy, 240 * s, 0, TAU);
      fillMaterial(ctx, "water", 1);
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = INK;
      ctx.fillStyle = CREAM;
      ctx.beginPath();
      ctx.arc(cx, cy, 58 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      label(ctx, "spawn kept clear", cx, cy + 3, { align: "center", size: 10, color: INK });
      let placed = 0;
      const recent = Math.max(0, shown - 30);
      for (let i = 0; i < shown; i++) {
        const a = sim.attempts[i];
        if (a.ok) {
          placed++;
          ctx.save();
          ctx.setLineDash([2, 3]);
          ctx.strokeStyle = INK;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.arc(X(a.x), Y(a.z), (a.r + 4.5) * s, 0, TAU);
          ctx.fillStyle = CREAM;
          ctx.fill();
          ctx.stroke();
          ctx.restore();
          ctx.beginPath();
          ctx.arc(X(a.x), Y(a.z), a.r * s, 0, TAU);
          fillMaterial(ctx, "sand", 1.4);
        } else if (i >= recent) {
          ctx.save();
          ctx.globalAlpha = 0.3 + 0.7 * ((i - recent) / 30);
          ctx.setLineDash([1.5, 3]);
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(X(a.x), Y(a.z), a.r * s, 0, TAU);
          ctx.stroke();
          ctx.restore();
        }
      }
      const cur = sim.attempts[Math.max(0, shown - 1)];
      if (cur && shown < sim.attempts.length) dot(ctx, X(cur.x), Y(cur.z), 3.2, cur.ok ? INK : CREAM, INK);
      const tx = w * 0.79;
      label(ctx, `seed ${seed}`, tx, h * 0.22, { color: INK, size: 13, weight: 600, align: "center" });
      label(ctx, `${placed} / 16 islands`, tx, h * 0.38, { color: INK, size: 22, align: "center", weight: 600 });
      label(ctx, `${shown} candidates`, tx, h * 0.47, { size: 12, align: "center", color: INK });
      label(ctx, `${shown - placed} rejected`, tx, h * 0.54, { size: 12, align: "center", color: INK });
      const failed = 16 - sim.placed.length;
      if (shown >= sim.attempts.length && failed > 0) label(ctx, `${failed} ran out of attempts`, tx, h * 0.64, { size: 11, align: "center", color: INK });
      label(ctx, "world radius 240", w * 0.79, h * 0.9, { align: "center", size: 10 });
    },
    { animate: true, aspect: 16 / 10 },
  );
  return (
    <>
      <FigureCanvas canvasRef={canvasRef} label="Islands being placed one by one inside a circular world, with rejected overlapping candidates shown as dotted outlines." />
      <Key
        items={[
          { label: "accepted island", material: "sand" },
          { label: "open water", material: "water" },
          { label: "rejected: too close", line: "dot", width: 2 },
          { label: "half of the 9-unit gap", line: "dash", width: 1 },
        ]}
      />
      <Controls>
        <PillButton onClick={() => { reseed(); timeRef.current = 0; setRun(run + 1); }}>New seed</PillButton>
        <PillButton onClick={() => { timeRef.current = 0; setRun(run + 1); }}>Replay</PillButton>
      </Controls>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Breaking up the outline                                           */
/* ------------------------------------------------------------------ */
const MODES: { id: OutlineMode; label: string }[] = [
  { id: "distance", label: "Distance" },
  { id: "warp", label: "+ Domain warp" },
  { id: "bays", label: "+ Bays" },
];

export function Outline() {
  const [mode, setMode] = useState<OutlineMode>("bays");
  const [seed, reseed] = useSeed(4);
  const field = useMemo(() => buildIsland(seed, 140, 30, mode), [seed, mode]);
  const cache = useImageCache();
  const { canvasRef } = useCanvas(
    (ctx, w, h) => {
      const size = h - 8;
      const x0 = (w - size) / 2, y0 = 4;
      const dpr = dprNow(), px = Math.round(size * dpr);
      const edge = (2.6 * dpr) / px; // about 1.3 CSS px of coastline, in p units
      const img = cache(`${seed}-${mode}-${px}`, () =>
        duotoneImage(px, dpr, (u, v) => {
          const inl = bilinear(field.inland, field.n, u, v);
          if (Math.abs(inl) < edge) return { m: "plain", edge: true };
          return { m: inl > 0 ? "sand" : inl > -0.12 ? "shallow" : "water" };
        }),
      );
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, x0, y0, size, size);
      if (mode !== "distance") {
        const row = field.n + 1, step = 10;
        for (let z = step; z < row; z += step)
          for (let x = step; x < row; x += step) {
            const i = z * row + x;
            const ax = x0 + (x / field.n) * size, ay = y0 + size - (z / field.n) * size;
            const dx = field.warpX[i] * size * 0.5, dy = -field.warpY[i] * size * 0.5;
            line(ctx, ax, ay, ax + dx, ay + dy, INK, 1.1);
            dot(ctx, ax, ay, 1.6, CREAM, INK);
          }
      }
      ctx.save();
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = INK;
      ctx.beginPath();
      ctx.arc(x0 + size / 2, y0 + size / 2, 0.71 * (size / 2), 0, TAU);
      ctx.stroke();
      ctx.restore();
      label(ctx, "edge = 0.71 − |p|", x0 + size / 2, y0 + size / 2 - 0.71 * (size / 2) - 5, { align: "center", size: 10, color: INK });
    },
    { aspect: 16 / 11 },
  );
  return (
    <>
      <FigureCanvas canvasRef={canvasRef} label="Top-down island outline built from distance, domain warping and bay noise." />
      <Key
        items={[
          { label: "land (inland > 0)", material: "sand" },
          { label: "near shore", material: "shallow" },
          { label: "open water", material: "water" },
          { label: "coastline, inland = 0", line: "solid" },
          { label: "warp offset", dot: "ring" },
        ]}
      />
      <Controls>
        {MODES.map((m) => (
          <PillButton key={m.id} pressed={mode === m.id} onClick={() => setMode(m.id)}>
            {m.label}
          </PillButton>
        ))}
        <PillButton onClick={reseed}>New seed</PillButton>
      </Controls>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Terrain: map + cross-section                                      */
/* ------------------------------------------------------------------ */
function useIsland(seed: number) {
  const field = useMemo(() => buildIsland(seed, 150, 30, "full"), [seed]);
  const info = useMemo(() => surfaceInfo(field), [field]);
  return { field, info };
}

function islandMap(field: IslandField, info: ReturnType<typeof surfaceInfo>, px: number, dpr: number, override?: (m: Material, u: number, v: number) => Material) {
  return duotoneImage(px, dpr, (u, v) => {
    const hgt = bilinear(field.height, field.n, u, v);
    const sl = bilinear(info.slope, field.n, u, v);
    let m = materialOf(hgt, sl, field.radius);
    if (override) m = override(m, u, v);
    // the coastline is where the signed distance crosses zero (height alone is flat along beaches)
    return { m, shade: hgt > 0 ? bilinear(info.shade, field.n, u, v) : 1, edge: Math.abs(bilinear(field.inland, field.n, u, v)) < (2.2 * dpr) / px };
  });
}

export function Terrain() {
  const [seed, reseed] = useSeed(11);
  const [section, setSection] = useState(0.5);
  const { field, info } = useIsland(seed);
  const cache = useImageCache();
  const { canvasRef } = useCanvas(
    (ctx, w, h) => {
      const size = h - 8, x0 = 4, y0 = 4;
      const dpr = dprNow(), px = Math.round(size * dpr);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(cache(`${seed}-${px}`, () => islandMap(field, info, px, dpr)), x0, y0, size, size);
      const sy = y0 + (1 - section) * size;
      line(ctx, x0, sy, x0 + size, sy, CREAM, 5);
      line(ctx, x0, sy, x0 + size, sy, INK, 2, [6, 3]);
      // profile
      const px0 = size + 24, pw = w - px0 - 8;
      const R = field.radius;
      const z = (section * 2 - 1) * R;
      let max = 4;
      const samples: number[] = [];
      for (let i = 0; i <= 200; i++) {
        const v = heightAt(field, (i / 200) * 2 * R - R, z);
        samples.push(v);
        max = Math.max(max, v);
      }
      const top = h * 0.12, sea = h * 0.7, scale = (sea - top) / max;
      const Y = (v: number) => sea - v * scale;
      const X = (i: number) => px0 + (i / 200) * pw;
      const floor = -(h - 6 - sea) / scale;
      ctx.beginPath();
      ctx.rect(px0, sea, pw, h - sea - 6);
      fillMaterial(ctx, "water");
      // ground, split into materials along the profile
      for (let i = 0; i < 200; i++) {
        const hgt = samples[i];
        const slope = (Math.atan(Math.abs(samples[i + 1] - hgt) / ((2 * R) / 200)) * 180) / Math.PI;
        ctx.beginPath();
        ctx.moveTo(X(i), h - 6);
        ctx.lineTo(X(i), Y(Math.max(hgt, floor)));
        ctx.lineTo(X(i + 1), Y(Math.max(samples[i + 1], floor)));
        ctx.lineTo(X(i + 1), h - 6);
        ctx.closePath();
        const m = materialOf(hgt, slope, R);
        ctx.fillStyle = texture(ctx, m === "veg" ? "veg" : m === "rock" ? "rock" : "sand");
        ctx.fill();
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      samples.forEach((v, i) => (i ? ctx.lineTo(X(i), Y(Math.max(v, floor))) : ctx.moveTo(X(i), Y(Math.max(v, floor)))));
      ctx.stroke();
      line(ctx, px0, sea, px0 + pw, sea, INK, 1, [2, 2]);
      label(ctx, "sea level  y = 0", px0 + pw, sea - 5, { align: "right", size: 10, color: INK });
      label(ctx, `peak ${max.toFixed(0)} m`, px0, top - 4, { color: INK, size: 11, weight: 600 });
    },
    { aspect: 16 / 8 },
  );
  return (
    <>
      <FigureCanvas canvasRef={canvasRef} label="A shaded island height map and a cross-section through it showing beach, vegetation, cliffs and peaks above sea level." />
      <Key
        items={[
          { label: "beach", material: "sand" },
          { label: "vegetation", material: "veg" },
          { label: "rock and cliffs", material: "rock" },
          { label: "shallow / deep water", material: "water" },
        ]}
      />
      <Controls>
        <Slider label="Section" value={section} min={0.05} max={0.95} onChange={setSection} format={(v) => `${Math.round(v * 100)}%`} />
        <PillButton onClick={reseed}>New island</PillButton>
      </Controls>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Vegetation rules                                                  */
/* ------------------------------------------------------------------ */
type Plant = { x: number; z: number; kind: "palm" | "broadleaf" | "fern" | "grass" | "hanging" | "reject" };

/** Each plant kind is a shape, not a colour. */
function drawPlant(ctx: CanvasRenderingContext2D, kind: Plant["kind"], x: number, y: number) {
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  switch (kind) {
    case "palm":
      ctx.lineWidth = 1.4;
      for (let a = 0; a < 3; a++) {
        const r = (a * Math.PI) / 3;
        line(ctx, x - Math.cos(r) * 3.6, y - Math.sin(r) * 3.6, x + Math.cos(r) * 3.6, y + Math.sin(r) * 3.6, INK, 1.4);
      }
      break;
    case "broadleaf":
      dot(ctx, x, y, 2.7, INK);
      break;
    case "fern":
      dot(ctx, x, y, 2.4, CREAM, INK);
      break;
    case "grass":
      line(ctx, x - 1.5, y + 2.5, x - 1.5, y - 2.5, INK, 1.2);
      line(ctx, x + 1.5, y + 2.5, x + 1.5, y - 2.5, INK, 1.2);
      break;
    case "hanging":
      ctx.fillStyle = CREAM;
      ctx.fillRect(x - 4, y - 4, 8, 8);
      ctx.fillStyle = INK;
      ctx.fillRect(x - 3, y - 3, 6, 6);
      break;
    default:
      line(ctx, x - 1.6, y - 1.6, x + 1.6, y + 1.6, C.muted, 1);
      line(ctx, x - 1.6, y + 1.6, x + 1.6, y - 1.6, C.muted, 1);
  }
}

function scatterPlants(field: IslandField, seed: number) {
  const rand = mulberry32(seed * 397 + 3);
  const R = field.radius, reach = R * 0.79, target = Math.round(R * 10.1);
  const [ox, oy] = field.offset;
  const out: Plant[] = [];
  let placed = 0, hanging = 0;
  for (let attempt = 0; attempt < 7200 && placed < target; attempt++) {
    const x = range(rand, -reach, reach), z = range(rand, -reach, reach);
    const y = heightAt(field, x, z);
    if (y < 1.5 || y > R * 1.14) continue;
    const dx = heightAt(field, x + 0.5, z) - heightAt(field, x - 0.5, z);
    const dz = heightAt(field, x, z + 0.5) - heightAt(field, x, z - 0.5);
    const slope = (Math.atan(Math.hypot(dx, dz)) * 180) / Math.PI;
    const moisture = perlin(ox + x * 0.115, oy + z * 0.115);
    if (slope > 44) {
      if (hanging >= 30 || slope > 73 || moisture < 0.56 || y < 5 || rand() > 0.17) {
        if (out.length < 900 && attempt % 3 === 0) out.push({ x, z, kind: "reject" });
        continue;
      }
      out.push({ x, z, kind: "hanging" });
      hanging++;
      placed++;
      continue;
    }
    const low = Math.min(heightAt(field, x + 5, z), heightAt(field, x - 5, z), heightAt(field, x, z + 5), heightAt(field, x, z - 5));
    const coastal = y < 6 && low < 0.65;
    const inland = !coastal && y >= 2.2;
    const rel = y / R;
    const grove = perlin(ox - 61 + x * 0.21, oy + z * 0.21);
    const plateau = inland && rel > 0.25 && rel < 1.02 && slope < 24 && moisture > 0.48;
    const palms = coastal && slope < 27 ? 2.5 : plateau ? 1.7 * grove : 0;
    const broad =
      (inland && (rel < 0.54 || plateau) && slope < 30 ? 3.3 * clamp((moisture - 0.38) / 0.34) : 0) +
      (inland && (rel < 0.82 || plateau) && slope < 36 ? lerp(2.4, 4.1, grove) * clamp((moisture - 0.39) / 0.37) : 0);
    const ferns =
      (inland && slope < 40 ? 2.2 * clamp((moisture - 0.36) / 0.32) : 0) +
      (slope < 44 && (!coastal || y > 2.5) ? lerp(1.1, 2.3, grove) * clamp((moisture - 0.2) / 0.35) : 0);
    const grass = slope < 26 && (coastal || moisture < 0.46) ? 0.85 : 0;
    const total = palms + broad + ferns + grass;
    if (range(rand, 0, lerp(2.15, 0.4, grove)) >= total) {
      if (out.length < 900 && attempt % 2 === 0) out.push({ x, z, kind: "reject" });
      continue;
    }
    let c = range(rand, 0, total);
    const kind: Plant["kind"] = (c -= palms) < 0 ? "palm" : (c -= broad) < 0 ? "broadleaf" : (c -= ferns) < 0 ? "fern" : "grass";
    out.push({ x, z, kind });
    placed++;
  }
  return out;
}

export function Vegetation() {
  const [seed, reseed] = useSeed(4);
  const [showMoisture, setShowMoisture] = useState(false);
  const { field, info } = useIsland(seed);
  const plants = useMemo(() => scatterPlants(field, seed), [field, seed]);
  const cache = useImageCache();
  const { canvasRef } = useCanvas(
    (ctx, w, h) => {
      const size = h - 8, x0 = (w - size) / 2, y0 = 4;
      const dpr = dprNow(), px = Math.round(size * dpr);
      const R = field.radius;
      const [ox, oy] = field.offset;
      // keep the land quiet so the plant symbols read: only rock and sand keep their texture
      const img = cache(`${seed}-${px}-${showMoisture}`, () =>
        islandMap(field, info, px, dpr, (m, u, v) => {
          if (m !== "veg") return m;
          if (!showMoisture) return "plain";
          const x = u * 2 * R - R, z = (1 - v) * 2 * R - R;
          return perlin(ox + x * 0.115, oy + z * 0.115) > 0.52 ? "dots" : "plain";
        }),
      );
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, x0, y0, size, size);
      const X = (x: number) => x0 + ((x + R) / (2 * R)) * size;
      const Y = (z: number) => y0 + size - ((z + R) / (2 * R)) * size;
      for (const p of plants) if (p.kind === "reject") drawPlant(ctx, "reject", X(p.x), Y(p.z));
      for (const p of plants) if (p.kind !== "reject") drawPlant(ctx, p.kind, X(p.x), Y(p.z));
      const counts = plants.reduce<Record<string, number>>((m, p) => ((m[p.kind] = (m[p.kind] || 0) + 1), m), {});
      label(ctx, `${plants.length - (counts.reject || 0)} plants`, w - 8, 18, { align: "right", color: INK, size: 13, weight: 600 });
    },
    { aspect: 16 / 10 },
  );
  return (
    <>
      <FigureCanvas canvasRef={canvasRef} label="An island map scattered with plant symbols chosen by height, slope and moisture rules, with rejected candidate spots marked." />
      <Key
        items={[
          { label: "palms (coast)", glyph: "✳" },
          { label: "banana & monstera", dot: "fill" },
          { label: "ferns & shrubs", dot: "ring" },
          { label: "grasses (dry)", glyph: "‖" },
          { label: "hanging on cliffs", dot: "square" },
          { label: "rejected spot", dot: "cross" },
          { label: showMoisture ? "damp ground (moisture > 0.52)" : "rock", material: showMoisture ? "dots" : "rock" },
        ]}
      />
      <Controls>
        <PillButton pressed={showMoisture} onClick={() => setShowMoisture(!showMoisture)}>
          Show moisture map
        </PillButton>
        <PillButton onClick={reseed}>New island</PillButton>
      </Controls>
    </>
  );
}
