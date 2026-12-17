"use client";

import { useEffect, useRef } from "react";

/* ---------- palette (matches the portfolio) ---------- */
export const C = {
  bg: "#f2ede7",
  panel: "#e8dfd6",
  ink: "#04081c",
  red: "#d55555",
  redSoft: "rgba(213,85,85,0.18)",
  muted: "rgba(4,8,28,0.62)", // ink at 62% over cream
  line: "rgba(4,8,28,0.2)", // ink at 20% over cream
  sea: "#4f7f93",
  seaMid: "#7fa6b4",
  seaLight: "#b9d0d6",
  sand: "#dcc6a4",
  green: "#6d8a55",
  greenDark: "#4b6a3c",
  rock: "#9a8b7e",
  foam: "#ffffff",
};

/* ---------- math helpers ---------- */
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const invLerp = (a: number, b: number, v: number) => clamp((v - a) / (b - a));
export const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const TAU = Math.PI * 2;

/* ---------- seeded randomness ---------- */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const range = (r: () => number, a: number, b: number) => a + (b - a) * r();

/* ---------- Perlin gradient noise (2D), like Mathf.PerlinNoise: returns ~[0,1] ---------- */
const perm = new Uint8Array(512);
{
  const r = mulberry32(1337);
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
}
const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
function grad(h: number, x: number, y: number) {
  switch (h & 7) {
    case 0: return x + y;
    case 1: return -x + y;
    case 2: return x - y;
    case 3: return -x - y;
    case 4: return x;
    case 5: return -x;
    case 6: return y;
    default: return -y;
  }
}
export function perlin(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const X = xi & 255, Y = yi & 255;
  const u = fade(xf), v = fade(yf);
  const aa = perm[perm[X] + Y], ab = perm[perm[X] + Y + 1];
  const ba = perm[perm[X + 1] + Y], bb = perm[perm[X + 1] + Y + 1];
  const n = lerp(
    lerp(grad(aa, xf, yf), grad(ba, xf - 1, yf), u),
    lerp(grad(ab, xf, yf - 1), grad(bb, xf - 1, yf - 1), u),
    v,
  );
  return clamp(0.5 + 0.5 * n);
}
/** The project's Noise(offset, p, f) helper: 2 * PerlinNoise(...) - 1 */
export const noise = (ox: number, oy: number, x: number, y: number, f: number) =>
  2 * perlin(ox + x * f, oy + y * f) - 1;

/* ---------- canvas hook ---------- */
type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void;

export function usePrefersReducedMotion() {
  const ref = useRef(false);
  useEffect(() => {
    ref.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);
  return ref;
}

/**
 * Sizes a canvas to its CSS box at device pixel ratio and calls draw().
 * With animate, draws every frame while the canvas is on screen.
 * Otherwise it redraws whenever the component re-renders.
 */
export function useCanvas(draw: Draw, { animate = false, aspect = 16 / 9 } = {}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  const timeRef = useRef(0);
  const sizeRef = useRef({ w: 0, h: 0 });
  drawRef.current = draw;

  const paint = () => {
    const canvas = canvasRef.current;
    if (!canvas || !sizeRef.current.w) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, sizeRef.current.w, sizeRef.current.h);
    drawRef.current(ctx, sizeRef.current.w, sizeRef.current.h, timeRef.current);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let visible = false;
    let frame = 0;
    let last = performance.now();

    const resize = () => {
      const w = canvas.clientWidth;
      const h = w / aspect;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.style.height = `${h}px`;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      sizeRef.current = { w, h };
      paint();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (visible) {
        timeRef.current += dt;
        paint();
      }
      frame = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(canvas);
    if (animate && !reduce) frame = requestAnimationFrame(loop);
    else timeRef.current = 2.5;

    return () => {
      ro.disconnect();
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [animate, aspect]);

  // Static figures repaint on every render (when their props change).
  useEffect(() => {
    if (!animate) paint();
  });

  return { canvasRef, timeRef };
}

/* ---------- small drawing helpers ---------- */
export function label(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  { color = C.muted, size = 11, align = "left", weight = 400, baseline = "alphabetic" }: {
    color?: string; size?: number; align?: CanvasTextAlign; weight?: number; baseline?: CanvasTextBaseline;
  } = {},
) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ui-sans-serif, system-ui, -apple-system, Arial, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  // a thin cream halo keeps dark text readable over the material textures
  if (color !== "#f2ede7" && !color.startsWith("rgba(242")) {
    ctx.save();
    ctx.strokeStyle = "#f2ede7";
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.strokeText(text, x, y);
    ctx.restore();
  }
  ctx.fillText(text, x, y);
}

export function line(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color = C.line, width = 1, dash: number[] = []) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

export function path(ctx: CanvasRenderingContext2D, pts: [number, number][], color = C.ink, width = 1.5, dash: number[] = []) {
  if (!pts.length) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
  ctx.restore();
}

export function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, stroke?: string) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
}

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const rgb = (c: [number, number, number]) => `rgb(${c.map((v) => Math.round(clamp(v, 0, 1) * 255)).join(",")})`;
export const mix3 = (a: number[], b: number[], t: number): [number, number, number] => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/* ================================================================== */
/* Duotone: every non-sky figure is ink on cream. Materials are told  */
/* apart by texture, never by colour.                                  */
/* ================================================================== */
export const INK = "#04081c";
export const CREAM = "#f2ede7";
const INK_RGB = hexToRgb(INK);
const CREAM_RGB = hexToRgb(CREAM);

