import type { Snippet } from "./ui";

/** Highlight every line containing any of the needles. */
export function hl(snippet: Snippet, ...needles: string[]): [number, number][] {
  const lines = snippet.code.split("\n");
  const out: [number, number][] = [];
  lines.forEach((text, i) => {
    if (needles.some((n) => text.includes(n))) out.push([i + 1, i + 1]);
  });
  return out;
}
/** Highlight from the first line containing `from` through the first following line containing `to`. */
export function span(snippet: Snippet, from: string, to: string): [number, number][] {
  const lines = snippet.code.split("\n");
  const a = lines.findIndex((l) => l.includes(from));
  const b = lines.findIndex((l, i) => i >= a && l.includes(to));
  return a < 0 || b < 0 ? [] : [[a + 1, b + 1]];
}

export const coastSwell: Snippet = {
  file: "Resources/CoastSwell.hlsl",
  code: `static const float2 CoastSwellDirection = float2(0.3403, 0.9403);
static const float CoastSwellSpeed = 7.985;

float CoastSwell(float2 p, float time, out float2 gradient)
{
    // distance along the travel direction
    float s = dot(p, CoastSwellDirection);
    const float w1 = 6.2831853 / 8.0;   // 8 s period
    const float w2 = 6.2831853 / 8.9;   // 8.9 s period
    float phase1 = w1 * (s / CoastSwellSpeed - time);
    float phase2 = w2 * (s / CoastSwellSpeed - time) + 1.3;
    float e = 0.62 * sin(phase1) + 0.38 * sin(phase2);
    // Sharper crests and flatter troughs, as real swell has.
    float shaped = e + 0.28 * (e * e - 0.3);
    ...
    return _CoastSwellAmplitude * shaped;
}`,
  note: "Two close periods beat into sets of larger and smaller waves. The shallow-water solver and the ocean shader both include this file, so the swell matches on either side of the seam.",
};

export const spectrum: Snippet = {
  file: "Scripts/OceanSpectrum.cs",
  code: `// Each cell describes one wave component.
var wave = new Vector2(x < Size / 2 ? x : x - Size,
                       z < Size / 2 ? z : z - Size) * step;
float k = wave.magnitude;
if (k < minWaveNumber || k >= maxWaveNumber) continue;

// Gravity sets how fast the phase advances.
float omega = Mathf.Sqrt(Gravity * k);
Vector2 direction = wave / k;
float wind = Jonswap(omega, 1.05f, 0.0081f, 3.3f)
    * DirectionalWeight(direction, new Vector2(0.94f, 0.34f), 3);
float swell = Jonswap(omega, 0.60f, 0.0028f, 5f)
    * DirectionalWeight(direction, new Vector2(0.34f, 0.94f), 5);
float energy = (wind + swell) * (Gravity / (2f * omega)) / k * step * step;
float radius = Mathf.Sqrt(-Log(1 - random.NextDouble()) * energy / 2f);
float phase = Tau * (float)random.NextDouble();
initial[index] = radius * new Vector2(Mathf.Cos(phase), Mathf.Sin(phase));

static float Jonswap(float omega, float peak, float alpha, float gamma)
{
    float sigma = omega <= peak ? 0.07f : 0.09f;
    float offset = (omega - peak) / (sigma * peak);
    return alpha * Gravity * Gravity / Mathf.Pow(omega, 5f)
        * Mathf.Exp(-1.25f * Mathf.Pow(peak / omega, 4f))
        * Mathf.Pow(gamma, Mathf.Exp(-0.5f * offset * offset));
}`,
  note: "JONSWAP puts most of the energy near a peak frequency. The gamma term sharpens that peak; the swell's larger gamma gives it a narrower, cleaner band than the wind sea.",
};

