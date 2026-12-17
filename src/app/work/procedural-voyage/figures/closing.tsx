"use client";

import { useMemo, useRef, useState } from "react";
import { C, CREAM, INK, TAU, clamp, dprNow, duotoneImage, label, lerp, mulberry32, range, smoothstep, useCanvas, type Material } from "../lib";
import { FigureCanvas } from "../ui";
import { buildIsland, heightAt, hillshade } from "./islandGen";

const RES = 300;
const EXTENT = 300; // world units from center to edge (worldRadius 240 + 60)

type World = { heights: Float32Array; shade: Float32Array; shallow: Float32Array; proj: Float32Array; count: number };

function buildWorld(seed: number): World | null {
  if (typeof document === "undefined") return null;
  const rand = mulberry32(seed);
  const placed: { x: number; z: number; r: number; rot: number; f: ReturnType<typeof buildIsland> }[] = [];
  for (let n = 0; n < 16; n++) {
    const radius = range(rand, 19, 39);
    for (let a = 0; a < 260; a++) {
      const angle = range(rand, 0, TAU);
      const d = lerp(58, 240, Math.sqrt(rand()));
      const x = Math.sin(angle) * d, z = Math.cos(angle) * d;
      if (!placed.every((o) => (x - o.x) ** 2 + (z - o.z) ** 2 > (radius + o.r + 9) ** 2)) continue;
      placed.push({ x, z, r: radius, rot: range(rand, 0, TAU), f: buildIsland(seed * 31 + n, 64, radius) });
      break;
    }
  }
  const heights = new Float32Array(RES * RES).fill(-7);
  const shade = new Float32Array(RES * RES).fill(1);
  const cell = (2 * EXTENT) / RES;
  for (const isl of placed) {
    const reach = isl.r * Math.SQRT2;
    const cos = Math.cos(-isl.rot), sin = Math.sin(-isl.rot);
    const x0 = Math.max(0, Math.floor((isl.x + EXTENT - reach) / cell)), x1 = Math.min(RES - 1, Math.ceil((isl.x + EXTENT + reach) / cell));
    const z0 = Math.max(0, Math.floor((isl.z + EXTENT - reach) / cell)), z1 = Math.min(RES - 1, Math.ceil((isl.z + EXTENT + reach) / cell));
    for (let z = z0; z <= z1; z++)
      for (let x = x0; x <= x1; x++) {
        const wx = (x + 0.5) * cell - EXTENT - isl.x, wz = (z + 0.5) * cell - EXTENT - isl.z;
        const lx = wx * cos - wz * sin, lz = wx * sin + wz * cos;
        const hgt = heightAt(isl.f, lx, lz);
        const i = z * RES + x;
        if (hgt > heights[i]) {
          heights[i] = hgt;
          const gx = Math.round(((lx / isl.r + 1) / 2) * isl.f.n), gz = Math.round(((lz / isl.r + 1) / 2) * isl.f.n);
          shade[i] = gx >= 0 && gz >= 0 && gx <= isl.f.n && gz <= isl.f.n ? hillshade(isl.f, gz * (isl.f.n + 1) + gx) : 1;
        }
      }
  }
  // distance to shore with a cheap two-pass chamfer transform, then the shelf
  const dist = new Float32Array(RES * RES);
  for (let i = 0; i < dist.length; i++) dist[i] = heights[i] > 0 ? 0 : 1e9;
  const D = cell, D2 = cell * Math.SQRT2;
  for (let z = 0; z < RES; z++)
    for (let x = 0; x < RES; x++) {
      const i = z * RES + x;
      if (x > 0) dist[i] = Math.min(dist[i], dist[i - 1] + D);
      if (z > 0) dist[i] = Math.min(dist[i], dist[i - RES] + D);
      if (x > 0 && z > 0) dist[i] = Math.min(dist[i], dist[i - RES - 1] + D2);
      if (x < RES - 1 && z > 0) dist[i] = Math.min(dist[i], dist[i - RES + 1] + D2);
    }
  for (let z = RES - 1; z >= 0; z--)
    for (let x = RES - 1; x >= 0; x--) {
      const i = z * RES + x;
      if (x < RES - 1) dist[i] = Math.min(dist[i], dist[i + 1] + D);
      if (z < RES - 1) dist[i] = Math.min(dist[i], dist[i + RES] + D);
      if (x < RES - 1 && z < RES - 1) dist[i] = Math.min(dist[i], dist[i + RES + 1] + D2);
      if (x > 0 && z < RES - 1) dist[i] = Math.min(dist[i], dist[i + RES - 1] + D2);
    }
  const shallow = new Float32Array(RES * RES);
  const proj = new Float32Array(RES * RES);
  for (let z = 0; z < RES; z++)
    for (let x = 0; x < RES; x++) {
      const i = z * RES + x;
      const d = dist[i];
      const wx = (x + 0.5) * cell - EXTENT, wz = (z + 0.5) * cell - EXTENT;
      proj[i] = wx * 0.3403 + wz * 0.9403;
      if (heights[i] <= 0) heights[i] = Math.max(heights[i], -1 - 2.2 * smoothstep(0, 30, d) - 3.8 * smoothstep(30, 50, d));
      shallow[i] = heights[i] > 0 ? -1 : 1 - smoothstep(0.8, 4.5, -heights[i]);
    }
  return { heights, shade, shallow, proj, count: placed.length };
}