export type Material = "deep" | "water" | "shallow" | "sand" | "veg" | "rock" | "foam" | "belt" | "dots" | "plain";

/** Draws one tile of a material's texture, in CSS px, ink on cream. */
function drawTile(t: CanvasRenderingContext2D, m: Material) {
  const wavy = (spacing: number, w: number, amp = 0.9, lw = 0.9) => {
    t.lineWidth = lw;
    for (let y0 = spacing / 2; y0 < spacing + 1; y0 += spacing) {
      t.beginPath();
      for (let x = 0; x <= w; x += 1) {
        const y = y0 + amp * Math.sin((x / w) * Math.PI * 2);
        if (x) t.lineTo(x, y);
        else t.moveTo(x, y);
      }
      t.stroke();
    }
  };
  switch (m) {
    case "deep": return { w: 14, h: 3, draw: () => wavy(3, 14, 0.7, 0.8) };
    case "water": return { w: 14, h: 5, draw: () => wavy(5, 14) };
    case "shallow": return { w: 14, h: 9, draw: () => wavy(9, 14, 0.9, 0.7) };
    case "sand": return { w: 9, h: 9, draw: () => { [[2, 2], [6.5, 4], [3.5, 7.2]].forEach(([x, y]) => { t.beginPath(); t.arc(x, y, 0.6, 0, TAU); t.fill(); }); } };
    case "veg": return { w: 8, h: 8, draw: () => { t.lineWidth = 0.8; t.beginPath(); t.arc(4, 4, 1.7, 0, TAU); t.stroke(); t.beginPath(); t.arc(0, 0, 0.9, 0, TAU); t.arc(8, 8, 0.9, 0, TAU); t.fill(); } };
    case "rock": return { w: 5, h: 5, draw: () => { t.lineWidth = 0.9; t.beginPath(); t.moveTo(-1, 6); t.lineTo(6, -1); t.moveTo(-1, 1); t.lineTo(1, -1); t.moveTo(4, 6); t.lineTo(6, 4); t.stroke(); } };
    case "belt": return { w: 8, h: 8, draw: () => { t.lineWidth = 0.6; t.beginPath(); t.moveTo(0, 0); t.lineTo(8, 8); t.stroke(); } };
    case "dots": return { w: 6, h: 6, draw: () => { t.beginPath(); t.arc(3, 3, 0.7, 0, TAU); t.fill(); } };
    default: return { w: 4, h: 4, draw: () => {} };
  }
}