export const bands: Snippet = {
  file: "Scripts/OceanSurface.cs · OceanSpectrum.cs",
  code: `// OceanSurface.EnsureBands: four 64 × 64 patches
bands = new[]
{
    new OceanSpectrum(251f, 0.024f, 0.38f, random),
    new OceanSpectrum(89f,  0.38f,  1.10f, random),
    new OceanSpectrum(31f,  1.10f,  3.25f, random),
    new OceanSpectrum(11f,  3.25f,  9.10f, random)
};

// OceanSpectrum.Evaluate, once per frame
float phase = -frequencies[index] * time;
// h(k,t) = h0(k)e^-iwt + conjugate(h0(-k)e^-iwt)
var height = new Vector2((a.x + b.x) * cosine - (a.y + b.y) * sine,
    (a.x - b.x) * sine + (a.y - b.y) * cosine);
...
// The inverse FFT adds up the wave components and
// gives offsets at each point on the grid.
InverseTransform(heightAndX);
InverseTransform(horizontalZ);`,
  note: "Each band only keeps wave numbers inside its own range, so the four patches add up without counting any wave twice. Patch size sets the repeat distance, not a wavelength.",
};

export const jacobian: Snippet = {
  file: "Scripts/OceanSpectrum.cs",
  code: `// Shift the height wave by a quarter cycle
// to pull water sideways toward crests.
var quadrature = new Vector2(-height.y, height.x);
Vector2 dx = quadrature * (direction.x * choppiness);
...
// The Jacobian measures how a small patch changes area.
// A low value means compression.
float jacobian = (1f + dx.r * inverseScale) * (1f + dz.b * inverseScale)
    - dx.b * dz.r * inverseScale * inverseScale;
displacement.a = Mathf.Clamp01((0.76f - jacobian) * 2.7f);`,
  note: "Sideways displacement bunches vertices together at crests. Where the surface is squeezed below 76% of its rest area, the alpha channel turns into whitecap foam.",
};

export const tryPlace: Snippet = {
  file: "Scripts/ProceduralIslands.cs · TryPlace",
  code: `var random = new System.Random(seed);
for (int n = 0; n < islandCount; n++)
{
    float radius = Next(random, 19f, 39f);
    if (!TryPlace(random, radius, out Vector3 center)) continue;
    ...
}

bool TryPlace(System.Random random, float radius, out Vector3 center)
{
    for (int attempt = 0; attempt < 260; attempt++)
    {
        float angle = Next(random, 0, 2 * Mathf.PI);
        float distance = Mathf.Lerp(58f, worldRadius,
                                    Mathf.Sqrt(Next(random, 0, 1)));
        Vector3 candidate = new Vector3(Mathf.Sin(angle), 0,
                                        Mathf.Cos(angle)) * distance;
        if (!islands.TrueForAll(other =>
                (candidate - other.Center).sqrMagnitude >
                Mathf.Pow(radius + other.Radius + 9f, 2f))) continue;

        center = candidate;
        return true;
    }
    center = Vector3.zero;
    return false;
}`,
  note: "Rejection sampling. The square root spreads candidates evenly over the ring's area instead of crowding them near the center. A local System.Random keeps the same seed reproducible.",
};

export const buildIsland: Snippet = {
  file: "Scripts/ProceduralIslands.cs · BuildIsland",
  code: `float aspect = Next(random, 0.64f, 0.94f);
for (int z = 0; z < row; z++)
for (int x = 0; x < row; x++)
{
    var p = new Vector2(2f * x / resolution - 1f,
                        2f * z / resolution - 1f);
    // Domain warping: noise moves the point before we measure it.
    var warped = new Vector2(p.x, p.y / aspect) + 0.17f * new Vector2(
        Noise(offset, p, 2.4f), Noise(offset + Vector2.one * 29f, p, 2.4f));
    float bays = Noise(offset, warped, 2.8f) * 0.18f
               + Noise(offset, warped, 6.5f) * 0.06f;
    float edge = 0.71f - p.magnitude;
    float inland = Mathf.Min(0.73f - warped.magnitude + bays, edge);
    ...
    float shelf = 2.2f * SmoothStep(0, 1, InverseLerp(0f, shelfRun, inland));
    shelf += 7f * Mathf.Min(0f, inland / Mathf.Min(0.29f, shelfRun));
    ...
    float dome = Mathf.Exp(-(along * along + across * across) / spread);
    ...
    float rise = SmoothStep(0, 1, InverseLerp(
        Lerp(0.09f, 0.022f, limestone), slopeRun, inland));
    float rock = peakHeight * rise * relief;
    float height = shelf + rock + faceWeight * (2.35f * buttress ...);
}`,
  note: "Noise(offset, p, f) is 2·PerlinNoise − 1. inland is a signed distance: positive on land, zero at sea level, negative offshore. The edge term guarantees the coast never reaches the grid's border.",
};

