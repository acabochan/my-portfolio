"use client";

import Link from "next/link";
import { flushSync } from "react-dom";
import { Activity, useEffect, useRef, useState } from "react";
import * as S from "./snippets";
import { Bridge, Chapter, CodePanel, M, MediaSlot, Prose, StepFigure } from "./ui";
import { FftBands, OneWave, Spectrum, SwellSets, Whitecaps } from "./figures/waves";
import { Outline, Placement, Terrain, Vegetation } from "./figures/islands";
import { Clouds, Mist, Reflections, SkyLight } from "./figures/atmosphere";
import { Seabed, ShallowWater, Smoothing, Zones } from "./figures/coast";
import { ControlsMap } from "./figures/closing";
import { FramePipeline, RunsOn } from "./figures/pipeline";
import { Credits, FoamPatternStrip, GroundMaterials, NextSteps, VegetationModels } from "./galleries";

const chapters = [
  { id: "top", n: "", title: "Introduction" },
  { id: "problem", n: "", title: "The Problem" },
  { id: "waves", n: "01", title: "Water & waves" },
  { id: "islands", n: "02", title: "Islands" },
  { id: "atmosphere", n: "03", title: "Sky & atmosphere" },
  { id: "coast", n: "04", title: "The coast" },
  { id: "controls", n: "05", title: "Controls" },
  { id: "next", n: "06", title: "Next steps" },
  { id: "credits", n: "07", title: "Credits" },
];

const WAVE_WIDTH = 1120, WAVELENGTH = 40, AMPLITUDE = 6, STEP = 10;
/** y = 10 − A·sin(2πx/λ + φ), as cubic Béziers (Hermite form), so every phase has the same commands and can be tweened. */
function wavePath(phase: number) {
  const k = (2 * Math.PI) / WAVELENGTH;
  const y = (x: number) => 10 - AMPLITUDE * Math.sin(k * x + phase);
  const dy = (x: number) => -AMPLITUDE * k * Math.cos(k * x + phase);
  let d = `M0 ${y(0).toFixed(2)}`;
  for (let x = 0; x < WAVE_WIDTH; x += STEP) {
    const x1 = x + STEP, h = STEP / 3;
    d += ` C${(x + h).toFixed(2)} ${(y(x) + h * dy(x)).toFixed(2)} ${(x1 - h).toFixed(2)} ${(y(x1) - h * dy(x1)).toFixed(2)} ${x1} ${y(x1).toFixed(2)}`;
  }
  return d;
}
const wave = wavePath(0);
// eight phases around one full cycle; the last equals the first, so the loop is seamless
const waveFrames = Array.from({ length: 9 }, (_, i) => wavePath((i / 8) * -2 * Math.PI)).join(";");

/** The resting wave drifts slowly to the right; skipped when reduced motion is on. */
function WavePath({ stroke, style, moving }: { stroke: string; style?: React.CSSProperties; moving: boolean }) {
  return (
    <path d={wave} stroke={stroke} vectorEffect="non-scaling-stroke" style={style}>
      {moving && <animate attributeName="d" values={waveFrames} dur="6s" repeatCount="indefinite" />}
    </path>
  );
}