const patternCache = new WeakMap<CanvasRenderingContext2D, Map<string, CanvasPattern>>();
/** A repeating fill for a material, crisp at the device pixel ratio. */
export function texture(ctx: CanvasRenderingContext2D, m: Material, transparent = false, invert = false): CanvasPattern | string {
  if (m === "foam" || m === "plain") return invert ? INK : CREAM;
  const dpr = Math.min(2, typeof window === "undefined" ? 1 : window.devicePixelRatio || 1);
  const key = `${m}-${dpr}-${transparent}-${invert}`;
  let cache = patternCache.get(ctx);
  if (!cache) patternCache.set(ctx, (cache = new Map()));
  const hit = cache.get(key);
  if (hit) return hit;
  const tile = drawTile({} as CanvasRenderingContext2D, m);
  const c = document.createElement("canvas");
  c.width = Math.round(tile.w * dpr);
  c.height = Math.round(tile.h * dpr);
  const t = c.getContext("2d")!;
  t.scale(dpr, dpr);
  const paper = invert ? INK : CREAM, mark = invert ? CREAM : INK;
  if (!transparent) {
    t.fillStyle = paper;
    t.fillRect(0, 0, tile.w, tile.h);
  }
  t.strokeStyle = mark;
  t.fillStyle = mark;
  drawTile(t, m).draw();
  const p = ctx.createPattern(c, "repeat")!;
  p.setTransform(new DOMMatrix().scale(1 / dpr));
  cache.set(key, p);
  return p;
}

/** Fill the current path with a material, then optionally outline it. */
export function fillMaterial(ctx: CanvasRenderingContext2D, m: Material, outline = 0) {
  ctx.fillStyle = texture(ctx, m);
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = outline;
    ctx.stroke();
  }
}

/* ---------- per-pixel version, for the map images ---------- */
const pxHash = (x: number, y: number) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/**
 * Is this device pixel ink? `s` is the pixel scale (device px per CSS px), so the
 * textures keep the same size on any screen. `shade` (0..1) adds hatching on dark slopes.
 */
export function inkAt(m: Material, px: number, py: number, s: number, shade = 1): boolean {
  const x = Math.floor(px / s), y = Math.floor(py / s);
  const wy = y + Math.round(0.9 * Math.sin((x / 14) * Math.PI * 2));
  let ink = false;
  switch (m) {
    case "deep": ink = ((wy % 3) + 3) % 3 === 0; break;
    case "water": ink = ((wy % 5) + 5) % 5 === 0; break;
    case "shallow": ink = ((wy % 9) + 9) % 9 === 0; break;
    case "sand": ink = pxHash(x, y) < 0.06; break;
    case "veg": {
      // small rings, one per 6 px cell, nudged so they don't line up in a grid
      const cx = Math.floor(x / 6), cy = Math.floor(y / 6);
      const ox = 3 + Math.round((pxHash(cx, cy) - 0.5) * 2), oy = 3 + Math.round((pxHash(cy, cx) - 0.5) * 2);
      const d2 = (x - cx * 6 - ox) ** 2 + (y - cy * 6 - oy) ** 2;
      ink = d2 >= 2 && d2 <= 4 && pxHash(cx + 7, cy) < 0.8;
      break;
    }
    case "rock": ink = (x + y) % 5 === 0; break;
    case "dots": ink = x % 6 === 3 && y % 6 === 3; break;
    default: ink = false;
  }
  // slopes facing away from the light get cross-hatching, denser the darker they are
  if (!ink && m !== "foam" && m !== "plain" && shade < 0.52) ink = ((x - y) % 4 + 4) % 4 === 0;
  if (!ink && m !== "foam" && m !== "plain" && shade < 0.36) ink = (x + y) % 4 === 0;
  return ink;
}

/** Render a duotone image from a sampler, at exactly `size` device px. */
export function duotoneImage(size: number, s: number, sample: (u: number, v: number) => { m: Material; shade?: number; edge?: boolean }) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(size, size);
  for (let py = 0; py < size; py++)
    for (let px = 0; px < size; px++) {
      const r = sample((px + 0.5) / size, (py + 0.5) / size);
      const ink = r.edge || inkAt(r.m, px, py, s, r.shade ?? 1);
      const col = ink ? INK_RGB : CREAM_RGB;
      const o = (py * size + px) * 4;
      img.data[o] = col[0];
      img.data[o + 1] = col[1];
      img.data[o + 2] = col[2];
      img.data[o + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  return c;
}

export const dprNow = () => Math.min(2, typeof window === "undefined" ? 1 : window.devicePixelRatio || 1);