export const vegetation: Snippet = {
  file: "Scripts/ProceduralIslands.cs · AddVegetation",
  code: `var p = new Vector3(Next(random, -reach, reach), 0,
                    Next(random, -reach, reach));
p.y = TerrainHeight(island, p);
if (p.y < 1.5f || p.y > island.Radius * 1.14f) continue;

float dx = TerrainHeight(island, p + Vector3.right * 0.5f)
         - TerrainHeight(island, p - Vector3.right * 0.5f);
float dz = TerrainHeight(island, p + Vector3.forward * 0.5f)
         - TerrainHeight(island, p - Vector3.forward * 0.5f);
float slope = Mathf.Atan(Mathf.Sqrt(dx * dx + dz * dz)) * Mathf.Rad2Deg;
float moisture = Mathf.PerlinNoise(offset.x + p.x * 0.115f,
                                   offset.y + p.z * 0.115f);
if (slope > 44f)
{
    // occasional hanging plants on steep, damp faces
    if (hangingPlants >= 30 || slope > 73f || moisture < 0.56f
        || p.y < 5f || random.NextDouble() > 0.17) continue;
    ...
}
bool coastal = p.y < 6f && nearbyLowGround < 0.65f;
float palms   = coastal && slope < 27f ? 2.5f : ...;
float ferns   = inland && slope < 40f
              ? 2.2f * Mathf.InverseLerp(0.36f, 0.68f, moisture) : 0f;
float grasses = slope < 26f && (coastal || moisture < 0.46f) ? 0.85f : 0f;
...
// Leave openings on dry ground and between moisture patches.
if (Next(random, 0f, Mathf.Lerp(2.15f, 0.40f, grove)) >= total) continue;`,
  note: "TerrainHeight interpolates the same triangles the mesh draws, so plants sit exactly on the visible ground, even between vertices.",
};

export const lighting: Snippet = {
  file: "Scripts/PrototypeWorld.cs · UpdateLighting",
  code: `float warm = 1f - Mathf.InverseLerp(5f, 38f, sunHeight);
Color daylightFog = Color.Lerp(new Color(0.59f, 0.77f, 0.86f),
                               new Color(0.68f, 0.51f, 0.46f), warm);
float day = daylightBlend;
Color horizon = Color.Lerp(new Color(0.105f, 0.168f, 0.265f), daylightFog, day);
Color dayZenith = Color.Lerp(new Color(0.12f, 0.36f, 0.63f),
                             new Color(0.13f, 0.16f, 0.37f), warm);
Color zenith = Color.Lerp(new Color(0.025f, 0.048f, 0.112f), dayZenith, day);
Color sunlight = Color.Lerp(new Color(1f, 0.96f, 0.87f),
                            new Color(1f, 0.69f, 0.44f), warm);
sun.color = Color.Lerp(new Color(0.71f, 0.83f, 1f), sunlight, day);
sun.intensity = Mathf.Lerp(0.34f, Mathf.Lerp(1.3f, 0.85f, warm), day);
RenderSettings.fogColor = horizon;
Shader.SetGlobalColor("_VoyageSkyZenith", zenith);
Shader.SetGlobalColor("_VoyageSkyHorizon", horizon);
Shader.SetGlobalVector("_VoyageSkyLightDirection", -sun.transform.forward);
Shader.SetGlobalFloat("_VoyageSkyDaylight", day);

// VoyageSky.hlsl
float3 VoyageSkyGradient(float3 ray)
{
    float elevation = saturate(ray.y);
    float3 color = lerp(_VoyageSkyHorizon.rgb, _VoyageSkyZenith.rgb,
                        pow(elevation, 0.62));
    ...
}`,
  note: "One C# method computes every color from two numbers: sun height and the day/night blend. Global shader parameters hand the same values to the sky, water, terrain and mist.",
};

