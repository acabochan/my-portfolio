"use client";

import { useId, useState, type ReactNode } from "react";
import * as S from "../snippets";
import { CodePanel, M, type Snippet } from "../ui";
import { terrainSnippet } from "../galleries";

const INK = "#04081c";
const CREAM = "#f2ede7";
const PAPER = "#f7f3ee";

type Lane = "cpu" | "gpu";
type Box = { id: string; lane: Lane; col: number; title: string; lines: [string, string] };

// col -1 is the "once per seed" column; 0..7 are the per-frame columns, left to right in time.
const boxes: Box[] = [
  { id: "seedCpu", lane: "cpu", col: -1, title: "Build islands", lines: ["meshes, plants", "shore maps"] },
  { id: "seedGpu", lane: "gpu", col: -1, title: "Upload, init", lines: ["seabed texture", "starting water"] },
  { id: "cam", lane: "cpu", col: 0, title: "Camera, light", lines: ["keys move camera", "sun, day/night"] },
  { id: "fft", lane: "cpu", col: 1, title: "FFT ocean", lines: ["4 bands, 64²", "upload textures"] },
  { id: "queue", lane: "cpu", col: 2, title: "Queue coast", lines: ["fixed time steps", "no readback"] },
  { id: "solver", lane: "gpu", col: 2, title: "Coastal solver", lines: ["1024² cells", "flux, integrate"] },
  { id: "terrain", lane: "gpu", col: 3, title: "Islands, plants", lines: ["5 ground sets", "write depth"] },
  { id: "sky", lane: "gpu", col: 4, title: "Sky", lines: ["gradient, clouds", "copy colour"] },
  { id: "ocean", lane: "gpu", col: 5, title: "Ocean surface", lines: ["640² grid moves", "reflect, refract"] },
  { id: "mist", lane: "gpu", col: 6, title: "Mist", lines: ["32 steps", "half resolution"] },
  { id: "screen", lane: "gpu", col: 7, title: "Screen", lines: ["post-processing", "present"] },
];

const BW = 110, BH = 64, PITCH = 122, X0 = 160, CPU_Y = 52, GPU_Y = 220;
const bx = (col: number) => (col < 0 ? 18 : X0 + col * PITCH);
const cx = (col: number) => bx(col) + BW / 2;
const boxY = (lane: Lane) => (lane === "cpu" ? CPU_Y : GPU_Y);

// Connectors: id → path + optional label.
const arrows: { id: string; d: string; label?: { x: number; y: number; text: string; anchor?: "start" | "middle" | "end" } }[] = [
  { id: "seed", d: `M${cx(-1)} ${CPU_Y + BH}V${GPU_Y - 2}`, label: { x: cx(-1) + 6, y: 170, text: "meshes, maps" , anchor: "start" } },
  { id: "c01", d: `M${bx(0) + BW} ${CPU_Y + BH / 2}H${bx(1) - 2}` },
  { id: "c12", d: `M${bx(1) + BW} ${CPU_Y + BH / 2}H${bx(2) - 2}` },
  { id: "light", d: `M${cx(0)} ${CPU_Y + BH}V184H${cx(4)}V${GPU_Y - 2}`, label: { x: (cx(2) + cx(4)) / 2, y: 178, text: "light values (every shader)" } },
  { id: "waves", d: `M${cx(1)} ${CPU_Y + BH}V150H${cx(5)}V${GPU_Y - 2}`, label: { x: cx(5) - 8, y: 144, text: "wave textures", anchor: "end" } },
  { id: "dispatch", d: `M${cx(2)} ${CPU_Y + BH}V${GPU_Y - 2}`, label: { x: cx(2) + 6, y: 196, text: "dispatch", anchor: "start" } },
  { id: "g23", d: `M${bx(2) + BW} ${GPU_Y + BH / 2}H${bx(3) - 2}` },
  { id: "g34", d: `M${bx(3) + BW} ${GPU_Y + BH / 2}H${bx(4) - 2}` },
  { id: "g45", d: `M${bx(4) + BW} ${GPU_Y + BH / 2}H${bx(5) - 2}` },
  { id: "g56", d: `M${bx(5) + BW} ${GPU_Y + BH / 2}H${bx(6) - 2}` },
  { id: "g67", d: `M${bx(6) + BW} ${GPU_Y + BH / 2}H${bx(7) - 2}` },
  { id: "coast", d: `M${cx(2)} ${GPU_Y + BH}V312H${cx(5)}V${GPU_Y + BH + 2}`, label: { x: (cx(2) + cx(5)) / 2, y: 328, text: "water height, flow, foam" } },
];

