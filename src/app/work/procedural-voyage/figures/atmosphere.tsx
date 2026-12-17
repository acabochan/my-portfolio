"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { C, TAU, clamp, dot, invLerp, label, lerp, line, mix3, mulberry32, path, rgb, smoothstep, useCanvas } from "../lib";
import { CREAM, INK, fillMaterial, texture } from "../lib";
import { Controls, FigureCanvas, Legend, PillButton, Slider } from "../ui";

type V3 = [number, number, number];

/** The colors PrototypeWorld.UpdateLighting computes from sun height and the day blend. */
export function lightingColors(sunHeight: number, day: number) {
  const warm = 1 - invLerp(5, 38, sunHeight);
  const daylightFog = mix3([0.59, 0.77, 0.86], [0.68, 0.51, 0.46], warm);
  const horizon = mix3([0.105, 0.168, 0.265], daylightFog, day);
  const dayZenith = mix3([0.12, 0.36, 0.63], [0.13, 0.16, 0.37], warm);
  const zenith = mix3([0.025, 0.048, 0.112], dayZenith, day);
  const sunlight = mix3([1, 0.96, 0.87], [1, 0.69, 0.44], warm);
  const sunColor = mix3([0.71, 0.83, 1], sunlight, day);
  const intensity = lerp(0.34, lerp(1.3, 0.85, warm), day);
  const ambient = mix3([0.14, 0.2, 0.32], [0.3, 0.36, 0.4], day);
  return { warm, horizon, zenith, sunColor, intensity, ambient };
}

/** VoyageSkyGradient for a ray (elevation in radians, azimuth offset from the sun). */
function skyColor(L: ReturnType<typeof lightingColors>, sunEl: number, el: number, az: number, day: number): V3 {
  const ry = Math.sin(Math.max(0, el));
  const ray: V3 = [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)];
  const sun: V3 = [0, Math.sin(sunEl), Math.cos(sunEl)];
  const align = clamp(ray[0] * sun[0] + ray[1] * sun[1] + ray[2] * sun[2]);
  const base = mix3(L.horizon, L.zenith, Math.pow(clamp(ry), 0.62));
  const haze = Math.exp(-5 * clamp(ry)) * Math.pow(align, 7);
  const sunset = day * (1 - smoothstep(0.1, 0.57, sun[1]));
  const lc = L.sunColor.map((c) => c * L.intensity);
  const moon = (1 - day) * Math.pow(align, 54);
  return [0, 1, 2].map(
    (k) => base[k] + lc[k] * (0.16 * haze + 0.075 * Math.pow(align, 32)) + [0.12, 0.19, 0.31][k] * moon + sunset * [0.27, 0.1, 0.032][k] * haze,
  ) as V3;
}