export const clouds: Snippet = {
  file: "Resources/VoyageSky.hlsl",
  code: `float2 VoyageCloudShell(float3 origin, float3 ray, float gap, float range)
{
    // Positive exit intersection with the sphere centered below the ocean.
    float b = dot(origin, ray) + 5600.0 * ray.y;
    float travel = gap / max(1.0, sqrt(max(0.0, b * b + gap)) + b);
    return origin.xz + ray.xz * clamp(travel, 0.0, range);
}

float VoyageCumulus(float2 worldXZ)
{
    float2 uv = (worldXZ - _Time.y * float2(0.92, 0.34)) / 205.0 + 13.7;
    float broad = 0.82 * VoyageCloudNoise(uv)
                + 0.18 * VoyageCloudNoise(2.05 * uv + 8.0);
    float edgeDetail = VoyageCloudNoise(5.7 * uv - 3.0) - 0.5;
    return broad + 0.11 * edgeDetail;
}

float VoyageCloudSunlight(float3 worldPosition)
{
    ...
    // Look up the cloud layer toward the sun.
    float2 projected = VoyageCloudShell(worldPosition,
                         _VoyageSkyLightDirection, gap, 1600.0);
    return 1.0 - strength * VoyageCumulusCoverage(VoyageCumulus(projected));
}`,
  note: "The cloud layer is a sphere 5.6 km in radius whose center sits below the sea, so it curves down toward the horizon. The same lookup, aimed at the sun, darkens the ground under each cloud.",
};

export const mist: Snippet = {
  file: "Resources/VolumetricFog.shader",
  code: `float FogDensity(float3 position, float distanceFromCamera)
{
    float height = saturate((position.y + 1.5) / (_FogSettings.y + 1.5));
    float falloff = exp(-4.8 * height) * (1.0 - smoothstep(0.52, 1.0, height));
    ...
    return _FogSettings.x * falloff * foreground * aboveSurface * (...);
}

int steps = (int)_FogSettings.z;          // up to 32
float stepSize = (stop - start) / steps;
float transmittance = 1.0;
float3 scatter = 0.0;
for (int i = 0; i < steps; i++)
{
    float travel = start + (i + jitter) * stepSize;
    float3 world = origin + ray * travel;
    float stepT = exp(-FogDensity(world, travel) * stepSize);
    scatter += transmittance * (1.0 - stepT) * (ambient + sunlight * sunVisibility);
    transmittance *= stepT;
    if (transmittance < 0.015) break;
}
return float4(scatter, 1.0 - transmittance);`,
  note: "SeaMistFeature.cs renders this pass at half resolution, then a depth-aware composite upsamples it so cliff silhouettes stay crisp.",
};