type Cam = { x: number; z: number; heading: number };
const START: Cam = { x: 0, z: -30, heading: 0 };
const KEYS = ["w", "a", "s", "d", "q", "e"] as const;
type Key = (typeof KEYS)[number];

/** VoyageCamera.Update, ported: turn about the up axis, then move on the horizontal plane. */
function stepCamera(cam: Cam, down: Record<Key, boolean>, dt: number) {
  const speed = 18, turnSpeed = 90;
  const turn = (down.e ? 1 : 0) - (down.q ? 1 : 0);
  const x = (down.d ? 1 : 0) - (down.a ? 1 : 0);
  const z = (down.w ? 1 : 0) - (down.s ? 1 : 0);
  cam.heading += turn * turnSpeed * dt;
  const h = (cam.heading * Math.PI) / 180;
  const fx = Math.sin(h), fz = Math.cos(h); // forward, projected on the plane
  const rx = fz, rz = -fx; // Vector3.Cross(Vector3.up, forward)
  let dx = fx * z + rx * x, dz = fz * z + rz * x;
  const len = Math.hypot(dx, dz);
  if (len > 1) { dx /= len; dz /= len; } // ClampMagnitude(direction, 1)
  cam.x += dx * speed * dt;
  cam.z += dz * speed * dt;
  return len > 0 || turn !== 0;
}

function Keycap({ k, label, down, onPress }: { k: string; label?: string; down: boolean; onPress: (v: boolean) => void }) {
  return (
    <button
      type="button"
      aria-label={label ?? k.toUpperCase()}
      aria-pressed={down}
      onPointerDown={(e) => { e.preventDefault(); onPress(true); }}
      onPointerUp={() => onPress(false)}
      onPointerLeave={() => onPress(false)}
      onPointerCancel={() => onPress(false)}
      className={`flex size-10 select-none flex-col items-center justify-center rounded-md border-2 text-[14px] font-semibold transition-colors ${
        down ? "border-[#f2ede7] bg-[#04081c] text-[#f2ede7]" : "border-[#f2ede7] bg-[#f2ede7] text-[#04081c]"
      }`}
    >
      {k.toUpperCase()}
    </button>
  );
}

/** The world map as ink-on-cream textures, at screen resolution. */
function worldImage(world: World, px: number, dpr: number) {
  const at = (arr: Float32Array, u: number, v: number) => {
    const gx = u * RES - 0.5, gz = (1 - v) * RES - 0.5;
    const x0 = clamp(Math.floor(gx), 0, RES - 2), z0 = clamp(Math.floor(gz), 0, RES - 2);
    const fx = clamp(gx - x0), fz = clamp(gz - z0);
    const a = z0 * RES + x0, b = a + RES;
    return lerp(lerp(arr[a], arr[a + 1], fx), lerp(arr[b], arr[b + 1], fx), fz);
  };
  return duotoneImage(px, dpr, (u, v) => {
    if (Math.hypot(u - 0.5, v - 0.5) > 0.5) return { m: "plain" };
    const h = at(world.heights, u, v);
    if (Math.abs(h) < 0.25) return { m: "plain", edge: true };
    if (h < 0) return { m: h < -4 ? "deep" : h < -1.5 ? "water" : "shallow" };
    const m: Material = h < 1.4 ? "sand" : h < 22 ? "veg" : "rock";
    return { m, shade: at(world.shade, u, v) };
  });
}

