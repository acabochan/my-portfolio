import { invLerp, lerp, mulberry32, noise, perlin, range, smoothstep } from "../lib";

export type OutlineMode = "distance" | "warp" | "bays" | "full";

export type IslandField = {
  n: number; // grid is (n+1)²
  radius: number;
  inland: Float32Array;
  height: Float32Array;
  warpX: Float32Array;
  warpY: Float32Array;
  offset: [number, number];
};

/**
 * A browser port of the outline and a simplified version of the terrain from
 * ProceduralIslands.BuildIsland. The outline lines match the C#; the terrain keeps the
 * shelf, the peak domes and the rise from shore, but skips gullies, ledges and boulders.
 */
export function buildIsland(seed: number, n = 150, radius = 30, mode: OutlineMode = "full"): IslandField {
  const r = mulberry32(seed * 7919 + 17);
  const offset: [number, number] = [range(r, 0, 100), range(r, 0, 100)];
  const aspect = range(r, 0.64, 0.94);
  const lowIsland = r() < 0.25;
  const peakHeight = radius * (lowIsland ? range(r, 0.24, 0.48) : range(r, 0.42, 0.78));
  const mainSpread = lowIsland ? 0.22 : range(r, 0.072, 0.13);
  const outcropAngle = range(r, 0, Math.PI * 2);
  const peaks: { x: number; y: number; z: number; spread: number }[] = [
    { x: Math.cos(outcropAngle) * 0.16, y: Math.sin(outcropAngle) * 0.12, z: 1, spread: mainSpread * 2.4 },
  ];
  const count = 3 + Math.floor(r() * 3);
  for (let i = 0; i < count; i++) {
    const angle = (i * 2 * Math.PI) / count + range(r, -0.35, 0.35);
    const reach = range(r, 0.32, 0.62) * 0.62;
    peaks.push({ x: Math.cos(angle) * reach, y: Math.sin(angle) * reach * aspect, z: range(r, 0.35, 0.78), spread: 0.18 });
  }
  const weathering = lowIsland ? range(r, 0.7, 1) : range(r, 0.24, 0.95);
  const row = n + 1;
  const inland = new Float32Array(row * row);
  const height = new Float32Array(row * row);
  const warpX = new Float32Array(row * row);
  const warpY = new Float32Array(row * row);
  const [ox, oy] = offset;

  for (let z = 0; z < row; z++)
    for (let x = 0; x < row; x++) {
      const i = z * row + x;
      const px = (2 * x) / n - 1, py = (2 * z) / n - 1;
      const useAspect = mode !== "distance";
      let wx = px, wy = useAspect ? py / aspect : py;
      if (mode !== "distance") {
        const dx = 0.17 * noise(ox, oy, px, py, 2.4);
        const dy = 0.17 * noise(ox + 29, oy + 29, px, py, 2.4);
        wx += dx;
        wy += dy;
        warpX[i] = dx;
        warpY[i] = dy;
      }
      const bays = mode === "bays" || mode === "full" ? noise(ox, oy, wx, wy, 2.8) * 0.18 + noise(ox, oy, wx, wy, 6.5) * 0.06 : 0;
      const edge = 0.71 - Math.hypot(px, py);
      const inl = Math.min(0.73 - Math.hypot(wx, wy) + bays, edge);
      inland[i] = inl;

      // ---- terrain (simplified) ----
      const limestone = smoothstep(0.35, 0.75, perlin(ox + 11 + wx * 1.6, oy + 5 + wy * 1.6));
      const beachRun = lerp(0.29, 0.1, limestone);
      const shelfRun = beachRun;
      let shelf = 2.2 * smoothstep(0, 1, invLerp(0, shelfRun, inl));
      shelf += 7 * Math.min(0, inl / Math.min(0.29, shelfRun));
      let weighted = 0, weightSum = 0;
      for (const pk of peaks) {
        const ddx = wx - pk.x, ddy = wy - pk.y;
        const dome = Math.exp(-(ddx * ddx + ddy * ddy) / pk.spread);
        const hill = pk.z * dome;
        const w = hill * hill + 1e-6;
        weighted += hill * w;
        weightSum += w;
      }
      const massif = weighted / weightSum;
      const ridge = 1 - Math.abs(noise(ox + 41, oy + 41, wx * 1.9, wy * 0.72, 5.5));
      const slopeRun = lerp(0.46, 0.33, limestone) + 0.1 * weathering;
      const rise = smoothstep(0, 1, invLerp(lerp(0.09, 0.022, limestone), slopeRun, inl));
      const relief = Math.max(0, massif * (0.88 + 0.16 * ridge));
      const rock = peakHeight * rise * relief;
      height[i] = shelf + rock;
    }
  return { n, radius, inland, height, warpX, warpY, offset };
}

/** Bilinear height at local position (world units, island centered at 0). */
export function heightAt(f: IslandField, x: number, z: number) {
  const gx = ((x / f.radius + 1) * 0.5) * f.n;
  const gz = ((z / f.radius + 1) * 0.5) * f.n;
  if (gx < 0 || gz < 0 || gx >= f.n || gz >= f.n) return -7;
  const ix = Math.floor(gx), iz = Math.floor(gz);
  const u = gx - ix, v = gz - iz;
  const row = f.n + 1;
  const a = iz * row + ix, b = a + row;
  return lerp(lerp(f.height[a], f.height[a + 1], u), lerp(f.height[b], f.height[b + 1], u), v);
}

/** Shaded map colors: depth-tinted water, sand, vegetation band, rock. */
export function shade(f: IslandField, i: number, light = 1): [number, number, number] {
  const h = f.height[i];
  if (h < 0) {
    const d = Math.min(1, -h / 7);
    return [lerp(0.78, 0.34, d), lerp(0.86, 0.53, d), lerp(0.86, 0.62, d)];
  }
  let c: [number, number, number];
  if (h < 1.4) c = [0.87, 0.79, 0.65];
  else if (h < f.radius * 0.75) c = [lerp(0.47, 0.42, h / f.radius), lerp(0.58, 0.52, h / f.radius), 0.36];
  else c = [0.62, 0.57, 0.52];
  return [c[0] * light, c[1] * light, c[2] * light];
}

export function hillshade(f: IslandField, i: number) {
  const row = f.n + 1;
  const x = i % row, z = (i / row) | 0;
  const cell = (2 * f.radius) / f.n;
  const hx = f.height[z * row + Math.min(row - 1, x + 1)] - f.height[z * row + Math.max(0, x - 1)];
  const hz = f.height[Math.min(row - 1, z + 1) * row + x] - f.height[Math.max(0, z - 1) * row + x];
  const nx = -hx / (2 * cell), nz = -hz / (2 * cell);
  const len = Math.hypot(nx, 1, nz);
  // light from the upper left
  const l = (nx * -0.55 + 1 * 0.7 + nz * -0.45) / len;
  return 0.42 + 0.68 * Math.max(0, l);
}