export const reflection: Snippet = {
  file: "Resources/SpectralOcean.shader",
  code: `// FFT band slopes + swell slope tilt the surface normal
float3 normal = normalize(float3(-slope.x, 1.0, -slope.y));
float3 view = GetWorldSpaceNormalizeViewDir(input.positionWS);
float3 halfway = SafeNormalize(sun.direction + view);
float nv = max(0.001, saturate(dot(normal, view)));
float nh = max(0.001, saturate(dot(normal, halfway)));
// The Beckmann distribution shapes the sun glint based on roughness.
float distribution = exp((nh2 - 1.0) / (m2 * nh2)) / (PI * m2 * nh2 * nh2);
float glint = Fresnel(dot(view, halfway)) * distribution * masking / (4.0 * nv);
// The reflected ray points the shader toward a horizon or sky color.
float3 sky = VoyageSkyGradient(reflect(-view, normal));
...
float reflection = lerp(Fresnel(nv), 1.0, _ReflectionStrength);
float3 color = lerp(scatter, sky, reflection * (1.0 - 0.67 * aerated));`,
  note: "Every facet reflects a different patch of sky. Only facets tilted so that the halfway vector lines up with the normal send the sun itself back to the camera.",
};

export const shelf: Snippet = {
  file: "Scripts/ProceduralIslands.cs · GetShoreHeights / AddShelf",
  code: `const int mapSize = 1024;
for (int i = 0; i < heights.Length; i++) heights[i] = -7f;
foreach (Island island in islands)
    ... heights[index] = Mathf.Max(heights[index], TerrainHeight(island, local));

// Distances to the coastline, then a shallow shelf around every island.
float[] distance = ComputeShoreDistance(heights, mapSize, spacing);
AddShelf(heights, distance, mapSize, spacing, extent);

static void AddShelf(float[] heights, float[] distance, ...)
{
    float d = distance[i];
    float floor = -1.0f - 2.2f * Smooth(0f, 30f, d) - 3.8f * Smooth(30f, 50f, d);
    // Sand bars and reef heads, so waves break unevenly along the coast.
    float bars = Mathf.PerlinNoise(wx * 0.045f + 13.1f, wz * 0.045f + 7.7f)
        + 0.5f * Mathf.PerlinNoise(wx * 0.13f + 3.3f, wz * 0.13f + 41.9f) - 0.75f;
    floor += 0.8f * bars * Smooth(6f, 12f, d) * (1f - Smooth(30f, 46f, d));
    // Stay below the still-water line so the coastline itself does not move.
    heights[i] = Mathf.Max(heights[i], Mathf.Min(-0.15f, floor));
}`,
  note: "The shelf only exists in the simulation's height map. The island mesh you see is unchanged, but waves now feel a gently rising floor and start to break offshore.",
};

export const zones: Snippet = {
  file: "CoastalWater.compute · SpectralOcean.shader",
  code: `// Water within FreeZone metres of the coast evolves freely. Between FreeZone
// and BeltEnd it is pulled toward the open sea; beyond that it is prescribed.
static const float FreeZone = 40.0;
static const float BeltEnd = 62.0;

float Ocean(int2 i)
{
    float2 p = _Region.xy + (i + 0.5) * _Dx;
    // Only the longest FFT band and the swell drive the solver.
    float a = _FFT.SampleLevel(sampler_FFT, float3(p / _Lengths.x + 0.5 / 64.0, 0), 0).y;
    return a + CoastSwell(p, _CoastTime);
}

// Integrate: relaxation belt
float blend = smoothstep(FreeZone, BeltEnd, dist);
if (blend > 0)
{
    float target = Ocean(i) * lerp(_Surge, 1.0, blend);
    eta = lerp(eta, target, 1.0 - exp(-_Dt * 9.0 * blend));
    q *= exp(-_Dt * 3.0 * blend);
}

// SpectralOcean.shader: the visible mesh hands back to open ocean
amplitudeScale = smoothstep(44.0, 60.0, distance);`,
  note: "Short wind waves steepen into false breaking in the shallow-water equations, so the solver only receives the long band and the swell. The shader draws the short waves on top.",
};