type Step = { label: string; boxes: string[]; arrows: string[]; title: string; caption: ReactNode; code: Snippet; highlight: [number, number][] };

const steps: Step[] = [
  {
    label: "New seed",
    boxes: ["seedCpu", "seedGpu"],
    arrows: ["seed"],
    title: "Once per seed",
    caption: (
      <p>
        When the scene starts, or <em>Reload islands</em> picks a new seed, C# builds everything that doesn&apos;t move: the island meshes (32,761
        vertices and 64,800 triangles each at the default resolution), the plants, and 1024 × 1024 maps of seabed height and distance to shore.
        Those upload once, and an init kernel fills the coastal grid with starting water. None of it repeats per frame.
      </p>
    ),
    code: S.shelf,
    highlight: S.hl(S.shelf, "mapSize = 1024", "ComputeShoreDistance"),
  },
  {
    label: "Camera, light",
    boxes: ["cam"],
    arrows: ["c01", "light"],
    title: "CPU · input and lighting",
    caption: (
      <p>
        Every frame starts on the CPU. The camera script reads the keys and moves the camera. The world script eases the day/night blend and, only
        when something changed, recomputes the sun, ambient and sky colours and sets them as global shader values. Every shader later in the frame
        reads those same values.
      </p>
    ),
    code: S.lighting,
    highlight: S.hl(S.lighting, "SetGlobal"),
  },
  {
    label: "FFT ocean",
    boxes: ["fft"],
    arrows: ["c01", "c12", "waves"],
    title: "CPU · open-ocean waves",
    caption: (
      <p>
        In <M>LateUpdate</M> the ocean script recentres the 640 × 640 water mesh just ahead of the camera, then runs the four 64 × 64 inverse FFTs from
        chapter 01. Each band goes into one slice of a texture array, and <M>Apply()</M> copies the displacement and slope arrays to the GPU. That
        is the one large CPU-to-GPU copy in each frame.
      </p>
    ),
    code: S.frameUpload,
    highlight: S.hl(S.frameUpload, "Evaluate(", "SetPixels", ".Apply()"),
  },
  {
    label: "Queue coast",
    boxes: ["queue"],
    arrows: ["c12", "dispatch"],
    title: "CPU · scheduling the coast",
    caption: (
      <p>
        The coast advances in fixed steps of at most 1/30 s, so the water behaves the same at any frame rate; after a hitch it catches up at most
        five steps. Each step only <em>queues</em> two compute dispatches and swaps the read and write textures. The CPU never waits for the
        result and never reads the water back.
      </p>
    ),
    code: S.coastAdvance,
    highlight: S.hl(S.coastAdvance, "elapsed = Mathf.Min", "Dispatch(", "ping-pong"),
  },
  {
    label: "Coastal solver",
    boxes: ["solver"],
    arrows: ["dispatch", "coast"],
    title: "GPU · compute",
    caption: (
      <p>
        On the GPU the <M>Flux</M> and <M>Integrate</M> kernels from chapter 04 each run over 1,048,576 cells in groups of 8 × 8. They write water
        height, flow, foam and breaking into textures that never leave the GPU. The ocean shader reads them later in the same frame.
      </p>
    ),
    code: S.flux,
    highlight: S.hl(S.flux, "float h = max", "float eta ="),
  },
  {
    label: "Islands",
    boxes: ["terrain"],
    arrows: ["g23", "g34"],
    title: "GPU · opaque geometry",
    caption: (
      <p>
        Drawing starts with the solid things. The terrain shader blends five ground texture sets per pixel by height and slope, and the plants use an
        alpha-tested foliage shader that cuts leaves out of their textures. Both write depth, which the water and the mist need later.
      </p>
    ),
    code: terrainSnippet,
    highlight: [],
  },
  {
    label: "Sky",
    boxes: ["sky"],
    arrows: ["light", "g34", "g45"],
    title: "GPU · background",
    caption: (
      <p>
        The sky fills only the pixels no island covered, with the gradient and cloud layers from chapter 03. Unity then copies the finished colour
        and depth into textures, because the water is about to look through itself.
      </p>
    ),
    code: S.clouds,
    highlight: S.hl(S.clouds, "float b = dot", "float broad"),
  },
  {
    label: "Ocean",
    boxes: ["ocean"],
    arrows: ["waves", "coast", "g45", "g56"],
    title: "GPU · the water",
    caption: (
      <p>
        The vertex shader moves the grid with the two longest FFT bands and, between 44 and 60 units from shore, hands over to the coastal
        solver&apos;s height. The pixel shader adds the shorter bands as surface detail, then Fresnel, sky reflection and sun glint. It reads the
        copied colour and depth to refract the seabed, and draws foam from the solver.
      </p>
    ),
    code: S.reflection,
    highlight: S.hl(S.reflection, "float3 normal", "reflect(-view, normal)"),
  },
  {
    label: "Mist, screen",
    boxes: ["mist", "screen"],
    arrows: ["g56", "g67"],
    title: "GPU · haze and finish",
    caption: (
      <p>
        A render pass inserted before post-processing ray-marches the mist at half resolution, up to 32 steps per pixel. A depth-aware composite
        blends it back at full size so cliff edges stay sharp. Post-processing finishes the image and the frame goes to the screen.
      </p>
    ),
    code: S.mist,
    highlight: S.hl(S.mist, "stepSize =", "transmittance *="),
  },
];