/* ------------------------------------------------------------------ */
/* 1. Sky and light                                                     */
/* ------------------------------------------------------------------ */
export function SkyLight() {
  const [sun, setSun] = useState(24);
  const [night, setNight] = useState(false);
  const [day, setDay] = useState(1);
  const dayRef = useRef(1);
  // ease the day/night blend like PrototypeWorld does (0.55 per second)
  useEffect(() => {
    let raf = 0, last = performance.now();
    const tick = (now: number) => {
      const target = night ? 0 : 1;
      const step = ((now - last) / 1000) * 0.55;
      last = now;
      const cur = dayRef.current;
      const next = cur < target ? Math.min(target, cur + step) : Math.max(target, cur - step);
      dayRef.current = next;
      setDay(next);
      if (next !== target) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [night]);

  const L = lightingColors(sun, day);
  const sky = useMemo(() => {
    if (typeof document === "undefined") return null;
    const W = 160, H = 70;
    const off = document.createElement("canvas");
    off.width = W;
    off.height = H;
    const ctx = off.getContext("2d")!;
    const img = ctx.createImageData(W, H);
    const sunEl = (sun * Math.PI) / 180;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const el = ((H - y) / H) * (Math.PI / 3);
        const az = ((x / W) * 2 - 1) * 0.9;
        const c = skyColor(L, sunEl, el, az, day);
        const o = (y * W + x) * 4;
        img.data[o] = clamp(c[0]) * 255;
        img.data[o + 1] = clamp(c[1]) * 255;
        img.data[o + 2] = clamp(c[2]) * 255;
        img.data[o + 3] = 255;
      }
    ctx.putImageData(img, 0, 0);
    return off;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sun, day]);

  const { canvasRef } = useCanvas(
    (ctx, w, h, t) => {
      const sw = w * 0.76, horizonY = h * 0.6;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(0, 0, sw, h, 6);
      ctx.clip();
      if (sky) {
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(sky, 0, 0, sw, horizonY);
      }
      // sun / moon
      const sunY = horizonY - (sun / 60) * horizonY;
      const sunCol = rgb(L.sunColor.map((c) => c * Math.min(1, 0.4 + L.intensity)) as V3);
      dot(ctx, sw / 2, sunY, 9, sunCol, INK);
      // distant island silhouette, faded into the haze
      const haze = 0.62;
      const isl = mix3([0.2, 0.25, 0.22].map((c) => c * (0.4 + 0.6 * day)), L.horizon, haze);
      ctx.beginPath();
      ctx.moveTo(sw * 0.06, horizonY);
      ctx.quadraticCurveTo(sw * 0.12, horizonY - h * 0.16, sw * 0.2, horizonY - h * 0.1);
      ctx.quadraticCurveTo(sw * 0.25, horizonY - h * 0.2, sw * 0.31, horizonY);
      fillMaterial(ctx, "rock", 1.2);
      void isl;
      // sea: reflects the sky, darker, with a glitter path under the sun
      const seaTop = mix3(L.horizon, [0.05, 0.16, 0.2], 0.45);
      const seaBot = mix3(L.zenith, [0.03, 0.1, 0.14], 0.5);
      // the sea is drawn in the duotone texture; only the light on it keeps its colour
      ctx.fillStyle = texture(ctx, "water", false, true);
      ctx.fillRect(0, horizonY, sw, h - horizonY);
      line(ctx, 0, horizonY, sw, horizonY, INK, 1.5);
      void seaTop;
      void seaBot;
      const r = mulberry32(Math.floor(t * 6));
      const spread = lerp(0.05, 0.3, clamp(sun / 50));
      for (let i = 0; i < 260; i++) {
        const v = Math.pow(r(), 1.6);
        const y = horizonY + 2 + v * (h - horizonY);
        const x = sw / 2 + (r() - 0.5) * sw * spread * (0.3 + v * 1.4);
        dot(ctx, x, y, 0.6 + r() * 1.3, rgb(L.sunColor.map((c) => c * (0.6 + 0.6 * L.intensity) * (0.5 + 0.5 * day)) as V3));
      }
      ctx.restore();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(0.6, 0.6, sw - 1.2, h - 1.2, 6);
      ctx.stroke();
      // swatches
      const sx = sw + 14;
      const sw2 = w - sx;
      const chips: [string, V3][] = [
        ["zenith", L.zenith],
        ["horizon · fog", L.horizon],
        ["sun light", L.sunColor.map((c) => c * Math.min(1, L.intensity)) as V3],
        ["ambient fill", L.ambient],
      ];
      chips.forEach(([name, c], i) => {
        const y = 6 + i * (h / 4.1);
        ctx.fillStyle = rgb(c);
        ctx.beginPath();
        ctx.roundRect(sx, y, sw2, h / 4.1 - 22, 4);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        label(ctx, name, sx, y + h / 4.1 - 9, { size: 10, color: INK });
      });
    },
    { animate: true, aspect: 16 / 9 },
  );
  return (
    <>
      <FigureCanvas canvasRef={canvasRef} label="A sky gradient, sun and sea that change color with the sun's elevation and day or night, with swatches of the shared lighting colors." />
      <Controls>
        <Slider label="Sun elevation" value={sun} min={1} max={60} step={0.5} onChange={setSun} format={(v) => v.toFixed(0)} unit="°" />
        <PillButton pressed={!night} onClick={() => setNight(false)}>Day</PillButton>
        <PillButton pressed={night} onClick={() => setNight(true)}>Night</PillButton>
      </Controls>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Clouds on curved shells                                           */
/* ------------------------------------------------------------------ */
function hash(x: number, y: number) {
  let qx = (x * 0.1031) % 1, qy = (y * 0.1031) % 1, qz = (x * 0.1031) % 1;
  if (qx < 0) qx += 1;
  if (qy < 0) qy += 1;
  if (qz < 0) qz += 1;
  const d = qx * (qy + 33.33) + qy * (qz + 33.33) + qz * (qx + 33.33);
  qx += d; qy += d; qz += d;
  const v = ((qx + qy) * qz) % 1;
  return v < 0 ? v + 1 : v;
}
function cloudNoise(x: number, y: number) {
  const cx = Math.floor(x), cy = Math.floor(y);
  let fx = x - cx, fy = y - cy;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash(cx, cy), hash(cx + 1, cy), fx), lerp(hash(cx, cy + 1), hash(cx + 1, cy + 1), fx), fy);
}
function cumulus(u: number, v: number) {
  const broad = 0.82 * cloudNoise(u, v) + 0.18 * cloudNoise(2.05 * u + 8, 2.05 * v + 8);
  const edge = cloudNoise(5.7 * u - 3, 5.7 * v - 3) - 0.5;
  return broad + 0.11 * edge;
}

export function Clouds() {
  const { canvasRef } = useCanvas(
    (ctx, w, h, t) => {
      const dw = w * 0.6;
      // side diagram ----------------------------------------------------
      const seaY = h * 0.84, cx = dw / 2;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, dw, h);
      ctx.clip();
      const Rv = dw * 2.4; // exaggerated curvature
      const shell = (alt: number) => {
        ctx.beginPath();
        ctx.arc(cx, seaY + Rv, Rv + alt, Math.PI * 1.32, Math.PI * 1.68);
      };
      ctx.beginPath();
      ctx.rect(6, seaY, dw - 12, h - seaY);
      fillMaterial(ctx, "water");
      line(ctx, 6, seaY, dw - 6, seaY, INK, 1.5);
      label(ctx, "sea", dw - 10, seaY + 14, { color: INK, size: 10, align: "right" });
      ctx.save();
      shell(h * 0.62);
      ctx.strokeStyle = "rgba(4,8,28,0.3)";
      ctx.setLineDash([2, 4]);
      ctx.stroke();
      ctx.restore();
      label(ctx, "cirrus shell", cx, seaY - h * 0.62 - 6, { align: "center", size: 10 });
      shell(h * 0.36);
      ctx.strokeStyle = "rgba(4,8,28,0.55)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      label(ctx, "cumulus shell (165 m)", cx + dw * 0.12, seaY - h * 0.36 - 6, { align: "left", size: 10 });
      // cumulus blobs moving along the shell
      const r = Rv + h * 0.36;
      // spread the puffs over the part of the shell that is inside the diagram, drifting slowly
      const reachA = Math.asin(Math.min(1, (dw * 0.42) / r));
      for (let i = 0; i < 7; i++) {
        const a = Math.PI * 1.5 - reachA + (((i + 0.3 * cloudNoise(i * 2.7, 0.4)) / 7 + t * 0.004) % 1) * 2 * reachA;
        const x = cx + Math.cos(a) * r, y = seaY + Rv + Math.sin(a) * r;
        const s = 6 + 5 * cloudNoise(i * 3.1, 1.2);
        dot(ctx, x + s * 0.8, y + 1, s * 0.7, CREAM, INK);
        dot(ctx, x, y, s, CREAM, INK);
      }
      // camera + view rays
      const cam: [number, number] = [dw * 0.12, seaY - 6];
      dot(ctx, cam[0], cam[1], 4, C.ink);
      label(ctx, "camera", cam[0], cam[1] + 16, { align: "center", size: 10, color: C.ink });
      for (const ang of [-0.12, -0.32, -0.62]) {
        const dx = Math.cos(ang), dy = Math.sin(ang);
        // intersect with cumulus circle
        const ox = cam[0] - cx, oy = cam[1] - (seaY + Rv);
        const r = Rv + h * 0.36;
        const b = ox * dx + oy * dy;
        const c = ox * ox + oy * oy - r * r;
        const tt = -b + Math.sqrt(b * b - c);
        line(ctx, cam[0], cam[1], cam[0] + dx * tt, cam[1] + dy * tt, C.ink, 1, [4, 3]);
        dot(ctx, cam[0] + dx * tt, cam[1] + dy * tt, 3, CREAM, INK);
      }
      // sun shadow lookup
      const sunDir: [number, number] = [0.45, -0.89];
      const ground: [number, number] = [dw * 0.62, seaY];
      {
        const ox = ground[0] - cx, oy = ground[1] - (seaY + Rv);
        const r = Rv + h * 0.36;
        const b = ox * sunDir[0] + oy * sunDir[1];
        const c = ox * ox + oy * oy - r * r;
        const tt = -b + Math.sqrt(b * b - c);
        line(ctx, ground[0], ground[1], ground[0] + sunDir[0] * tt * 1.5, ground[1] + sunDir[1] * tt * 1.5, "#d9a441", 1.5);
        dot(ctx, ground[0] + sunDir[0] * tt, ground[1] + sunDir[1] * tt, 3, "#d9a441");
        dot(ctx, ground[0] + sunDir[0] * tt * 1.5, ground[1] + sunDir[1] * tt * 1.5, 8, "#e9b949");
        ctx.fillStyle = INK;
        ctx.fillRect(ground[0] - 16, seaY - 2, 32, 4);
        label(ctx, "toward the sun", ground[0] + 12, ground[1] - 26, { size: 10 });
      }
      ctx.restore();
      // texture swatches --------------------------------------------------
      const px = dw + 16, pw = w - px - 4, ph = h / 2 - 22;
      const drawSwatch = (y: number, title: string, f: (u: number, v: number) => number) => {
        const N = 64;
        const img = ctx.createImageData(N, N);
        for (let j = 0; j < N; j++)
          for (let i = 0; i < N; i++) {
            const v = f(i / N, j / N);
            const o = (j * N + i) * 4;
            img.data[o] = lerp(120, 255, v);
            img.data[o + 1] = lerp(166, 255, v);
            img.data[o + 2] = lerp(205, 255, v);
            img.data[o + 3] = 255;
          }
        const off = document.createElement("canvas");
        off.width = N;
        off.height = N;
        off.getContext("2d")!.putImageData(img, 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(off, px, y, pw, ph);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(px + 0.6, y + 0.6, pw - 1.2, ph - 1.2);
        label(ctx, title, px, y + ph + 13, { size: 10, color: C.ink });
      };
      const drift = t * 0.12;
      drawSwatch(2, "cirrus: noise stretched along x", (u, v) => smoothstep(0.45, 0.9, cloudNoise(u * 1.6 + drift, v * 16)) * smoothstep(0.3, 0.7, cloudNoise(u * 3 + 5, v * 3)));
      drawSwatch(h / 2 + 2, "cumulus: broad + edge detail", (u, v) => smoothstep(0.57, 0.72, cumulus(u * 3.2 + drift, v * 3.2 + 1.3)));
    },
    { animate: true, aspect: 16 / 9 },
  );
  return (
    <>
      <FigureCanvas canvasRef={canvasRef} label="Side diagram of curved cloud layers hit by view rays from the camera and a sun ray from the sea, next to cirrus and cumulus noise textures." />
      <Legend items={[{ color: C.ink, label: "view ray → cloud lookup", shape: "dash" }, { color: "#d9a441", label: "sun ray: is this spot shaded?", shape: "line" }]} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Ray-marched mist                                                  */
/* ------------------------------------------------------------------ */
export function Mist() {
  const [steps, setSteps] = useState(32);
  const [density, setDensity] = useState(0.9);
  const { canvasRef } = useCanvas(
    (ctx, w, h) => {
      const top = 8, seaY = h * 0.58, pad = 30;
      const mistTop = h * 0.08;
      // density field: exp(-4.8 * height) with a fade near the ceiling
      const g = ctx.createLinearGradient(0, seaY, 0, mistTop);
      for (let i = 0; i <= 10; i++) {
        const hgt = i / 10;
        const f = Math.exp(-4.8 * hgt) * (1 - smoothstep(0.52, 1, hgt));
        g.addColorStop(i / 10, `rgba(160,180,190,${0.75 * f * density})`);
      }
      ctx.fillStyle = g;
      ctx.fillRect(pad, mistTop, w - pad - 8, seaY - mistTop);
      ctx.beginPath();
      ctx.rect(pad, seaY, w - pad - 8, 8);
      fillMaterial(ctx, "water");
      // cliff at the far end
      const cliffX = w * 0.86;
      ctx.beginPath();
      ctx.moveTo(cliffX, seaY);
      ctx.lineTo(cliffX + 8, h * 0.2);
      ctx.lineTo(w - 8, h * 0.16);
      ctx.lineTo(w - 8, seaY);
      ctx.closePath();
      fillMaterial(ctx, "rock", 1.2);
      label(ctx, "density falls with height", pad + 4, mistTop + 12, { size: 10 });
      // ray
      const cam: [number, number] = [pad + 12, seaY - h * 0.2];
      const hit: [number, number] = [cliffX + 4, seaY - h * 0.12];
      line(ctx, cam[0], cam[1], hit[0], hit[1], C.ink, 1.4);
      dot(ctx, cam[0], cam[1], 4.5, C.ink);
      label(ctx, "camera", cam[0] - 4, cam[1] - 10, { size: 10, color: C.ink });
      // march
      const rr = mulberry32(5);
      const jitter = lerp(0.16, 0.84, rr());
      let T = 1;
      const pts: [number, number][] = [[pad, h * 0.66]];
      const plotTop = h * 0.66, plotH = h - plotTop - 18;
      const X = (u: number) => lerp(cam[0], hit[0], u);
      for (let i = 0; i < steps; i++) {
        const u = (i + jitter) / steps;
        const x = X(u), y = lerp(cam[1], hit[1], u);
        const hgt = clamp((seaY - y) / (seaY - mistTop));
        const dens = density * 0.028 * Math.exp(-4.8 * hgt) * (1 - smoothstep(0.52, 1, hgt)) * smoothstep(0.02, 0.12, u);
        const stepLen = ((hit[0] - cam[0]) / steps);
        const stepT = Math.exp(-dens * stepLen);
        dot(ctx, x, y, 2.8, CREAM, INK);
        pts.push([X(i / steps), plotTop + (1 - T) * plotH]);
        T *= stepT;
        pts.push([X((i + 1) / steps), plotTop + (1 - T) * plotH]);
        if (T < 0.015) break;
      }
      // transmittance plot (stepwise)
      line(ctx, pad, plotTop, w - 8, plotTop, C.line);
      line(ctx, pad, plotTop + plotH, w - 8, plotTop + plotH, C.line);
      label(ctx, "1", pad - 4, plotTop + 4, { align: "right", size: 10 });
      label(ctx, "0", pad - 4, plotTop + plotH + 4, { align: "right", size: 10 });
      ctx.save();
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      let ty = plotTop;
      ctx.moveTo(cam[0], ty);
      let T2 = 1;
      const rr2 = mulberry32(5);
      const j2 = lerp(0.16, 0.84, rr2());
      for (let i = 0; i < steps; i++) {
        const u = (i + j2) / steps;
        const y = lerp(cam[1], hit[1], u);
        const hgt = clamp((seaY - y) / (seaY - mistTop));
        const dens = density * 0.028 * Math.exp(-4.8 * hgt) * (1 - smoothstep(0.52, 1, hgt)) * smoothstep(0.02, 0.12, u);
        T2 *= Math.exp(-dens * ((hit[0] - cam[0]) / steps));
        const x1 = X((i + 1) / steps);
        ctx.lineTo(x1, ty);
        ty = plotTop + (1 - T2) * plotH;
        ctx.lineTo(x1, ty);
      }
      ctx.stroke();
      ctx.restore();
      label(ctx, `light from the cliff that still reaches the camera: ${Math.round(T2 * 100)}%`, w - 8, plotTop - 6, { align: "right", size: 11, color: C.ink, weight: 600 });
      label(ctx, "transmittance along the ray", pad, h - 4, { size: 10 });
      void top;
    },
    { aspect: 16 / 10 },
  );
  return (
    <>
      <FigureCanvas canvasRef={canvasRef} label="A view ray through height-based mist, sampled at evenly spaced points, with a plot of how much light survives along it." />
      <Legend items={[{ color: INK, label: "sample point (jittered per pixel)" }, { color: INK, label: "transmittance", shape: "line" }]} />
      <Controls>
        <Slider label="Samples" value={steps} min={4} max={32} step={1} onChange={setSteps} format={(v) => v.toFixed(0)} />
        <Slider label="Mist density" value={density} min={0} max={2} onChange={setDensity} />
      </Controls>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Facets reflecting the sky and the sun                             */
/* ------------------------------------------------------------------ */
export function Reflections() {
  const [sun, setSun] = useState(14);
  const { canvasRef } = useCanvas(
    (ctx, w, h, t) => {
      const L = lightingColors(sun, 1);
      const seaY = h * 0.62, scale = h / 14;
      // backdrop sky
      const sky = ctx.createLinearGradient(0, 0, 0, seaY);
      sky.addColorStop(0, rgb(L.zenith));
      sky.addColorStop(1, rgb(L.horizon));
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, seaY);
      // sun far to the right at the chosen elevation
      const s = (sun * Math.PI) / 180;
      const sunDir: [number, number] = [Math.cos(s), Math.sin(s)]; // toward sun (x right, y up)
      dot(ctx, w - 26, seaY - Math.tan(s) * (w * 0.32), 10, rgb(L.sunColor), INK);
      const cam: [number, number] = [w * 0.06, seaY - h * 0.42];
      dot(ctx, cam[0], cam[1], 5, INK, CREAM);
      label(ctx, "camera", cam[0] + 8, cam[1] - 8, { size: 10, color: C.bg });
      // wave facets
      const N = 70;
      const pts: [number, number][] = [];
      for (let i = 0; i <= N; i++) {
        const x = w * 0.16 + (i / N) * w * 0.84;
        const u = x / 40;
        const y = 0.9 * Math.sin(u - t * 1.1) + 0.45 * Math.sin(u * 2.3 + 1 - t * 1.6) + 0.2 * Math.sin(u * 5.1 - t * 2.4);
        pts.push([x, seaY - y * scale]);
      }
      ctx.fillStyle = texture(ctx, "water", false, true);
      ctx.fillRect(0, seaY + 0.2 * scale, w, h);
      ctx.beginPath();
      ctx.moveTo(pts[0][0], h);
      pts.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.lineTo(pts[N][0], h);
      ctx.fill();
      let glints = 0;
      for (let i = 0; i < N; i++) {
        const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
        const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
        // normal (screen y down → flip)
        let nx = -(y1 - y0), ny = x1 - x0;
        const nl = Math.hypot(nx, ny);
        nx /= nl; ny /= nl;
        const n: [number, number] = [-nx, ny]; // to math coords: y up
        const v: [number, number] = [cam[0] - mx, -(cam[1] - my)];
        const vl = Math.hypot(v[0], v[1]);
        v[0] /= vl; v[1] /= vl;
        const hx = v[0] + sunDir[0], hy = v[1] + sunDir[1];
        const hl = Math.hypot(hx, hy);
        const nh = (n[0] * hx + n[1] * hy) / hl;
        const d = n[0] * v[0] + n[1] * v[1];
        const ry = 2 * d * n[1] - v[1];
        const skyC = mix3(L.horizon, L.zenith, Math.pow(clamp(ry), 0.62));
        const glint = smoothstep(0.9975, 0.99995, nh);
        ctx.strokeStyle = rgb(mix3(skyC, [1, 0.97, 0.9], glint));
        ctx.lineWidth = 3 + glint * 2;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
        if (glint > 0.3) {
          glints++;
          line(ctx, mx, my, cam[0], cam[1], "rgba(255,240,200,0.55)", 1);
          line(ctx, mx, my, mx + sunDir[0] * 60, my - sunDir[1] * 60, "rgba(233,185,73,0.8)", 1);
        }
      }
      path(ctx, pts, INK, 0.8);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(0.6, 0.6, w - 1.2, h - 1.2);
      {
        const text = `${glints} facets send the sun to the camera`;
        ctx.font = "600 11px ui-sans-serif, system-ui, -apple-system, Arial, sans-serif";
        const tw = ctx.measureText(text).width;
        ctx.fillStyle = INK;
        ctx.fillRect(w - 16 - tw, h - 24, tw + 12, 20);
        label(ctx, text, w - 10, h - 9, { align: "right", size: 11, color: CREAM, weight: 600 });
      }
    },
    { animate: true, aspect: 16 / 9 },
  );
  return (
    <>
      <FigureCanvas canvasRef={canvasRef} label="A moving wave profile made of facets, each colored by the patch of sky it reflects, with sun glints where a facet reflects the sun toward the camera." />
      <Legend items={[{ color: "rgba(233,185,73,1)", label: "toward the sun", shape: "line" }, { color: "rgba(200,180,140,1)", label: "glint → camera", shape: "line" }]} />
      <Controls>
        <Slider label="Sun elevation" value={sun} min={3} max={50} step={0.5} onChange={setSun} format={(v) => v.toFixed(0)} unit="°" />
      </Controls>
    </>
  );
}

void TAU;