export const flux: Snippet = {
  file: "Resources/CoastalWater.compute · Flux / Integrate",
  code: `float Discharge(float q, float a, float b, float za, float zb)
{
    // Both columns must share a submerged face. A higher water surface
    // can flood a dry neighbour, but no water can drain out of an empty cell.
    float h = max(0.0, max(a,b) - max(za,zb));
    float drag = 0.08 + 0.055 * abs(q) / max(0.012, h*h);
    q = (q + 9.81 * h * (a-b) * _Dt / _Dx) / (1 + drag * _Dt);
    float donor = max(0.0, q > 0 ? a-za : b-zb);
    float limit = min(4.5 * h, 0.249 * donor * _Dx / _Dt);
    float dry = 0.003 + 0.001 * max(abs(za), abs(zb));
    return h < dry ? 0.0 : clamp(q, -limit, limit);
}

[numthreads(8,8,1)]
void Flux(uint3 id : SV_DispatchThreadID)
{
    _WriteFaces[i] = float4(
        Discharge(s.y, s.x, _State[e].x, bed, _Bed[e]),
        Discharge(s.z, s.x, _State[n].x, bed, _Bed[n]), 0, 0);
}

[numthreads(8,8,1)]
void Integrate(uint3 id : SV_DispatchThreadID)
{
    float2 q = _Faces[i].xy;
    float2 back = float2(_Faces[i - int2(1,0)].x, _Faces[i - int2(0,1)].y);
    float rise = (back.x + back.y - q.x - q.y) / _Dx;   // inflow − outflow
    float eta = s.x + rise * _Dt;
    ...
}`,
  note: "State per cell: surface elevation η and the discharge q across its east and north faces. Flux updates the faces from the height difference; Integrate updates η from what flowed in minus what flowed out.",
};

export const breaking: Snippet = {
  file: "Resources/CoastalWater.compute · Integrate",
  code: `// Crests slamming into rock: fast-rising water against a cliff face.
float cliffFace = smoothstep(0.35, 1.0, length(bedSlope));
float impact = smoothstep(0.3, 1.5, rise) * (1.0 - smoothstep(1.2, 4.8, depth)) * cliffFace;
// Waves break at their front, where the water level is rising.
float front = smoothstep(0.22, 0.6, rise);
// A wave breaks when water at its crest moves at a large fraction
// of the wave speed and its face is steep.
float froude = length(velocity) / sqrt(9.81 * max(depth, 0.05));
float bore = smoothstep(0.42, 0.85, froude) * smoothstep(0.10, 0.30, length(slope))
    * (1.0 - smoothstep(1.8, 3.2, depth)) * front;
// Depth-limited breaking: a crest taller than about 0.4 of the
// still-water depth spills over.
float depthLimited = stillDepth > 0.05
    ? smoothstep(0.50, 0.78, eta / stillDepth)
      * (1.0 - smoothstep(2.6, 3.6, stillDepth)) * front : 0.0;
float breaking = max(max(max(impact, 0.5 * wash), bore), depthLimited) * zone;`,
  note: "Three independent tests, combined with max(). Each one fires at a different place on the same wave: against cliffs, on steep fast fronts, and over shallow bars.",
};

export const foam: Snippet = {
  file: "Resources/CoastalWater.compute · Integrate",
  code: `float2 velocity = 0.5 * (q + back) / max(depth, 0.10);
// Semi-Lagrangian advection: look upstream for the foam that arrives here.
float2 uv = (i + 0.5 - velocity * (_Dt / _Dx)) / _Size;
float history = _Foam.SampleLevel(sampler_Foam, uv, 0).x;
...
// Spent foam thins to lace between waves and drifts with the currents.
float foam = history * exp(-_Dt * (0.45 + 0.6 * (1-zone)));
foam += (1-foam) * (1-exp(-_Dt * 3.5 * breaking));
...
_WriteFoam[i] = float4(foam, visibleBreak, velocity);`,
  note: "SpectralOcean.shader's InteractionFoam reads the foam and velocity back and stretches a procedural bubble texture along the flow, which is what draws the narrow streaks.",
};