function slideTo(from: number, to: number, setActive: (index: number) => void) {
  const jump = () => {
    flushSync(() => setActive(to));
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  const direction = to > from ? 1 : -1;
  if (from === to || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    jump();
    return;
  }
  if (!document.startViewTransition) {
    jump();
    document.getElementById(chapters[to].id)?.animate([{ transform: `translateX(${direction * 100}vw)` }, { transform: "none" }],
      { duration: 420, easing: "ease-out" });
    return;
  }
  const root = document.documentElement;
  root.style.setProperty("--voyage-slide", `${direction * 100}%`);
  const transition = document.startViewTransition(jump);
  transition.finished.finally(() => root.style.removeProperty("--voyage-slide"));
}

function ChapterNav({ active, setActive }: { active: number; setActive: (index: number) => void }) {
  const last = chapters.length - 1;
  const [moving, setMoving] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMoving(!query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  // Remember where the fill came from, so each dot fills as the wave reaches it.
  const fromRef = useRef(active);
  const from = fromRef.current;
  useEffect(() => {
    fromRef.current = active;
  }, [active]);
  const FILL_MS = 700;
  const dotDelay = (i: number) => {
    if (active === from) return 0;
    const t = (i - from) / (active - from);
    return t > 0 && t <= 1 ? Math.round(t * FILL_MS * 0.85) : 0;
  };

  useEffect(() => {
    function navigate(event: KeyboardEvent) {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      if (event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable], [role=slider], [role=tablist], pre")) return;
      const offset = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      if (!offset || !chapters[active + offset]) return;
      event.preventDefault();
      slideTo(active, active + offset, setActive);
    }
    window.addEventListener("keydown", navigate);
    return () => window.removeEventListener("keydown", navigate);
  }, [active, setActive]);

  return (
    <nav aria-label="Project chapters" className="voyage-nav">
      <span aria-hidden="true" className="voyage-number">{chapters[active].n}</span>
      <button aria-label="Previous chapter" disabled={!active} onClick={() => slideTo(active, active - 1, setActive)}>←</button>
      <div className="relative flex flex-1 items-center justify-between">
        <svg aria-hidden="true" viewBox="0 0 1120 20" preserveAspectRatio="none" className="absolute left-3 h-5 w-[calc(100%-24px)]" fill="none" strokeWidth="2">
          <WavePath stroke="#cfbdb5" moving={moving} />
          <WavePath
            stroke="currentColor"
            moving={moving}
            style={{
              clipPath: `inset(0 ${100 - (active / last) * 100}% 0 0)`,
              transition: moving ? `clip-path ${FILL_MS}ms cubic-bezier(.65,0,.25,1)` : undefined,
            }}
          />
        </svg>
        {chapters.map(({ id, title }, i) => (
          <a key={id} href={`#${id}`} onClick={(event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            slideTo(active, i, setActive);
          }} title={title} aria-label={title} aria-current={active === i ? "step" : undefined}
            className="relative grid h-11 w-6 place-items-center">
            <span
              className={`rounded-full border-2 border-[#d55555] motion-safe:transition-[background-color,width,height] motion-safe:duration-200 ${active === i ? "size-4" : "size-2.5"} ${i <= active ? "bg-[#d55555]" : "bg-[#f2ede7]"}`}
              style={{ transitionDelay: `${dotDelay(i)}ms` }}
            />
          </a>
        ))}
      </div>
      <button aria-label="Next chapter" disabled={active === last} onClick={() => slideTo(active, active + 1, setActive)}>→</button>
    </nav>
  );
}

export default function VoyageLesson() {
  const [active, setActive] = useState(0);
  const current = chapters[active].id;
  return (
    <>
      <ChapterNav active={active} setActive={setActive} />
      {current === "top" && (
      <div id="top" className="flex min-h-svh flex-col pb-16">
        <header className="relative isolate flex min-h-80 flex-1 items-end bg-[#04081c]">
          <video autoPlay muted loop playsInline poster="/images/procedural-voyage/poster.jpg"
            src="/images/procedural-voyage/hero.mp4" aria-hidden="true"
            className="absolute inset-0 -z-20 size-full object-cover" />
          <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/80 via-black/15 to-transparent" />
          <h1 className="max-w-[18ch] p-[4vw] font-[Maragsa,Georgia,serif] text-[clamp(2.3rem,6vw,6.5rem)] leading-[1.02] text-[#fffaf3]">Real Time Procedural Ocean & Island Generator</h1>
        </header>
      </div>
      )}
      <main hidden={active === 0} className="mx-auto max-w-7xl px-6 pb-16 md:px-12 lg:px-16">
        {current === "problem" && (
        <section id="problem" className="flex min-h-[calc(100svh-4rem)] flex-col justify-center py-16 lg:pl-36">
          <h2 className="font-[Maragsa,Georgia,serif] text-5xl text-[#d55555]">The Problem</h2>
          <p className="mt-6 max-w-3xl text-2xl leading-snug md:text-4xl">
            <strong>How can we create a realistic ocean that dynamically adapts to procedurally generated islands?</strong>
          </p>
          <Prose>
            <p>Every new island seed produces a different terrain, coastline, and underwater landscape. Traditional approaches that rely on predefined wave patterns or hand-painted foam maps cannot accommodate these constantly changing environments.</p>
            <p>The challenge was to develop a real-time ocean system that responds naturally to its surroundings, maintaining rolling swells in deep water while allowing waves to bend, break, and generate foam as they approach any procedurally generated shoreline.</p>
          </Prose>
        </section>)}

        {/* ---------------- 01 waves ---------------- */}
        <Activity mode={current === "waves" ? "visible" : "hidden"}>
        <Chapter id="waves" number="01" title="Water and waves" question="How does one sine wave become an ocean?">
          <Prose>
            <p>
              A single sine wave gives me a moving ridge. Amplitude controls its height, wavelength controls the distance between crests, and the period
              is how long I wait for the next crest. One rhythm looks mechanical, so I combine waves at several scales.
            </p>
          </Prose>
          <StepFigure
            title="From one wave to many"
            steps={[
              {
                label: "One wave",
                figure: <OneWave />,
                caption: (
                  <p>
                    <M>h = A sin(2π(s/λ − t/T) + φ)</M>. <em>s</em> is distance along the travel direction, <em>t</em> is time and φ shifts where the
                    wave starts. Follow the black crest: after one period it has moved exactly one wavelength.
                  </p>
                ),
                code: S.coastSwell,
                highlight: S.hl(S.coastSwell, "float s =", "phase1 =", "0.62 * sin"),
              },
              {
                label: "Sets",
                figure: <SwellSets />,
                caption: (
                  <p>
                    The coastal swell adds two sines with periods of <strong>8 and 8.9 seconds</strong>, weighted 62% and 38%. When their peaks line up
                    the swell grows; when a peak meets a trough it weakens. That beat is why bigger waves arrive in sets with lulls between them.
                  </p>
                ),
                code: S.coastSwell,
                highlight: S.hl(S.coastSwell, "w1 =", "w2 =", "phase1", "phase2", "float e =", "shaped ="),
              },
              {
                label: "Spectrum",
                figure: <Spectrum />,
                caption: (
                  <p>
                    For the open ocean the C# code uses two directional JONSWAP spectra, one for wind waves and one for swell. A spectrum says how much
                    energy sits at each frequency. Each component gets a random phase and advances at the deep-water rate <M>ω = √(gk)</M>, so shorter
                    waves cycle faster. Drag <em>k</em> to see what wavelength and period a component has.
                  </p>
                ),
                code: S.spectrum,
                highlight: S.hl(S.spectrum, "Mathf.Sqrt(Gravity * k)", "float wind", "float swell", "float phase"),
              },
              {
                label: "Four bands",
                figure: <FftBands />,
                caption: (
                  <p>
                    A 2D inverse FFT turns the components into height grids. Four 64 × 64 grids tile patches <strong>251, 89, 31 and 11</strong> units
                    across: those are repeat distances, not wavelengths. This figure is a 1D slice; toggle a band off to see what it contributes.
                  </p>
                ),
                code: S.bands,
                highlight: S.span(S.bands, "bands = new[]", "};").concat(S.hl(S.bands, "InverseTransform(")),
              },
              {
                label: "Whitecaps",
                figure: <Whitecaps />,
                caption: (
                  <p>
                    C# uploads displacement and slope textures, and the GPU moves each vertex up <em>and</em> sideways. Sideways motion squeezes the
                    surface at crests. Where it is compressed hard (the Jacobian drops below 0.76), open-water whitecaps appear.
                  </p>
                ),
                code: S.jacobian,
                highlight: S.hl(S.jacobian, "jacobian", "displacement.a", "inverseScale;"),
              },
            ]}
          />
          <RunsOn
            steps="Steps 2 and 7"
            cpu={[
              <>Every frame, C# evaluates the four 64 × 64 FFT bands and the JONSWAP phases.</>,
              <>It writes each band into one slice of a displacement and a slope texture array, and <M>Apply()</M> uploads both.</>,
            ]}
            gpu={[
              <>The ocean vertex shader moves a 640 × 640 grid (about 820,000 triangles) with the two longest bands.</>,
              <>The pixel shader uses all four bands for the normals and the Jacobian whitecaps.</>,
            ]}
          />
          <MediaSlot name="waves" caption="Open water away from the islands: the long swell rolling underneath, with shorter waves breaking up the surface." />
          <Bridge>These waves can travel across open water. To make them respond to land, I first need to describe the land.</Bridge>
        </Chapter>
        </Activity>

        {/* ---------------- 02 islands ---------------- */}
        <Activity mode={current === "islands" ? "visible" : "hidden"}>
        <Chapter id="islands" number="02" title="Island generation" question="How do the same rules create different islands?">
          <Prose>
            <p>
              I start with a seed and a few placement rules, then shape each island from a grid of points. The same terrain data later tells me where
              plants can grow and where water will meet rock.
            </p>
          </Prose>
          <StepFigure
            title="From a seed to a coastline"
            steps={[
              {
                label: "Place",
                figure: <Placement />,
                caption: (
                  <p>
                    A seeded random generator proposes centers and radii (19 to 39 units). A candidate needs more room than the two radii plus a nine-unit
                    gap, or it is rejected and another is drawn. After 260 failed attempts an island is skipped, so crowded settings make fewer islands.
                  </p>
                ),
                code: S.tryPlace,
                highlight: S.hl(S.tryPlace, "Next(random, 19f, 39f)", "attempt < 260", "Mathf.Sqrt(Next", "radius + other.Radius + 9f"),
              },
              {
                label: "Outline",
                figure: <Outline />,
                caption: (
                  <p>
                    Distance from the center alone gives a circle. <strong>Domain warping</strong> nudges each sample point with Perlin noise before
                    measuring, which bends the outline. Two more noise octaves carve broad bays and smaller coves. Sea level stays at y = 0.
                  </p>
                ),
                code: S.buildIsland,
                highlight: S.hl(S.buildIsland, "var warped", "Noise(offset, p, 2.4f)", "float bays", "Noise(offset, warped, 6.5f)", "float edge", "float inland"),
              },
              {
                label: "Terrain",
                figure: <Terrain />,
                caption: (
                  <p>
                    Height rules widen or narrow the beach, raise limestone peaks as overlapping domes and drop the edges below the sea. The grid becomes a
                    triangle mesh. Drag the section line to see the profile. (The browser version skips the gullies, ledges and boulders.)
                  </p>
                ),
                code: S.buildIsland,
                highlight: S.hl(S.buildIsland, "float shelf", "shelf +=", "float dome", "float rise", "InverseLerp(", "float rock", "float height"),
              },
              {
                label: "Plants",
                figure: <Vegetation />,
                caption: (
                  <p>
                    For each candidate spot: sample the ground height, estimate slope from neighboring heights, and read a noise <em>moisture</em> map.
                    The rules leave rock exposed, cluster plants where it is damp and gentle, and allow the odd hanging plant on a steep, wet face.
                  </p>
                ),
                code: S.vegetation,
                highlight: S.hl(S.vegetation, "p.y < 1.5f", "float slope", "float moisture", "if (slope > 44f)", "Lerp(2.15f"),
              },
            ]}
          />
          <RunsOn
            steps="Steps 0 and 5"
            cpu={[
              <>Once per seed: placement, height rules and plant rules, all in C#.</>,
              <>Each island becomes a mesh of 32,761 vertices and 64,800 triangles at the default resolution.</>,
              <>The same pass samples the 1024 × 1024 seabed height and shore distance maps for the coast.</>,
            ]}
            gpu={[
              <>Every frame the terrain shader blends five ground texture sets per pixel by height and slope.</>,
              <>Plants use an alpha-tested foliage shader. Both write depth for the water and mist to use.</>,
            ]}
          />
          <GroundMaterials />
          <VegetationModels />
          <MediaSlot name="islands" caption="Reload islands, again and again at sunset: every new seed puts new cliffs, sea stacks and green islets in new places." />
          <Bridge>The geometry gives each island a silhouette. Lighting and mist tell us how far away it is.</Bridge>
        </Chapter>
        </Activity>

        {/* ---------------- 03 atmosphere ---------------- */}
        <Activity mode={current === "atmosphere" ? "visible" : "hidden"}>
        <Chapter id="atmosphere" number="03" title="Sky, clouds & atmosphere" question="How does the scene feel connected?">
          <Prose>
            <p>
              Watch three places while the sun moves: the horizon changes color, the reflection slides across the waves, and distant cliffs lose
              contrast in the haze. All three read from the same lighting controls.
            </p>
          </Prose>
          <StepFigure
            title="One set of lighting values, many shaders"
            steps={[
              {
                label: "Sky & light",
                figure: <SkyLight />,
                caption: (
                  <p>
                    The vertical view direction blends horizon and overhead colors. Sun elevation controls warmth, and the day/night blend swaps the
                    light, ambient fill and sky colors. Unity passes these to every shader as shared global parameters.
                  </p>
                ),
                code: S.lighting,
                highlight: S.hl(S.lighting, "float warm", "Color horizon", "Color zenith", "SetGlobal", "pow(elevation, 0.62)"),
              },
              {
                label: "Clouds",
                figure: <Clouds />,
                caption: (
                  <p>
                    The sky shader intersects each view ray with curved cloud layers. Stretched noise makes high cirrus; broad moving noise plus finer edge
                    detail makes lower cumulus. Looking up the cumulus layer <em>toward the sun</em> also dims sunlight on the sea beneath a cloud.
                  </p>
                ),
                code: S.clouds,
                highlight: S.hl(S.clouds, "float b = dot", "float travel", "float broad", "0.18 * VoyageCloudNoise", "edgeDetail", "projected", "return 1.0 - strength"),
              },
              {
                label: "Mist",
                figure: <Mist />,
                caption: (
                  <p>
                    The mist pass takes up to 32 samples along each view ray at half resolution. Every step adds scattered light and reduces how much light
                    from farther away reaches the camera. Density falls with height so the haze hugs the sea.
                  </p>
                ),
                code: S.mist,
                highlight: S.hl(S.mist, "float falloff", "stepSize =", "float stepT", "scatter +=", "transmittance *="),
              },
              {
                label: "Reflections",
                figure: <Reflections />,
                caption: (
                  <p>
                    Different wave slopes reflect different parts of the sky. Moving the sun changes which facets catch it, creating the shifting path of
                    highlights.
                  </p>
                ),
                code: S.reflection,
                highlight: S.hl(S.reflection, "float3 normal", "float3 halfway", "float glint", "reflect(-view, normal)"),
              },
            ]}
          />
          <RunsOn
            steps="Steps 1, 6 and 8"
            cpu={[
              <>C# computes the sun, ambient, horizon and overhead colours, only when the light changes.</>,
              <>It sets them as global shader values, so the sky, water, terrain and mist all read the same numbers.</>,
            ]}
            gpu={[
              <>The sky shader fills the background, intersecting each view ray with the cloud layers.</>,
              <>The mist is a render pass before post-processing: up to 32 steps at half resolution, then a depth-aware composite.</>,
              <>The water shader reflects the same sky gradient and adds the sun glint.</>,
            ]}
          />
          <MediaSlot name="atmosphere" caption="One view through the day: the sun lowers, the sky warms toward sunset, then night falls and the moon lays a path on the water." />
          <Bridge>Now watch the light on a crest as it reaches shallow water. The shape of the wave starts to depend on what&apos;s underneath it.</Bridge>
        </Chapter>
        </Activity>

        {/* ---------------- 04 coast ---------------- */}
        <Activity mode={current === "coast" ? "visible" : "hidden"}>
        <Chapter id="coast" number="04" title="The coast" question="Why do waves break around the rocks?">
          <Prose>
            <p>
              An open-ocean wave knows nothing about a particular rock. Near land I switch to a grid that knows the seabed height and tracks how much
              water flows between neighboring cells. That gives every new island a coastline the water can respond to.
            </p>
          </Prose>
          <StepFigure
            title="A shallow-water solver around every island"
            steps={[
              {
                label: "Seabed",
                figure: <Seabed />,
                caption: (
                  <p>
                    The generated terrain is sampled into a 1024 × 1024 height map with a distance to shore. A shallow underwater shelf with irregular
                    bars is added to the <em>simulation</em> map only, so waves break offshore without changing the island you see.
                  </p>
                ),
                code: S.shelf,
                highlight: S.hl(S.shelf, "mapSize = 1024", "ComputeShoreDistance", "float floor", "float bars", "floor +=", "Mathf.Min(-0.15f"),
              },
              {
                label: "Hand-off",
                figure: <Zones />,
                caption: (
                  <p>
                    The longest FFT band and the same sine swell drive the grid&apos;s outer edge. The solver is pulled toward those heights between 40
                    and 62 units from shore, while the visible mesh fades back to open ocean between 44 and 60. The overlap hides the seam.
                  </p>
                ),
                code: S.zones,
                highlight: S.hl(S.zones, "FreeZone = 40", "BeltEnd = 62", "return a + CoastSwell", "float blend", "eta = lerp", "smoothstep(44.0, 60.0"),
              },
              {
                label: "Flow",
                figure: <ShallowWater mode="flow" />,
                caption: (
                  <p>
                    A compute shader runs two passes each step. <M>Flux</M> computes flow across cell edges from surface-height differences, depth and drag.
                    <M>Integrate</M> updates the surface from inflow minus outflow. A high surface can flood a dry neighbor, but a dry cell can&apos;t give
                    water it doesn&apos;t have. This figure runs the same two functions in one dimension.
                  </p>
                ),
                code: S.flux,
                highlight: S.hl(S.flux, "float h = max", "q = (q + 9.81", "float limit", "Discharge(s.y", "float rise", "float eta ="),
              },
              {
                label: "Breakers",
                figure: <ShallowWater mode="break" />,
                caption: (
                  <p>
                    Three tests look for breaking: fast-rising water against cliffs, steep fast-moving fronts, and crests that are tall compared with the
                    local depth. They fire at different places along the same wave. Switch to <em>Cliff</em> to see the impact test.
                  </p>
                ),
                code: S.breaking,
                highlight: S.hl(S.breaking, "float impact", "float bore", "float froude", "smoothstep(0.50, 0.78", "float breaking"),
              },
              {
                label: "Foam trail",
                figure: <ShallowWater mode="foam" />,
                caption: (
                  <p>
                    The simulation looks upstream for last frame&apos;s foam, carries it with the current and lets it fade. The surface shader then draws
                    narrow strands along the flow, and separate spray particles appear at impacts.
                  </p>
                ),
                code: S.foam,
                highlight: S.hl(S.foam, "float2 uv", "float history", "float foam =", "foam +="),
              },
              {
                label: "The artifact",
                figure: <Smoothing />,
                caption: (
                  <p>
                    Early versions showed rows of dots as a wave broke. I averaged neighboring samples and softened how quickly the breaker signal turns on
                    and off. That cuts the flicker, but too much smoothing would erase the sharp edge of the crest. Try a long rise time and watch the
                    crest arrive late. A repeating pattern can still show on larger waves.
                  </p>
                ),
                code: S.smoothing,
                highlight: S.hl(S.smoothing, "float response", "float visibleBreak"),
              },
            ]}
          />
          <RunsOn
            steps="Steps 0, 3, 4 and 7"
            cpu={[
              <>Once per seed: builds the simulation seabed with its offshore shelf and the distance to shore.</>,
              <>Every frame it only queues work: fixed steps of at most 1/30 s, two dispatches each. Nothing is read back.</>,
            ]}
            gpu={[
              <>The <M>Flux</M> and <M>Integrate</M> compute kernels run over 1024 × 1024, about a million cells, ping-ponging between textures.</>,
              <>Breaking, foam advection and the breaker smoothing all happen inside those kernels.</>,
              <>The ocean shader reads the result directly to blend heights near shore and draw foam.</>,
            ]}
          />
          <FoamPatternStrip />
          <MediaSlot name="coast" caption="Waves reaching the rocks: foam builds where each crest breaks against the shore, then trails off as the water pulls back." />
        </Chapter>
        </Activity>

        {/* ---------------- 05 controls ---------------- */}
        <Activity mode={current === "controls" ? "visible" : "hidden"}>
        <Chapter id="controls" number="05" title="Controls" question="How do you move around, and what can you change?">
          <Prose>
            <p>
              The scene runs as a small flight over the archipelago. The camera glides at a fixed height, so you can look across the water and
              watch waves arrive without ever dipping under the surface. A panel in the corner changes the light and rebuilds the islands.
            </p>
            <p>
              The map below follows the same rules as the Unity camera: same keys, same speed, same turn rate. Click it and fly around, or hold the
              keys on the panel.
            </p>
          </Prose>
          <div className="mt-10">
            <ControlsMap />
          </div>

          <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <div className="space-y-5 text-[15px] leading-relaxed text-[#382d2a]">
              <div>
                <h3 className="mb-1 text-[17px] font-semibold text-[#04081c]">Camera</h3>
                <ul className="space-y-1.5">
                  <li><M>W</M> <M>S</M> move forward and back, <M>A</M> <M>D</M> slide left and right, at 18 units a second.</li>
                  <li><M>Q</M> <M>E</M> turn left and right at 90° a second, around the world&apos;s up axis, so the horizon stays level.</li>
                  <li><M>R</M> snaps back to where the camera started.</li>
                  <li>
                    Movement follows where you&apos;re facing, flattened onto the water plane, so looking down never moves you downward. Diagonals are
                    capped so <M>W</M>+<M>D</M> is no faster than <M>W</M> alone.
                  </li>
                </ul>
              </div>
              <div>
                <h3 className="mb-1 text-[17px] font-semibold text-[#04081c]">Panel</h3>
                <ul className="space-y-1.5">
                  <li><strong>Day / Night</strong> eases the lighting blend over about two seconds. Night drops the moon to 26°.</li>
                  <li><strong>Sun direction</strong> (0–360°) and <strong>Elevation</strong> (5–85°) feed the same lighting values as chapter 03.</li>
                  <li>
                    <strong>Reload islands</strong> picks a new random seed, rebuilds the islands, seabed and shore map, and resets the camera. Changing
                    the seed changes where the water is shallow, so foam appears in new places without hand-animating a single shoreline.
                  </li>
                </ul>
              </div>
            </div>
            <div className="min-w-0">
              <CodePanel snippet={S.camera} highlight={S.hl(S.camera, "ProjectOnPlane", "Vector3.Cross", "ClampMagnitude", "transform.Rotate")} />
            </div>
          </div>

          <MediaSlot name="controls" caption="Flying with WASD and Q/E across the archipelago, then turning in toward an island as waves break around it." />

          <FramePipeline />

          <h3 className="mt-14 mb-4 text-[20px] font-semibold text-[#04081c]">Where the code lives</h3>
          <ul className="grid gap-x-8 gap-y-2 text-[14px] text-[#382d2a] sm:grid-cols-2">
            {[
              ["OceanSpectrum.cs", "JONSWAP spectra, FFT, Jacobian"],
              ["OceanSurface.cs", "four bands, mesh, spray"],
              ["CoastSwell.hlsl", "the two-sine swell"],
              ["ProceduralIslands.cs", "placement, terrain, plants, shore map"],
              ["PrototypeWorld.cs", "lighting, day and night"],
              ["VoyageSky.hlsl", "sky gradient and clouds"],
              ["SeaMistFeature.cs · VolumetricFog.shader", "half-res ray-marched mist"],
              ["CoastalWater.cs · .compute", "shallow-water solver and foam"],
              ["SpectralOcean.shader", "water shading, reflections, InteractionFoam"],
            ].map(([f, d]) => (
              <li key={f} className="flex gap-2 border-b border-dashed border-[#cfbdb5] py-1.5">
                <span className="font-mono text-[12.5px] text-[#d55555]">{f}</span>
                <span className="text-[#6a5550]">· {d}</span>
              </li>
            ))}
          </ul>
        </Chapter>
        </Activity>

        <Activity mode={current === "next" ? "visible" : "hidden"}>
        <Chapter id="next" number="06" title="Next steps" question="What would I build next?">
          <Prose>
            <p>
              The prototype answers its main question: waves now bend, break and leave foam on any coastline the seed produces. Next I want
              to put something on the water, let it reflect the islands, and let the biggest waves curl over.
            </p>
          </Prose>
          <NextSteps />
        </Chapter>
        </Activity>

        <Activity mode={current === "credits" ? "visible" : "hidden"}>
        <Chapter id="credits" number="07" title="Credits" question="Whose work this builds on">
          <Prose>
            <p>
              The textures and plant models come from artists who share their work for free, and the ocean and coast build on published methods.
              Thank you to all of them.
            </p>
          </Prose>
          <Credits />
        </Chapter>

        <div className="my-10 flex justify-end">
          <Link
            href="/code"
            className="group relative inline-flex overflow-hidden rounded-full border-2 border-[#d55555] px-6 py-3 text-[15.2px] font-medium text-[#d55555] transition-colors duration-300 hover:text-[#f2ede7]"
          >
            <span className="absolute inset-0 translate-y-full bg-[#d55555] transition-transform duration-300 ease-out group-hover:translate-y-0" />
            <span className="relative z-10">Back to Code</span>
          </Link>
        </div>
        </Activity>
      </main>
    </>
  );
}
