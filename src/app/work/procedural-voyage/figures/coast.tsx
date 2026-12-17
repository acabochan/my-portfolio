"use client";

import { useMemo, useRef, useState } from "react";
import { C, TAU, clamp, dot, label, lerp, line, mulberry32, path, perlin, smoothstep, useCanvas } from "../lib";
import { CREAM, INK, fillMaterial, texture } from "../lib";
import { Controls, FigureCanvas, PillButton, Slider } from "../ui";
import { Key, type KeyItem } from "./key";

/* ------------------------------------------------------------------ */
/* Seabed profile: AddShelf in one dimension                            */
/* ------------------------------------------------------------------ */
const S = (a: number, b: number, v: number) => smoothstep(a, b, v);

/** Signed distance d from shore (positive offshore). Island terrain onshore. */
function islandProfile(d: number, cliff: boolean) {
  if (d <= 0) {
    const x = -d;
    return cliff ? (x < 3 ? 0.4 + x * 0.5 : 2 + 9 * S(3, 6, x)) : Math.min(5, 0.12 * x + 0.004 * x * x);
  }
  // the island mesh's own shelf drops quickly to the -7 m sea floor
  return Math.max(-7, -2.2 * S(0, 6, d) - 7 * S(4, 14, d));
}
function shelfFloor(d: number, x: number) {
  const bars = perlin(x * 0.045 + 13.1, 0.37) + 0.5 * perlin(x * 0.13 + 3.3, 0.91) - 0.75;
  let floor = -1 - 2.2 * S(0, 30, d) - 3.8 * S(30, 50, d);
  floor += 0.8 * bars * S(6, 12, d) * (1 - S(30, 46, d));
  return Math.min(-0.15, floor);
}
export function bedAt(d: number, x: number, cliff: boolean, withShelf = true) {
  const base = islandProfile(d, cliff);
  if (d <= 0 || !withShelf) return base;
  return Math.max(base, shelfFloor(d, x));
}