export const smoothing: Snippet = {
  file: "Resources/CoastalWater.compute · Integrate",
  code: `// Filter the visible breaker signal over time. Keep the instantaneous
// source for foam production and the true velocity for advection.
float previousBreak = _Foam[i].y;
float response = breaking > previousBreak ? 0.055 : 0.16;
float visibleBreak = lerp(breaking, previousBreak, exp(-_Dt / response));
_WriteFoam[i] = float4(foam, visibleBreak, velocity);`,
  note: "An asymmetric low-pass filter: it rises in about 55 ms so the crest stays sharp, and lets go over about 160 ms so a single noisy cell cannot blink on and off.",
};

export const camera: Snippet = {
  file: "Scripts/VoyageCamera.cs · Update",
  code: `public float speed = 18f;
public float turnSpeed = 90f;

void Update()
{
    bool reset = keys.rKey.wasPressedThisFrame;
    float turn = keys.eKey.ReadValue() - keys.qKey.ReadValue();
    float x = keys.dKey.ReadValue() - keys.aKey.ReadValue();
    float z = keys.wKey.ReadValue() - keys.sKey.ReadValue();
    if (reset)
    {
        ResetView();   // back to the start position and rotation
        return;
    }
    transform.Rotate(Vector3.up, turn * turnSpeed * Time.deltaTime, Space.World);
    // Flatten the view direction so looking down never moves you downward.
    Vector3 forward = Vector3.ProjectOnPlane(transform.forward, Vector3.up).normalized;
    Vector3 direction = forward * z + Vector3.Cross(Vector3.up, forward) * x;
    // Diagonals are no faster than straight travel.
    transform.position += Vector3.ClampMagnitude(direction, 1f) * (speed * Time.deltaTime);
}`,
  note: "Rotation happens around the world's up axis, so turning never tilts the horizon. The camera keeps its height; only x and z change.",
};

export const frameUpload: Snippet = {
  file: "Scripts/OceanSurface.cs · LateUpdate",
  code: `void LateUpdate()
{
    // Recenter the mesh a little ahead of the camera, snapped to the
    // vertex spacing so vertices land on the same world points.
    Vector3 centre = follow.position + ahead;
    transform.position = new Vector3(
        Mathf.Round(centre.x / InnerSpacing) * InnerSpacing, 0f,
        Mathf.Round(centre.z / InnerSpacing) * InnerSpacing);

    Evaluate(Time.time);   // four 64 × 64 inverse FFTs on the CPU
    // Upload each band to its own texture slice so the shader can combine them.
    for (int i = 0; i < bands.Length; i++)
    {
        displacement.SetPixels(bands[i].Displacement, i);
        slopes.SetPixels(bands[i].Slopes, i);
    }
    displacement.Apply();
    slopes.Apply();
    UpdateInteractionFoam(Time.time);   // steps the coast (next tab)
}`,
  note: "Everything on this list runs on the CPU, then Apply() copies the arrays to the GPU in one go. Shortened: the 'ahead' offset and material settings are left out.",
};

export const coastAdvance: Snippet = {
  file: "Scripts/CoastalWater.cs · Advance",
  code: `// dt = min(1/30 s, the stable step for the cell size)
public void Advance(float delta, Material ocean)
{
    elapsed = Mathf.Min(elapsed + delta, 5 * dt);   // catch up at most 5 steps
    while (elapsed >= dt)
    {
        simTime += dt;
        solver.SetTexture(flux, "_State", state);
        solver.Dispatch(flux, groups, groups, 1);
        solver.SetTexture(integrate, "_State", state);
        solver.SetTexture(integrate, "_WriteState", nextState);
        solver.Dispatch(integrate, groups, groups, 1);
        (state, nextState) = (nextState, state);   // ping-pong
        (foam, nextFoam) = (nextFoam, foam);
        elapsed -= dt;
    }
    Shader.SetGlobalTexture("_CoastState", state);
    ocean.SetTexture("_FoamDensity", foam);
}`,
  note: "The CPU only queues work here. groups = 1024 / 8 = 128, so each Dispatch covers 128 × 128 thread groups of 8 × 8 cells. No water data comes back to the CPU.",
};