export function ControlsMap() {
  const [seed, setSeed] = useState(2026);
  const [night, setNight] = useState(false);
  const [sunAngle, setSunAngle] = useState(40);
  const [sunHeight, setSunHeight] = useState(24);
  const [pressed, setPressed] = useState<Record<Key, boolean>>({ w: false, a: false, s: false, d: false, q: false, e: false });
  const [flash, setFlash] = useState(false);
  const downRef = useRef(pressed);
  downRef.current = pressed;
  const camRef = useRef<Cam>({ ...START });
  const trailRef = useRef<[number, number][]>([]);
  const lastRef = useRef(0);
  const world = useMemo(() => buildWorld(seed), [seed]);
  const baseRef = useRef<{ key: string; img: HTMLCanvasElement } | null>(null);
  const overlay = useMemo(() => {
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas");
    c.width = RES;
    c.height = RES;
    return { c, ctx: c.getContext("2d")!, img: c.getContext("2d")!.createImageData(RES, RES) };
  }, []);

  const resetView = () => {
    camRef.current = { ...START };
    trailRef.current = [];
    setFlash(true);
    window.setTimeout(() => setFlash(false), 180);
  };
  const press = (k: Key, v: boolean) => setPressed((p) => (p[k] === v ? p : { ...p, [k]: v }));

  const onKey = (e: React.KeyboardEvent, v: boolean) => {
    const k = e.key.toLowerCase();
    if (k === "r" && v) {
      e.preventDefault();
      resetView();
      return;
    }
    if ((KEYS as readonly string[]).includes(k)) {
      e.preventDefault();
      press(k as Key, v);
    }
  };

  const { canvasRef } = useCanvas(
    (ctx, w, h, t) => {
      if (!world || !overlay) return;
      const dt = clamp(t - lastRef.current, 0, 0.05);
      lastRef.current = t;
      const cam = camRef.current;
      if (stepCamera(cam, downRef.current, dt)) {
        const tr = trailRef.current;
        const last = tr[tr.length - 1];
        if (!last || Math.hypot(last[0] - cam.x, last[1] - cam.z) > 2) tr.push([cam.x, cam.z]);
        if (tr.length > 400) tr.shift();
      }
      const size = Math.min(w, h) - 8;
      const x0 = (w - size) / 2, y0 = 4;
      const sc = size / (2 * EXTENT);
      const X = (x: number) => x0 + size / 2 + x * sc, Y = (z: number) => y0 + size / 2 - z * sc;
      ctx.save();
      ctx.beginPath();
      ctx.arc(x0 + size / 2, y0 + size / 2, size / 2, 0, TAU);
      ctx.clip();
      const dpr = dprNow(), px = Math.round(size * dpr), key = `${seed}-${px}`;
      if (baseRef.current?.key !== key) baseRef.current = { key, img: worldImage(world, px, dpr) };
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(baseRef.current.img, x0, y0, size, size);
      ctx.imageSmoothingEnabled = true;
      const data = overlay.img.data;
      const w1 = TAU / 8, w2 = TAU / 8.9, c = 7.985;
      for (let z = 0; z < RES; z++)
        for (let x = 0; x < RES; x++) {
          const i = z * RES + x;
          const o = ((RES - 1 - z) * RES + x) * 4;
          const sh = world.shallow[i];
          if (sh < 0) {
            data[o + 3] = 0;
            continue;
          }
          const s = world.proj[i];
          const e = 0.62 * Math.sin(w1 * (s / c - t)) + 0.38 * Math.sin(w2 * (s / c - t) + 1.3);
          const a = Math.pow(clamp(e), 6) * (0.22 + 0.78 * sh * sh);
          data[o] = 242;
          data[o + 1] = 237;
          data[o + 2] = 231;
          data[o + 3] = Math.min(255, a * 300);
        }
      overlay.ctx.putImageData(overlay.img, 0, 0);
      ctx.drawImage(overlay.c, x0, y0, size, size);
      // night: the moonlit palette from UpdateLighting
      if (night) {
        ctx.fillStyle = "rgba(4,8,28,0.5)";
        ctx.fillRect(x0, y0, size, size);
      }
      // spawn ring
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = INK;
      ctx.fillStyle = "rgba(242,237,231,0.6)";
      ctx.beginPath();
      ctx.arc(X(0), Y(0), 58 * sc, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(X(0), Y(0), 58 * sc, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      // trail
      const tr = trailRef.current;
      if (tr.length > 1) {
        for (const [col, wd, dash] of [[CREAM, 5, []], [INK, 2, [4, 3]]] as const) {
          ctx.strokeStyle = col;
          ctx.lineWidth = wd;
          ctx.setLineDash([...dash]);
          ctx.beginPath();
          tr.forEach(([x, z], i) => (i ? ctx.lineTo(X(x), Y(z)) : ctx.moveTo(X(x), Y(z))));
          ctx.lineTo(X(cam.x), Y(cam.z));
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }
      // view cone + camera
      const hd = (cam.heading * Math.PI) / 180;
      const cone = 90, half = (30 * Math.PI) / 180;
      ctx.fillStyle = "rgba(242,237,231,0.7)";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(X(cam.x), Y(cam.z));
      ctx.lineTo(X(cam.x + Math.sin(hd - half) * cone), Y(cam.z + Math.cos(hd - half) * cone));
      ctx.lineTo(X(cam.x + Math.sin(hd + half) * cone), Y(cam.z + Math.cos(hd + half) * cone));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.save();
      ctx.translate(X(cam.x), Y(cam.z));
      ctx.rotate(hd);
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(6.5, 7);
      ctx.lineTo(0, 3.5);
      ctx.lineTo(-6.5, 7);
      ctx.closePath();
      ctx.fillStyle = INK;
      ctx.fill();
      ctx.strokeStyle = CREAM;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
      if (flash) {
        ctx.fillStyle = "rgba(242,237,231,0.6)";
        ctx.fillRect(x0, y0, size, size);
      }
      ctx.restore();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x0 + size / 2, y0 + size / 2, size / 2, 0, TAU);
      ctx.stroke();
      // sun / moon (sky colours are the one place colour is allowed) on the rim: the light travels toward sunAngle, so it sits opposite
      const az = ((sunAngle + 180) * Math.PI) / 180;
      const rimR = size / 2 + 2 - 10 * (sunHeight / 85);
      const sx = x0 + size / 2 + Math.sin(az) * rimR, sy = y0 + size / 2 - Math.cos(az) * rimR;
      ctx.fillStyle = night ? "#cfd8ef" : "#e9b949";
      ctx.beginPath();
      ctx.arc(sx, sy, 7, 0, TAU);
      ctx.fill();
      label(ctx, `seed ${seed}`, 8, 18, { color: C.ink, size: 13, weight: 600 });
      label(ctx, `${world.count} islands`, 8, 36, { size: 12 });
      label(ctx, `x ${cam.x.toFixed(0)}  z ${cam.z.toFixed(0)}  heading ${(((cam.heading % 360) + 360) % 360).toFixed(0)}°`, 8, h - 8, { size: 11, color: C.ink });
    },
    { animate: true, aspect: 1 },
  );

  return (
    <div className="grid gap-4 rounded-lg border border-[#cfbdb5] bg-[#f7f3ee] p-3 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <div
        tabIndex={0}
        role="application"
        aria-label="Archipelago map. Focus it, then use W A S D to move, Q and E to turn, R to reset."
        onKeyDown={(e) => onKey(e, true)}
        onKeyUp={(e) => onKey(e, false)}
        onBlur={() => setPressed({ w: false, a: false, s: false, d: false, q: false, e: false })}
        className="group relative rounded-md outline-none focus-visible:ring-2 focus-visible:ring-[#04081c]"
      >
        <FigureCanvas canvasRef={canvasRef} label="Top-down map of the archipelago with a red camera marker you can drive, swell crests and the sun's direction." />
        <span className="pointer-events-none absolute right-2 top-2 rounded-full bg-[#04081c]/75 px-2.5 py-1 text-[11px] text-[#f2ede7] opacity-100 transition-opacity group-focus:opacity-0">
          Click the map, then use the keys
        </span>
      </div>

      {/* a copy of the Unity on-screen panel (PrototypeWorld.OnGUI) */}
      <div className="flex flex-col gap-4 rounded-md bg-[#04081c] p-4 text-[#f2ede7]">
        <div>
          <p className="font-[Maragsa,Georgia,serif] text-[18px] tracking-wide text-[#f2ede7]">Procedural Voyage</p>
          <p className="text-[12px] text-white/60">Seed {seed}</p>
        </div>
        <div>
          <p className="mb-2 text-[11px] uppercase tracking-[0.15em] text-white/50">Camera</p>
          <div className="flex items-end gap-4">
            <div className="grid grid-cols-3 gap-1.5">
              <Keycap k="q" label="Q, turn left" down={pressed.q} onPress={(v) => press("q", v)} />
              <Keycap k="w" label="W, forward" down={pressed.w} onPress={(v) => press("w", v)} />
              <Keycap k="e" label="E, turn right" down={pressed.e} onPress={(v) => press("e", v)} />
              <Keycap k="a" label="A, left" down={pressed.a} onPress={(v) => press("a", v)} />
              <Keycap k="s" label="S, back" down={pressed.s} onPress={(v) => press("s", v)} />
              <Keycap k="d" label="D, right" down={pressed.d} onPress={(v) => press("d", v)} />
            </div>
            <button
              type="button"
              onClick={resetView}
              className="flex size-10 items-center justify-center rounded-md border-2 border-[#f2ede7] bg-[#f2ede7] text-[14px] font-semibold text-[#04081c] hover:bg-[#04081c] hover:text-[#f2ede7]"
              aria-label="R, reset view"
            >
              R
            </button>
          </div>
          <p className="mt-2 text-[11.5px] leading-snug text-white/55">WASD move · Q/E turn · R reset. Hold the keys here or on your keyboard.</p>
        </div>
        <div>
          <p className="mb-2 text-[11px] uppercase tracking-[0.15em] text-white/50">Light</p>
          <div className="flex gap-2">
            {[false, true].map((n) => (
              <button
                key={String(n)}
                type="button"
                aria-pressed={night === n}
                onClick={() => {
                  setNight(n);
                  if (n && !night) setSunHeight(26);
                }}
                className={`h-8 flex-1 rounded-md text-[13px] font-medium transition-colors ${night === n ? "bg-[#f2ede7] text-[#04081c]" : "border border-[#f2ede7]/40 text-[#f2ede7]/80 hover:border-[#f2ede7]"}`}
              >
                {n ? "Night" : "Day"}
              </button>
            ))}
          </div>
          <label className="mt-3 flex justify-between text-[12px] text-white/70">
            <span>{night ? "Moon" : "Sun"} direction</span>
            <span className="tabular-nums">{sunAngle.toFixed(0)}°</span>
          </label>
          <input type="range" min={0} max={360} value={sunAngle} onChange={(e) => setSunAngle(+e.target.value)} className="voyage-range voyage-range-duo" aria-label="Sun direction" />
          <label className="mt-2 flex justify-between text-[12px] text-white/70">
            <span>Elevation</span>
            <span className="tabular-nums">{sunHeight.toFixed(0)}°</span>
          </label>
          <input type="range" min={5} max={85} value={sunHeight} onChange={(e) => setSunHeight(+e.target.value)} className="voyage-range voyage-range-duo" aria-label="Sun elevation" />
        </div>
        <button
          type="button"
          onClick={() => {
            setSeed((s) => (s * 48271 + 7) % 99991);
            resetView();
          }}
          className="mt-auto h-10 rounded-md border-2 border-[#f2ede7] text-[14px] font-semibold text-[#f2ede7] transition-colors hover:bg-[#f2ede7] hover:text-[#04081c]"
        >
          Reload islands
        </button>
      </div>
    </div>
  );
}