export function Seabed() {
  const [withShelf, setWithShelf] = useState(true);
  const { canvasRef } = useCanvas(
    (ctx, w, h) => {
      const D0 = -12, D1 = 70, pad = 34;
      const X = (d: number) => pad + ((D1 - d) / (D1 - D0)) * (w - pad - 10); // shore on the right
      const Y = (y: number) => h * 0.3 - y * (h / 13);
      // water
      ctx.beginPath();
      ctx.rect(X(D1), Y(0), X(0) - X(D1), Y(-7.5) - Y(0));
      fillMaterial(ctx, "water");
      const orig: [number, number][] = [], shelf: [number, number][] = [];
      for (let i = 0; i <= 400; i++) {
        const d = D1 - (i / 400) * (D1 - D0);
        orig.push([X(d), Y(bedAt(d, d, false, false))]);
        shelf.push([X(d), Y(bedAt(d, d, false, withShelf))]);
      }
      ctx.beginPath();
      ctx.moveTo(shelf[0][0], h);
      shelf.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.lineTo(w - 10, h);
      ctx.closePath();
      fillMaterial(ctx, "sand");
      path(ctx, orig, INK, 1.4, [5, 4]);
      path(ctx, shelf, C.ink, 1.8);
      line(ctx, X(D1), Y(0), w - 10, Y(0), INK, 1.5);
      label(ctx, "still water  y = 0", X(D1) + 2, Y(0) - 6, { color: INK, size: 10 });
      for (const d of [0, 10, 20, 30, 40, 50]) {
        line(ctx, X(d), h - 22, X(d), h - 18, C.muted);
        label(ctx, d === 0 ? "shore" : `${d} m`, X(d), h - 6, { align: "center", size: 10 });
      }
      if (withShelf) {
        label(ctx, "sand bars", X(18), Y(-1.2) + 34, { align: "center", color: INK, size: 11, weight: 700 });
        label(ctx, "−1 → −3.2 m over 30 m", X(15), Y(-4) + 4, { align: "center", size: 10 });
        label(ctx, "→ −7 m by 50 m", X(48), Y(-6.2), { align: "center", size: 10 });
      }
      label(ctx, "island mesh", X(-6), Y(3) - 6, { align: "center", size: 10, color: C.ink });
    },
    { aspect: 16 / 8 },
  );
  return (
    <>
      <FigureCanvas canvasRef={canvasRef} label="Cross-section of the seabed offshore of an island, comparing the steep original drop with the added shallow shelf and sand bars." />
      <Key items={[{ label: "island mesh only", line: "dash", width: 1.5 }, { label: "simulation height map", line: "solid" }, { label: "seabed", material: "sand" }, { label: "water", material: "water" }]} />
      <Controls>
        <PillButton pressed={withShelf} onClick={() => setWithShelf(!withShelf)}>AddShelf</PillButton>
      </Controls>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Zones: where the open ocean hands over to the coastal grid           */
/* ------------------------------------------------------------------ */
export function Zones() {
  const { canvasRef } = useCanvas(
    (ctx, w, h, t) => {
      const D1 = 80, pad = 30;
      const X = (d: number) => pad + ((D1 - d) / D1) * (w - pad - 10);
      const top = h * 0.34, bottom = h * 0.78;
      const Y = (v: number) => bottom - v * (bottom - top);
      const band = (a: number, b: number, color: string | CanvasPattern, name: string) => {
        ctx.fillStyle = color;
        ctx.fillRect(X(b), top - 26, X(a) - X(b), bottom - top + 26);
        label(ctx, name, (X(a) + X(b)) / 2, top - 12, { align: "center", size: 11, color: C.ink, weight: 600 });
      };
      band(0, 40, texture(ctx, "shallow"), "free: shallow-water solver");
      band(40, 62, texture(ctx, "belt"), "relaxation belt");
      band(62, 80, texture(ctx, "dots"), "prescribed");
      const solver: [number, number][] = [], mesh: [number, number][] = [];
      for (let i = 0; i <= 300; i++) {
        const d = (i / 300) * D1;
        solver.push([X(d), Y(smoothstep(40, 62, d))]);
        mesh.push([X(d), Y(smoothstep(44, 60, d))]);
      }
      path(ctx, solver, CREAM, 6);
      path(ctx, solver, INK, 2.4);
      path(ctx, mesh, CREAM, 5);
      path(ctx, mesh, INK, 2, [6, 4]);
      line(ctx, pad, bottom, w - 10, bottom, C.line);
      label(ctx, "1", pad - 6, Y(1) + 4, { align: "right", size: 10 });
      label(ctx, "0", pad - 6, Y(0) + 4, { align: "right", size: 10 });
      for (const d of [0, 20, 40, 62, 80]) {
        line(ctx, X(d), bottom, X(d), bottom + 4, C.muted);
        label(ctx, `${d}`, X(d), bottom + 15, { align: "center", size: 10 });
      }
      label(ctx, "44", X(44), Y(0) - 6, { align: "center", size: 10, color: C.ink });
      label(ctx, "60", X(60) + 8, Y(1) + 14, { align: "left", size: 10, color: C.ink });
      label(ctx, "← shore", w - 12, bottom + 15, { align: "right", size: 10 });
      // a crest crossing the zones
      const sx = (t * 7.985) % 100;
      const d = D1 + 10 - sx;
      if (d > 0 && d < D1) {
        const xx = X(d);
        line(ctx, xx, top - 30, xx, h - 6, INK, 1, [1, 3]);
        const owner = d >= 62 ? "FFT + swell set the height" : d >= 40 ? `blend toward the ocean: ${Math.round(smoothstep(40, 62, d) * 100)}%` : "solver moves the water freely";
        label(ctx, owner, clamp(xx, 120, w - 120), h - 8, { align: "center", size: 11, color: C.ink });
        dot(ctx, xx, Y(smoothstep(40, 62, d)), 4.5, CREAM, INK);
      }
    },
    { animate: true, aspect: 16 / 8 },
  );
  return (
    <>
      <FigureCanvas canvasRef={canvasRef} label="Graph of distance from shore showing the free solver zone, the relaxation belt from 40 to 62 metres, and the visible mesh blend from 44 to 60 metres." />
      <Key
        items={[
          { label: "solver pulled toward ocean: smoothstep(40, 62)", line: "solid", width: 2.5 },
          { label: "visible open-ocean waves: smoothstep(44, 60)", line: "dash" },
          { label: "free", material: "shallow" },
          { label: "belt", material: "belt" },
          { label: "prescribed", material: "dots" },
        ]}
      />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* A 1D port of CoastalWater.compute                                    */
/* ------------------------------------------------------------------ */
const N = 300, DX = 0.4, DT = 0.02, SHORE = 105 * 1, FREE = 40, BELT = 62;

type Sim = {
  bed: Float32Array; dist: Float32Array; eta: Float32Array; q: Float32Array; foam: Float32Array; brk: Float32Array; vis: Float32Array;
  impact: Float32Array; bore: Float32Array; depthLim: Float32Array; vel: Float32Array; time: number;
};

function makeSim(cliff: boolean): Sim {
  const bed = new Float32Array(N), dist = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const x = i * DX;
    const d = SHORE - x;
    dist[i] = d;
    bed[i] = bedAt(d, x, cliff);
  }
  const sim: Sim = {
    bed, dist, eta: new Float32Array(N), q: new Float32Array(N), foam: new Float32Array(N), brk: new Float32Array(N), vis: new Float32Array(N),
    impact: new Float32Array(N), bore: new Float32Array(N), depthLim: new Float32Array(N), vel: new Float32Array(N), time: 0,
  };
  for (let i = 0; i < N; i++) sim.eta[i] = Math.max(0, bed[i]);
  return sim;
}

function swell1D(x: number, time: number, amp: number) {
  const w1 = TAU / 8, w2 = TAU / 8.9, c = 7.985;
  const e = 0.62 * Math.sin(w1 * (x / c - time)) + 0.38 * Math.sin(w2 * (x / c - time) + 1.3);
  return amp * (e + 0.28 * (e * e - 0.3));
}

function discharge(q: number, a: number, b: number, za: number, zb: number) {
  const h = Math.max(0, Math.max(a, b) - Math.max(za, zb));
  const drag = 0.08 + (0.055 * Math.abs(q)) / Math.max(0.012, h * h);
  q = (q + 9.81 * h * (a - b) * (DT / DX)) / (1 + drag * DT);
  const donor = Math.max(0, q > 0 ? a - za : b - zb);
  const limit = Math.min(4.5 * h, (0.249 * donor * DX) / DT);
  const dry = 0.003 + 0.001 * Math.max(Math.abs(za), Math.abs(zb));
  return h < dry ? 0 : clamp(q, -limit, limit);
}

function step(s: Sim, amp: number) {
  const { bed, dist, eta, q } = s;
  s.time += DT;
  // Flux: one face per cell, between i and i+1
  const qn = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    if (dist[i] >= BELT + 1 || i === N - 1) continue;
    qn[i] = discharge(q[i], eta[i], eta[i + 1], bed[i], bed[i + 1]);
  }
  // Integrate
  const etaN = new Float32Array(N), foamN = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const d = dist[i];
    if (d >= BELT) {
      etaN[i] = swell1D(i * DX, s.time, amp);
      qn[i] = 0;
      s.brk[i] = s.vis[i] = s.impact[i] = s.bore[i] = s.depthLim[i] = 0;
      continue;
    }
    if (bed[i] > 2.6) {
      etaN[i] = bed[i];
      qn[i] = 0;
      continue;
    }
    const back = i > 0 ? qn[i - 1] : 0;
    const rise = (back - qn[i]) / DX;
    let e = eta[i] + rise * DT;
    const blend = smoothstep(FREE, BELT, d);
    if (blend > 0) {
      const target = swell1D(i * DX, s.time, amp);
      e = lerp(e, target, 1 - Math.exp(-DT * 9 * blend));
      qn[i] *= Math.exp(-DT * 3 * blend);
    }
    e = Math.max(bed[i], clamp(e, -2.5, 2.5));
    etaN[i] = e;
    const depth = e - bed[i];
    let vel = (0.5 * (qn[i] + back)) / Math.max(depth, 0.1);
    vel *= Math.min(1, 3.5 / Math.max(0.01, Math.abs(vel)));
    s.vel[i] = vel;
    // semi-Lagrangian foam advection: sample upstream
    const src = clamp(i - vel * (DT / DX), 0, N - 1);
    const i0 = Math.floor(src), f = src - i0;
    const history = lerp(s.foam[i0], s.foam[Math.min(N - 1, i0 + 1)], f);
    const bedSlope = (bed[Math.min(N - 1, i + 1)] - bed[Math.max(0, i - 1)]) / (2 * DX);
    const cliffFace = smoothstep(0.35, 1, Math.abs(bedSlope));
    const impact = smoothstep(0.3, 1.5, rise) * (1 - smoothstep(1.2, 4.8, depth)) * cliffFace;
    const wash = smoothstep(0.5, 1.4, Math.abs(vel)) * (1 - smoothstep(0.05, 0.3, depth));
    const front = smoothstep(0.22, 0.6, rise);
    const slope = (eta[Math.min(N - 1, i + 1)] - eta[Math.max(0, i - 1)]) / (2 * DX);
    const froude = Math.abs(vel) / Math.sqrt(9.81 * Math.max(depth, 0.05));
    const bore = smoothstep(0.42, 0.85, froude) * smoothstep(0.1, 0.3, Math.abs(slope)) * (1 - smoothstep(1.8, 3.2, depth)) * front;
    const zone = (1 - smoothstep(FREE - 8, FREE + 10, d)) * smoothstep(0.006, 0.075, depth);
    const still = -bed[i];
    const depthLimited = still > 0.05 ? smoothstep(0.5, 0.78, e / still) * (1 - smoothstep(2.6, 3.6, still)) * front : 0;
    const breaking = Math.max(impact, 0.5 * wash, bore, depthLimited) * zone;
    let fo = history * Math.exp(-DT * (0.45 + 0.6 * (1 - zone)));
    fo += (1 - fo) * (1 - Math.exp(-DT * 3.5 * breaking));
    if (depth <= 0.006) fo = history * Math.exp(-DT * 2);
    foamN[i] = fo;
    const prev = s.vis[i];
    const response = breaking > prev ? 0.055 : 0.16;
    s.vis[i] = lerp(breaking, prev, Math.exp(-DT / response));
    s.brk[i] = breaking;
    s.impact[i] = impact * zone;
    s.bore[i] = bore * zone;
    s.depthLim[i] = depthLimited * zone;
  }
  s.eta.set(etaN);
  s.q.set(qn);
  s.foam.set(foamN);
}

export type SimMode = "flow" | "break" | "foam";

export function ShallowWater({ mode }: { mode: SimMode }) {
  const [amp, setAmp] = useState(0.7);
  const [cliff, setCliff] = useState(false);
  const simRef = useRef<Sim | null>(null);
  const keyRef = useRef("");
  const ampRef = useRef(amp);
  ampRef.current = amp;
  const lastT = useRef(0);
  const { canvasRef } = useCanvas(
    (ctx, w, h, t) => {
      const key = String(cliff);
      if (!simRef.current || keyRef.current !== key) {
        simRef.current = makeSim(cliff);
        keyRef.current = key;
        for (let k = 0; k < 600; k++) step(simRef.current, ampRef.current);
      }
      const s = simRef.current;
      const elapsed = clamp(t - lastT.current, 0, 0.05);
      lastT.current = t;
      for (let k = 0; k < Math.round(elapsed / DT); k++) step(s, ampRef.current);

      const xMin = 18, xMax = 119.6;
      const X = (x: number) => ((x - xMin) / (xMax - xMin)) * w;
      const plotBottom = mode === "flow" ? h : h * 0.72;
      const Y = (y: number) => plotBottom * 0.36 - y * (plotBottom / 10);
      const i0 = Math.floor(xMin / DX);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, plotBottom);
      ctx.clip();
      // zones in the background
      const xb = SHORE - BELT, xf = SHORE - FREE;
      ctx.fillStyle = texture(ctx, "dots", true);
      ctx.fillRect(0, 0, X(xb), plotBottom);
      ctx.fillStyle = texture(ctx, "belt", true);
      ctx.fillRect(X(xb), 0, X(xf) - X(xb), plotBottom);
      line(ctx, X(xb), 0, X(xb), plotBottom, INK, 0.8, [2, 3]);
      line(ctx, X(xf), 0, X(xf), plotBottom, INK, 0.8, [2, 3]);
      label(ctx, "prescribed", 6, 14, { size: 10 });
      label(ctx, "belt", X(xb) + 6, 14, { size: 10 });
      label(ctx, "free", X(xf) + 6, 14, { size: 10 });
      // water
      ctx.beginPath();
      ctx.moveTo(X(i0 * DX), plotBottom);
      for (let i = i0; i < N; i++) ctx.lineTo(X(i * DX), Y(s.eta[i]));
      ctx.lineTo(w, plotBottom);
      ctx.closePath();
      fillMaterial(ctx, "water");
      // bed
      ctx.beginPath();
      ctx.moveTo(X(i0 * DX), plotBottom);
      for (let i = i0; i < N; i++) ctx.lineTo(X(i * DX), Y(s.bed[i]));
      ctx.lineTo(w, plotBottom);
      ctx.closePath();
      fillMaterial(ctx, cliff ? "rock" : "sand", 1.2);
      // surface line, colored by mode
      for (let i = i0; i < N - 1; i++) {
        const depth = s.eta[i] - s.bed[i];
        if (depth < 0.01) continue;
        const color = INK;
        let width = 1.5;
        if (mode === "break" && s.vis[i] > 0.04) width = 1.5 + 4 * clamp(s.vis[i] * 1.5);
        line(ctx, X(i * DX), Y(s.eta[i]), X((i + 1) * DX), Y(s.eta[i + 1]), color, width);
      }
      if (mode === "foam") {
        const r = mulberry32(7);
        for (let i = i0; i < N; i++) {
          const f = s.foam[i];
          if (f < 0.03 || s.eta[i] - s.bed[i] < 0.01) continue;
          const count = Math.round(f * 5);
          for (let k = 0; k < count; k++) dot(ctx, X(i * DX + r() * DX), Y(s.eta[i]) + r() * 3 - 1, 1.2 + r() * 1.8 * f, CREAM, INK);
        }
      }
      if (mode === "flow") {
        // discharge arrows on a sparse set of faces
        for (let i = i0 + 4; i < N - 2; i += 9) {
          const depth = s.eta[i] - s.bed[i];
          if (depth < 0.02 || s.dist[i] >= BELT) continue;
          const v = s.q[i];
          const x = X((i + 0.5) * DX), y = Y((s.eta[i] + s.bed[i]) / 2);
          const len = clamp(v * 9, -26, 26);
          if (Math.abs(len) < 1.5) continue;
          const dir = Math.sign(len);
          for (const [col, wd] of [[CREAM, 5], [INK, 2]] as const) {
            line(ctx, x - len / 2, y, x + len / 2, y, col, wd);
            line(ctx, x + len / 2, y, x + len / 2 - dir * 5, y - 3.5, col, wd);
            line(ctx, x + len / 2, y, x + len / 2 - dir * 5, y + 3.5, col, wd);
          }
        }
      }
      line(ctx, 0, Y(0), w, Y(0), INK, 0.8, [3, 4]);
      ctx.restore();
      // lower plots
      if (mode !== "flow") {
        const top = h * 0.76, ph = h - top - 6;
        line(ctx, 0, top + ph, w, top + ph, C.line);
        const series: [Float32Array, number, number[]][] =
          mode === "break"
            ? [[s.depthLim, 1.6, []], [s.bore, 1.6, [5, 3]], [s.impact, 2.2, [1, 2.5]]]
            : [[s.foam, 1.8, []], [s.vis, 1.6, [5, 3]]];
        for (const [arr, width, dash] of series) {
          const pts: [number, number][] = [];
          for (let i = i0; i < N; i++) pts.push([X(i * DX), top + ph - clamp(arr[i]) * ph]);
          path(ctx, pts, INK, width, dash);
        }
      }
    },
    { animate: true, aspect: mode === "flow" ? 16 / 8 : 16 / 10 },
  );
  const legend: KeyItem[] =
    mode === "break"
      ? [
          { label: "breaking surface (thicker = stronger)", line: "solid", width: 4 },
          { label: "depth-limited (crest > 0.5 × depth)", line: "solid", width: 1.5 },
          { label: "bore (fast, steep front)", line: "dash", width: 1.5 },
          { label: "impact (rising water at a cliff)", line: "dot", width: 2 },
        ]
      : mode === "foam"
        ? [
            { label: "foam bubbles", dot: "ring" },
            { label: "foam carried by the current", line: "solid" },
            { label: "where it is being made now", line: "dash", width: 1.5 },
          ]
        : [
            { label: "discharge q across a face", line: "solid" },
            { label: "water", material: "water" },
            { label: cliff ? "rock" : "seabed with shelf", material: cliff ? "rock" : "sand" },
            { label: "relaxation belt", material: "belt" },
          ];
  return (
    <>
      <FigureCanvas canvasRef={canvasRef} label="A one-dimensional shallow-water simulation of waves arriving from the open ocean, running up a beach or against a cliff." />
      <Key items={legend} />
      <Controls>
        <Slider label="Swell amplitude" value={amp} min={0.2} max={1.2} onChange={setAmp} unit=" m" />
        <PillButton pressed={!cliff} onClick={() => setCliff(false)}>Beach</PillButton>
        <PillButton pressed={cliff} onClick={() => setCliff(true)}>Cliff</PillButton>
      </Controls>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Smoothing the breaker signal                                         */
/* ------------------------------------------------------------------ */
export function Smoothing() {
  const [attack, setAttack] = useState(0.055);
  const [release, setRelease] = useState(0.16);
  const raw = useMemo(() => {
    // An illustrative raw signal: a crest passes a cell twice, with the
    // on/off chatter that neighbouring samples produced in early versions.
    const r = mulberry32(3);
    const n = 600;
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / 60;
      const crest = Math.exp(-(((t - 2.3) / 0.55) ** 2)) + 0.8 * Math.exp(-(((t - 7) / 0.7) ** 2));
      const chatter = r() < 0.35 ? 0 : 1;
      out[i] = clamp(crest * 1.3) * (crest > 0.15 ? chatter : 0);
    }
    return out;
  }, []);
  const { canvasRef } = useCanvas(
    (ctx, w, h) => {
      const pad = 28, top = 18, bottom = h - 26;
      const X = (i: number) => pad + (i / raw.length) * (w - pad - 8);
      const Y = (v: number) => bottom - v * (bottom - top);
      line(ctx, pad, bottom, w - 8, bottom, C.line);
      const rawPts: [number, number][] = [];
      const filt: [number, number][] = [];
      let prev = 0;
      const dt = 1 / 60;
      for (let i = 0; i < raw.length; i++) {
        const b = raw[i];
        rawPts.push([X(i), Y(b)]);
        const response = b > prev ? attack : release;
        prev = lerp(b, prev, Math.exp(-dt / response));
        filt.push([X(i), Y(prev)]);
      }
      path(ctx, rawPts, INK, 0.8, [1, 1.5]);
      path(ctx, filt, INK, 2.6);
      for (let s = 0; s <= 10; s += 2) {
        label(ctx, `${s} s`, X(s * 60), h - 8, { align: "center", size: 10 });
      }
      label(ctx, "breaker signal at one cell", pad, 12, { size: 10 });
    },
    { aspect: 16 / 7 },
  );
  return (
    <>
      <FigureCanvas canvasRef={canvasRef} label="A flickering breaker signal over ten seconds and its smoothed version, which rises quickly and fades slowly." />
      <Key items={[{ label: "raw signal (illustrative)", line: "dot", width: 1.5 }, { label: "visibleBreak", line: "solid", width: 2.5 }]} />
      <Controls>
        <Slider label="Rise time" value={attack} min={0.005} max={0.4} step={0.005} onChange={setAttack} format={(v) => `${Math.round(v * 1000)}`} unit=" ms" />
        <Slider label="Fade time" value={release} min={0.01} max={1} step={0.01} onChange={setRelease} format={(v) => `${Math.round(v * 1000)}`} unit=" ms" />
      </Controls>
    </>
  );
}