const stepOfBox = (id: string) => steps.findIndex((s) => s.boxes.includes(id));

export function FramePipeline() {
  const [active, setActive] = useState(2);
  const step = steps[active];
  const tabId = useId();
  const markerId = `${tabId}-arrow`.replace(/:/g, "");
  const markerHot = `${markerId}-hot`;
  const hatchId = `${markerId}-hatch`;

  return (
    <div className="my-12">
      <h3 className="mb-3 text-[20px] font-semibold text-[#04081c]">One frame, start to finish</h3>
      <div role="tablist" aria-label="Frame steps" className="mb-5 flex flex-wrap gap-x-5 gap-y-2 border-b border-[#cfbdb5]">
        {steps.map((s, i) => (
          <button
            key={s.label}
            id={`${tabId}-${i}`}
            role="tab"
            type="button"
            aria-selected={i === active}
            onClick={() => setActive(i)}
            className={`-mb-px border-b-2 pb-2 text-[14px] transition-colors ${
              i === active ? "border-[#d55555] text-[#d55555]" : "border-transparent text-[#6a5550] hover:text-[#04081c]"
            }`}
          >
            <span className="mr-1.5 tabular-nums">{i}</span>
            {s.label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-lg border border-[#cfbdb5] bg-[#f7f3ee] p-3">
        <svg viewBox="0 0 1140 350" className="block w-full min-w-[760px]" role="img" aria-label="Which steps of a frame run on the CPU and which on the GPU">
          <defs>
            <marker id={markerId} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0L10 5L0 10z" fill={INK} opacity="0.5" />
            </marker>
            <marker id={markerHot} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0 0L10 5L0 10z" fill={INK} />
            </marker>
            <pattern id={hatchId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="6" stroke={INK} strokeWidth="0.7" opacity="0.28" />
            </pattern>
          </defs>

          {/* headers */}
          <text x={18} y={22} fontSize="12" fontWeight="600" fill={INK}>Once per seed</text>
          <text x={X0} y={22} fontSize="12" fontWeight="600" fill={INK}>Every frame →</text>
          <line x1={144} y1={10} x2={144} y2={342} stroke={INK} strokeOpacity="0.35" strokeDasharray="4 4" />

          {/* lanes */}
          <rect x={8} y={36} width={1124} height={96} rx={8} fill={`url(#${hatchId})`} stroke={INK} strokeOpacity="0.25" />
          <rect x={8} y={204} width={1124} height={140} rx={8} fill="none" stroke={INK} strokeOpacity="0.25" />
          <g fontSize="12" fontWeight="600" fill={INK}>
            <rect x={1010} y={75} width={110} height={18} rx={3} fill={PAPER} />
            <text x={1114} y={88} textAnchor="end">CPU · C# scripts</text>
            <text x={1120} y={336} textAnchor="end">GPU · shaders, compute</text>
          </g>

          {/* connectors */}
          {arrows.map((a) => {
            const hot = step.arrows.includes(a.id);
            return (
              <g key={a.id}>
                <path d={a.d} fill="none" stroke={PAPER} strokeWidth={6} />
                <path
                  d={a.d}
                  fill="none"
                  stroke={INK}
                  strokeOpacity={hot ? 1 : 0.45}
                  strokeWidth={hot ? 2.2 : 1.2}
                  markerEnd={`url(#${hot ? markerHot : markerId})`}
                />
                {a.label && (
                  <text
                    x={a.label.x}
                    y={a.label.y}
                    textAnchor={a.label.anchor ?? "middle"}
                    fontSize="11"
                    fontWeight={hot ? 600 : 400}
                    fill={INK}
                    fillOpacity={hot ? 1 : 0.7}
                    stroke={PAPER}
                    strokeWidth={4}
                    paintOrder="stroke"
                  >
                    {a.label.text}
                  </text>
                )}
              </g>
            );
          })}

          {/* boxes */}
          {boxes.map((b) => {
            const on = step.boxes.includes(b.id);
            const x = bx(b.col), y = boxY(b.lane);
            const n = stepOfBox(b.id);
            return (
              <g
                key={b.id}
                role="button"
                tabIndex={0}
                aria-label={`Step ${n}: ${b.title}`}
                aria-pressed={on}
                onClick={() => setActive(n)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActive(n);
                  }
                }}
                className="cursor-pointer outline-none [&:focus-visible>rect]:stroke-[#d55555]"
              >
                <rect x={x} y={y} width={BW} height={BH} rx={7} fill={on ? INK : CREAM} stroke={INK} strokeWidth={on ? 2 : 1.2} />
                <circle cx={x + 3} cy={y + 3} r={8.5} fill={on ? CREAM : INK} />
                <text x={x + 3} y={y + 6.5} textAnchor="middle" fontSize="10" fontWeight="700" fill={on ? INK : CREAM}>
                  {n}
                </text>
                <text x={x + BW / 2} y={y + 19} textAnchor="middle" fontSize="12" fontWeight="600" fill={on ? CREAM : INK}>
                  {b.title}
                </text>
                {b.lines.map((t, i) => (
                  <text key={t} x={x + BW / 2} y={y + 37 + i * 15} textAnchor="middle" fontSize="11" fill={on ? CREAM : INK} fillOpacity={on ? 0.92 : 0.8}>
                    {t}
                  </text>
                ))}
              </g>
            );
          })}
        </svg>
      </div>
      <p className="mt-2 text-[12px] text-[#6a5550]">
        Click a box or a tab. Hatched lane: C# on the CPU. Plain lane: shaders and compute on the GPU. Time runs left to right.
      </p>

      <div role="tabpanel" aria-labelledby={`${tabId}-${active}`} className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div key={active} className="voyage-fade min-w-0 text-[15px] leading-relaxed text-[#382d2a]">
          <h4 className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-[#d55555]">
            Step {active} · {step.title}
          </h4>
          {step.caption}
          {active < steps.length - 1 && (
            <button
              type="button"
              onClick={() => setActive(active + 1)}
              className="mt-4 text-[13px] font-medium text-[#d55555] underline-offset-4 hover:underline"
            >
              Next: {steps[active + 1].label} →
            </button>
          )}
        </div>
        <div className="min-w-0 lg:max-h-[460px]">
          <CodePanel snippet={step.code} highlight={step.highlight} />
        </div>
      </div>
    </div>
  );
}

/** A small two-column note: what part of a chapter runs on the CPU, and what on the GPU. */
export function RunsOn({ cpu, gpu, steps: frameSteps }: { cpu: ReactNode[]; gpu: ReactNode[]; steps: string }) {
  return (
    <aside className="my-10 rounded-lg border border-[#04081c]/25 bg-[#f7f3ee]">
      <div className="flex items-baseline justify-between gap-4 border-b border-[#04081c]/15 px-4 py-2.5">
        <h3 className="text-[15px] font-semibold text-[#04081c]">Where this runs</h3>
        <span className="text-[12px] text-[#6a5550]">{frameSteps} in “One frame” (chapter 05)</span>
      </div>
      <div className="grid sm:grid-cols-2">
        {([
          ["CPU · C#", cpu, true],
          ["GPU · shaders, compute", gpu, false],
        ] as const).map(([name, items, hatched]) => (
          <div key={name} className="px-4 py-3 sm:[&+&]:border-l [&+&]:border-t sm:[&+&]:border-t-0 border-[#04081c]/15">
            <div
              className="mb-2 inline-block rounded px-2 py-0.5 text-[12px] font-semibold text-[#04081c]"
              style={
                hatched
                  ? { backgroundImage: `repeating-linear-gradient(45deg, rgba(4,8,28,0.28) 0 0.7px, transparent 0.7px 5px)`, outline: "1px solid rgba(4,8,28,0.3)" }
                  : { outline: "1px solid rgba(4,8,28,0.3)" }
              }
            >
              {name}
            </div>
            <ul className="space-y-1.5 text-[14px] leading-relaxed text-[#382d2a]">
              {items.map((it, i) => (
                <li key={i} className="flex gap-2">
                  <span aria-hidden="true" className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-[#04081c]" />
                  <span>{it}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </aside>
  );
}
