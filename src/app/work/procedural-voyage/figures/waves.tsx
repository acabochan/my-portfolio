"use client";

import { useMemo, useState } from "react";
import { C, CREAM, INK, TAU, clamp, dot, fillMaterial, label, line, mulberry32, path, smoothstep, texture, useCanvas } from "../lib";
import { Controls, FigureCanvas, PillButton, Slider } from "../ui";
import { Key } from "./key";

const G = 9.81;

/* ------------------------------------------------------------------ */
/* Hero: a swell shoaling onto an island, drawn in profile              */
/* ------------------------------------------------------------------ */
export function HeroCoast() {
  const W = 120; // metres shown
  const shore = 96;
  const bedAt = (x: number) => {
    const d = shore - x;
    if (d <= 0) return Math.min(14, 0.35 * -d + 0.02 * d * d + 0.2 * Math.sin(x * 0.9));
    return -1 - 2.2 * smoothstep(0, 30, d) - 3.8 * smoothstep(30, 50, d) + 0.6 * Math.sin(d * 0.35) * smoothstep(6, 12, d) * (1 - smoothstep(30, 46, d));
  };
  // phase integral for shoaling: waves slow down as depth drops (c = sqrt(g h))
  const { xs, phaseK, bed } = useMemo(() => {
    const n = 480;
    const xs = Array.from({ length: n }, (_, i) => (i / (n - 1)) * W);
    const bed = xs.map(bedAt);
    const omega = TAU / 8;
    const phaseK: number[] = [];
    let acc = 0;
    for (let i = 0; i < n; i++) {
      const depth = Math.max(0.25, -bed[i]);
      const c = Math.min(7.985, Math.sqrt(G * depth));
      if (i > 0) acc += (omega / c) * (xs[i] - xs[i - 1]);
      phaseK.push(acc);
    }
    return { xs, phaseK, bed };
  }, []);

  const { canvasRef } = useCanvas(
    (ctx, w, h, t) => {
      const sx = (x: number) => (x / W) * w;
      const sy = (y: number) => h * 0.5 - y * (h / 30);
      const omega = TAU / 8;
      // sun
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = INK;
      ctx.beginPath();
      ctx.arc(w * 0.8, h * 0.17, h * 0.07, 0, TAU);
      ctx.stroke();
      // surface
      const surf: [number, number][] = [];
      const foamPts: [number, number, number][] = [];
      for (let i = 0; i < xs.length; i++) {
        const depth = -bed[i];
        if (depth <= 0.05) break;
        const env = 0.62 * Math.sin(phaseK[i] - omega * t) + 0.38 * Math.sin(phaseK[i] * (8 / 8.9) - (omega * 8 / 8.9) * t + 1.3);
        const shoal = Math.pow(7 / Math.max(0.6, depth), 0.25);
        let a = 1.1 * shoal;
        const shaped = env + 0.28 * (env * env - 0.3) + 0.2 * Math.max(0, env) * (shoal - 1);
        let y = a * shaped;
        const limit = 0.78 * depth;
        if (y > limit) {
          foamPts.push([xs[i], limit, y - limit]);
          y = limit + 0.25 * (y - limit);
          a = 0;
        }
        surf.push([sx(xs[i]), sy(y)]);
      }
      // water body
      ctx.beginPath();
      ctx.moveTo(surf[0][0], h);
      surf.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.lineTo(surf[surf.length - 1][0], h);
      ctx.closePath();
      fillMaterial(ctx, "water");
      // seabed + island
      ctx.beginPath();
      ctx.moveTo(0, h);
      xs.forEach((x, i) => ctx.lineTo(sx(x), sy(bed[i])));
      ctx.lineTo(w, h);
      ctx.closePath();
      fillMaterial(ctx, "sand", 1.2);
      ctx.beginPath();
      xs.forEach((x, i) => {
        if (bed[i] > 1.2) ctx.lineTo(sx(x), sy(bed[i]));
      });
      ctx.lineTo(w, sy(bedAt(W)));
      ctx.lineTo(w, h);
      ctx.lineTo(sx(shore + 3.5), h);
      ctx.closePath();
      fillMaterial(ctx, "rock", 1.2);
      path(ctx, surf, INK, 1.6);
      // foam where the crest outgrows the depth
      const r = mulberry32(Math.floor(t * 12));
      foamPts.forEach(([x, y, over]) => {
        for (let k = 0; k < 3; k++) dot(ctx, sx(x) + (r() - 0.5) * 6, sy(y) - r() * over * 6, 1.4 + r() * 2.2, CREAM, INK);
      });
    },
    { animate: true, aspect: 21 / 8 },
  );
  return <FigureCanvas canvasRef={canvasRef} label="A swell travels toward an island, slows and steepens over the shallow shelf, and breaks into foam near the shore." />;
}

/* ------------------------------------------------------------------ */
/* 1. One sine wave                                                     */
/* ------------------------------------------------------------------ */
export function OneWave() {
  const [A, setA] = useState(1.2);
  const [lambda, setLambda] = useState(22);
  const [T, setT] = useState(6);
  const [phi, setPhi] = useState(0);
  const { canvasRef } = useCanvas(
    (ctx, w, h, t) => {
      const L = 70, pad = 34;
      const sx = (s: number) => pad + (s / L) * (w - pad - 12);
      const sy = (y: number) => h * 0.55 - y * (h / 6.4);
      line(ctx, pad, sy(0), w - 12, sy(0), C.line);
      label(ctx, "s (m)", w - 12, sy(0) + 16, { align: "right" });
      label(ctx, "h", pad - 14, sy(2.6), { align: "center" });
      const pts: [number, number][] = [];
      for (let i = 0; i <= 300; i++) {
        const s = (i / 300) * L;
        pts.push([sx(s), sy(A * Math.sin(TAU * (s / lambda - t / T) + phi))]);
      }
      // trailing crest path over one period
      const crest = (tt: number) => {
        let s = lambda * (tt / T + (0.25 - phi / TAU));
        s = ((s % lambda) + lambda) % lambda;
        return s + lambda * Math.floor((L * 0.25) / lambda);
      };
      const s0 = crest(t);
      path(ctx, pts, INK, 2);
      // wavelength bracket between two crests
      const y0 = sy(A) - 18;
      line(ctx, sx(s0), y0, sx(s0 + lambda), y0, INK, 1.5);
      line(ctx, sx(s0), y0 - 5, sx(s0), y0 + 5, INK, 1.5);
      line(ctx, sx(s0 + lambda), y0 - 5, sx(s0 + lambda), y0 + 5, INK, 1.5);
      label(ctx, `λ = ${lambda.toFixed(0)} m`, sx(s0 + lambda / 2), y0 - 7, { color: INK, align: "center", size: 12, weight: 600 });
      // amplitude bracket
      line(ctx, sx(s0) - 10, sy(0), sx(s0) - 10, sy(A), C.muted, 1, [3, 3]);
      label(ctx, "A", sx(s0) - 16, sy(A / 2) + 4, { align: "right" });
      dot(ctx, sx(s0), sy(A), 6, INK, CREAM);
      label(ctx, `t = ${(t % 100).toFixed(1)} s`, w - 14, 16, { align: "right", color: C.ink, size: 12 });
      label(ctx, `the black crest moves one λ every T = ${T.toFixed(1)} s  →  speed ${(lambda / T).toFixed(1)} m/s`, pad, h - 10, { size: 11 });
    },
    { animate: true, aspect: 16 / 9 },
  );
  return (
    <>
      <FigureCanvas canvasRef={canvasRef} label="A single sine wave moving to the right, with its wavelength and amplitude marked." />
      <Controls>
        <Slider label="Amplitude A" value={A} min={0.2} max={2} onChange={setA} unit=" m" />
        <Slider label="Wavelength λ" value={lambda} min={8} max={40} step={1} onChange={setLambda} format={(v) => v.toFixed(0)} unit=" m" />
        <Slider label="Period T" value={T} min={2} max={12} step={0.1} onChange={setT} format={(v) => v.toFixed(1)} unit=" s" />
        <Slider label="Phase φ" value={phi} min={0} max={TAU} onChange={setPhi} />
      </Controls>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Two periods beat into sets                                        */
/* ------------------------------------------------------------------ */
export function SwellSets() {
  const [shaped, setShaped] = useState(false);
  const { canvasRef } = useCanvas(
    (ctx, w, h, t) => {
      const span = 100, pad = 34;
      const w1 = TAU / 8, w2 = TAU / 8.9;
      const sx = (u: number) => pad + (u / span) * (w - pad - 12);
      const top = h * 0.36, bot = h * 0.78;
      line(ctx, pad, top, w - 12, top, C.line);
      line(ctx, pad, bot, w - 12, bot, C.line);
      label(ctx, "— 8 s  ×0.62", pad, top - h * 0.2, { color: INK });
      label(ctx, "- - 8.9 s  ×0.38", pad + 90, top - h * 0.2, { color: INK });
      label(ctx, "sum at one point", pad, bot - h * 0.24, { color: C.ink, weight: 600 });
      const k = h / 11;
      const a: [number, number][] = [], b: [number, number][] = [], s: [number, number][] = [], env1: [number, number][] = [], env2: [number, number][] = [];
      for (let i = 0; i <= 600; i++) {
        const u = (i / 600) * span;
        const time = t + u - span;
        const p1 = -w1 * time, p2 = -w2 * time + 1.3;
        const e = 0.62 * Math.sin(p1) + 0.38 * Math.sin(p2);
        const v = shaped ? e + 0.28 * (e * e - 0.3) : e;
        a.push([sx(u), top - 0.62 * Math.sin(p1) * k]);
        b.push([sx(u), top - 0.38 * Math.sin(p2) * k]);
        s.push([sx(u), bot - v * k * 1.4]);
        const env = Math.sqrt(0.62 ** 2 + 0.38 ** 2 + 2 * 0.62 * 0.38 * Math.cos(p1 - p2));
        env1.push([sx(u), bot - env * k * 1.4]);
        env2.push([sx(u), bot + env * k * 1.4]);
      }
      path(ctx, a, INK, 1);
      path(ctx, b, INK, 1, [3, 3]);
      ctx.beginPath();
      env1.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      for (let i = env2.length - 1; i >= 0; i--) ctx.lineTo(env2[i][0], env2[i][1]);
      ctx.closePath();
      ctx.fillStyle = texture(ctx, "belt", true);
      ctx.fill();
      path(ctx, env1, INK, 1, [5, 4]);
      path(ctx, env2, INK, 1, [5, 4]);
      path(ctx, s, INK, 2.2);
      label(ctx, "time →", w - 12, h - 8, { align: "right" });
      label(ctx, "one set every ≈ 79 s  (1 / (1/8 − 1/8.9))", pad, h - 8, { color: INK, weight: 600 });
    },
    { animate: true, aspect: 16 / 9 },
  );
  return (
    <>
      <FigureCanvas canvasRef={canvasRef} label="Two sine waves with periods of 8 and 8.9 seconds and their sum, which grows and shrinks in sets." />
      <Key items={[{ label: "sum at one point", line: "solid" }, { label: "envelope of the sets", line: "dash", width: 1 }, { label: "range between", material: "belt" }]} />
      <Controls>
        <PillButton pressed={shaped} onClick={() => setShaped(!shaped)}>
          Sharpen crests: e + 0.28(e² − 0.3)
        </PillButton>
      </Controls>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 3. JONSWAP spectrum + dispersion                                     */
/* ------------------------------------------------------------------ */
export function jonswap(omega: number, peak: number, alpha: number, gamma: number) {
  const sigma = omega <= peak ? 0.07 : 0.09;
  const off = (omega - peak) / (sigma * peak);
  return (alpha * G * G) / Math.pow(omega, 5) * Math.exp(-1.25 * Math.pow(peak / omega, 4)) * Math.pow(gamma, Math.exp(-0.5 * off * off));
}

export function Spectrum() {
  const [k, setK] = useState(0.1);
  const { canvasRef } = useCanvas(
    (ctx, w, h) => {
      const pad = 40, x0 = 0.25, x1 = 2.4;
      const sx = (o: number) => pad + ((o - x0) / (x1 - x0)) * (w - pad - 14);
      let max = 0;
      const n = 400;
      const wind: number[] = [], swell: number[] = [];
      for (let i = 0; i <= n; i++) {
        const o = x0 + (i / n) * (x1 - x0);
        wind.push(jonswap(o, 1.05, 0.0081, 3.3));
        swell.push(jonswap(o, 0.6, 0.0028, 5));
        max = Math.max(max, wind[i] + swell[i]);
      }
      const base = h - 34, top = 20;
      const sy = (v: number) => base - (v / max) * (base - top);
      line(ctx, pad, base, w - 14, base, C.line);
      // filled total
      ctx.beginPath();
      ctx.moveTo(sx(x0), base);
      for (let i = 0; i <= n; i++) ctx.lineTo(sx(x0 + (i / n) * (x1 - x0)), sy(wind[i] + swell[i]));
      ctx.lineTo(sx(x1), base);
      ctx.fillStyle = texture(ctx, "water", true);
      ctx.fill();
      path(ctx, swell.map((v, i) => [sx(x0 + (i / n) * (x1 - x0)), sy(v)]), INK, 2);
      path(ctx, wind.map((v, i) => [sx(x0 + (i / n) * (x1 - x0)), sy(v)]), INK, 2, [6, 4]);
      label(ctx, "— swell  peak 0.60 rad/s", sx(0.6) - 4, sy(jonswap(0.6, 0.6, 0.0028, 5)) - 8, { color: INK, weight: 600 });
      label(ctx, "- - wind sea  peak 1.05 rad/s", sx(1.05) + 8, sy(jonswap(1.05, 1.05, 0.0081, 3.3)) - 8, { color: INK, weight: 600 });
      for (const o of [0.5, 1, 1.5, 2]) {
        line(ctx, sx(o), base, sx(o), base + 4, C.muted);
        label(ctx, o.toFixed(1), sx(o), base + 16, { align: "center" });
      }
      label(ctx, "ω (rad/s)", w - 14, base + 16, { align: "right" });
      label(ctx, "energy", pad - 6, top - 6, { align: "left" });
      // dispersion marker
      const omega = Math.sqrt(G * k);
      if (omega >= x0 && omega <= x1) {
        line(ctx, sx(omega), top, sx(omega), base, INK, 1.5, [2, 3]);
        dot(ctx, sx(omega), base, 4.5, C.ink);
      }
      const L = TAU / k, P = TAU / omega;
      label(ctx, `k = ${k.toFixed(3)}   →   ω = √(g k) = ${omega.toFixed(2)} rad/s`, w - 14, top + 2, { align: "right", color: C.ink, size: 12, weight: 600 });
      label(ctx, `wavelength ${L.toFixed(0)} m · period ${P.toFixed(1)} s · speed ${(L / P).toFixed(1)} m/s`, w - 14, top + 20, { align: "right", size: 11 });
    },
    { aspect: 16 / 9 },
  );
  return (
    <>
      <FigureCanvas canvasRef={canvasRef} label="Wave energy against angular frequency for the swell and wind-sea JONSWAP spectra, with a marker for a chosen wave number." />
      <Controls>
        <Slider label="Wave number k" value={k} min={0.01} max={0.58} step={0.001} onChange={setK} format={(v) => v.toFixed(3)} unit=" rad/m" />
      </Controls>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Four FFT bands, summed (a 1D slice of the 2D grids)               */
/* ------------------------------------------------------------------ */
const BANDS = [
  { L: 251, kMin: 0.024, kMax: 0.38 },
  { L: 89, kMin: 0.38, kMax: 1.1 },
  { L: 31, kMin: 1.1, kMax: 3.25 },
  { L: 11, kMin: 3.25, kMax: 9.1 },
];
type Comp = { k: number; w: number; a: number; p: number };

function makeBands(seed: number): Comp[][] {
  const r = mulberry32(seed);
  return BANDS.map(({ L, kMin, kMax }) => {
    const out: Comp[] = [];
    const step = TAU / L;
    for (let n = 1; n < 64; n++) {
      const k = n * step;
      if (k < kMin || k >= kMax) continue;
      const w = Math.sqrt(G * k);
      const S = jonswap(w, 1.05, 0.0081, 3.3) + jonswap(w, 0.6, 0.0028, 5);
      const energy = S * (G / (2 * w)) * step; // per wavenumber bin
      const radius = Math.sqrt(-Math.log(1 - r()) * energy * 2);
      out.push({ k, w, a: radius, p: TAU * r() });
    }
    return out;
  });
}

export function FftBands() {
  const [on, setOn] = useState([true, true, true, true]);
  const comps = useMemo(() => makeBands(2026), []);
  const { canvasRef } = useCanvas(
    (ctx, w, h, t) => {
      const pad = 62, X = 251;
      const sx = (x: number) => pad + (x / X) * (w - pad - 10);
      const rows = 5, rowH = h / (rows + 0.35);
      const evalBand = (b: number, x: number) => comps[b].reduce((s, c) => s + c.a * Math.cos(c.k * x - c.w * t + c.p), 0);
      for (let b = 0; b < 4; b++) {
        const cy = rowH * (b + 0.6);
        const max = comps[b].reduce((s, c) => s + c.a, 0) || 1;
        const gain = (rowH * 0.42) / max;
        // patch repeat ticks
        for (let x = 0; x <= X; x += BANDS[b].L) line(ctx, sx(x), cy - rowH * 0.42, sx(x), cy + rowH * 0.42, INK, 0.6, [1, 3]);
        line(ctx, pad, cy, w - 10, cy, C.line);
        const pts: [number, number][] = [];
        for (let i = 0; i <= 500; i++) {
          const x = (i / 500) * X;
          pts.push([sx(x), cy - evalBand(b, x) * gain]);
        }
        path(ctx, pts, INK, on[b] ? 1.4 : 0.6, on[b] ? [] : [2, 4]);
        label(ctx, `${BANDS[b].L} m`, 8, cy + 4, { color: INK, weight: on[b] ? 600 : 400, size: 12 });
      }
      const cy = rowH * 4.75;
      let max = 0;
      comps.forEach((band, b) => on[b] && band.forEach((c) => (max += c.a)));
      const gain = max ? (rowH * 0.62) / max : 0;
      line(ctx, pad, cy, w - 10, cy, C.line);
      const pts: [number, number][] = [];
      for (let i = 0; i <= 700; i++) {
        const x = (i / 700) * X;
        let v = 0;
        for (let b = 0; b < 4; b++) if (on[b]) v += evalBand(b, x);
        pts.push([sx(x), cy - v * gain]);
      }
      path(ctx, pts, INK, 2.6);
      label(ctx, "sum", 8, cy + 4, { color: INK, weight: 700, size: 12 });
      label(ctx, "dotted lines: where each patch repeats", w - 10, h - 4, { align: "right", size: 10 });
    },
    { animate: true, aspect: 4 / 3 },
  );
  return (
    <>
      <FigureCanvas canvasRef={canvasRef} label="Four bands of ocean waves at different scales, and their sum." />
      <Controls>
        {BANDS.map((b, i) => (
          <PillButton key={b.L} pressed={on[i]} onClick={() => setOn(on.map((v, j) => (j === i ? !v : v)))}>
            {b.L} m patch
          </PillButton>
        ))}
      </Controls>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 5. Choppy displacement and the Jacobian                              */
/* ------------------------------------------------------------------ */
export function Whitecaps() {
  const [chop, setChop] = useState(1.1);
  const comps = useMemo(() => {
    const r = mulberry32(7);
    return [0.09, 0.15, 0.24, 0.37].map((k, i) => ({ k, w: Math.sqrt(G * k), a: [1.4, 0.9, 0.5, 0.28][i], p: TAU * r() }));
  }, []);
  const { canvasRef } = useCanvas(
    (ctx, w, h, t) => {
      const X = 140, pad = 30;
      const sx = (x: number) => pad + (x / X) * (w - pad - 10);
      const top = h * 0.24, jy0 = h * 0.92, jScale = h * 0.15;
      const n = 220;
      const surf: [number, number, number][] = [];
      for (let i = 0; i <= n; i++) {
        const x0 = (i / n) * (X + 20) - 10;
        let y = 0, dx = 0, dj = 0;
        for (const c of comps) {
          const ph = c.k * x0 - c.w * t + c.p;
          y += c.a * Math.cos(ph);
          dx -= chop * c.a * Math.sin(ph);
          dj -= chop * c.a * c.k * Math.cos(ph);
        }
        surf.push([x0 + dx, y, 1 + dj]);
      }
      const sy = (y: number) => top - y * (h / 22);
      // water fill
      ctx.beginPath();
      ctx.moveTo(sx(surf[0][0]), h * 0.44);
      surf.forEach(([x, y]) => ctx.lineTo(sx(x), sy(y)));
      ctx.lineTo(sx(surf[n][0]), h * 0.44);
      ctx.closePath();
      fillMaterial(ctx, "water");
      path(ctx, surf.map(([x, y]) => [sx(x), sy(y)]), INK, 1.6);
      // vertices bunch up at crests
      surf.forEach(([x, y, j], i) => {
        if (i % 3) return;
        const foam = clamp((0.76 - j) * 2.7);
        if (foam > 0) dot(ctx, sx(x), sy(y), 2.4 + foam * 3.5, CREAM, INK);
        else dot(ctx, sx(x), sy(y), 1.3, INK);
      });
      // Jacobian plot
      line(ctx, pad, jy0, w - 10, jy0, C.line);
      line(ctx, pad, jy0 - (0.76 - 0) * jScale, w - 10, jy0 - 0.76 * jScale, INK, 1, [4, 4]);
      label(ctx, "J = 0.76", w - 12, jy0 - 0.76 * jScale - 5, { align: "right", color: INK });
      label(ctx, "Jacobian J (area of a patch after displacement)", pad, h * 0.52, { color: C.ink });
      label(ctx, "J = 0", pad - 4, jy0 + 4, { align: "right", size: 10 });
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, h * 0.55, w, h * 0.45);
      ctx.clip();
      path(ctx, surf.map(([x, , j]) => [sx(x), jy0 - clamp(j, -0.6, 1.9) * jScale] as [number, number]), C.ink, 1.4);
      ctx.restore();
    },
    { animate: true, aspect: 16 / 10 },
  );
  return (
    <>
      <FigureCanvas canvasRef={canvasRef} label="A choppy wave profile whose vertices bunch together at crests, with a plot of the Jacobian and a whitecap threshold." />
      <Key items={[{ label: "mesh vertex", dot: "fill" }, { label: "whitecap: J < 0.76", dot: "ring" }, { label: "water", material: "water" }]} />
      <Controls>
        <Slider label="Choppiness" value={chop} min={0} max={1.8} onChange={setChop} />
      </Controls>
    </>
  );
}
