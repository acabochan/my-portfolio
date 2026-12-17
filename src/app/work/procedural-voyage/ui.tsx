"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

export type Snippet = {
  file: string;
  /** Code taken from the project (trimmed for reading). */
  code: string;
  /** What the helper functions in the snippet do. */
  note?: string;
};

export type Step = {
  label: string;
  caption: ReactNode;
  figure: ReactNode;
  code: Snippet;
  /** 1-based inclusive line ranges to highlight */
  highlight?: [number, number][];
};

export const fillButton =
  "relative isolate inline-flex items-center justify-center overflow-hidden rounded-full border-2 border-[#d55555] text-[#d55555] after:absolute after:inset-0 after:-z-10 after:translate-y-full after:bg-[#d55555] hover:text-[#f2ede7] hover:after:translate-y-0 aria-pressed:bg-[#d55555] aria-pressed:text-[#f2ede7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d55555] motion-safe:transition-colors motion-safe:duration-300 motion-safe:after:transition-transform motion-safe:after:duration-300";

export function PillButton({ children, onClick, pressed, small = true }: { children: ReactNode; onClick: () => void; pressed?: boolean; small?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      className={`${fillButton} ${small ? "h-8 px-3 text-[13px]" : "h-[50.8px] px-5 text-[15.2px]"} font-medium`}
    >
      {children}
    </button>
  );
}

export function Slider({
  label, value, min, max, step = 0.01, onChange, format = (v) => v.toFixed(2), unit = "",
}: {
  label: string; value: number; min: number; max: number; step?: number;
  onChange: (v: number) => void; format?: (v: number) => string; unit?: string;
}) {
  const id = useId();
  return (
    <div className="flex min-w-[9.5rem] flex-1 flex-col gap-1">
      <label htmlFor={id} className="flex justify-between text-[12px] text-[#6a5550]">
        <span>{label}</span>
        <span className="tabular-nums text-[#04081c]">
          {format(value)}
          {unit}
        </span>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="voyage-range"
      />
    </div>
  );
}

export function Controls({ children }: { children: ReactNode }) {
  return <div className="mt-3 flex flex-wrap items-end gap-x-5 gap-y-3">{children}</div>;
}

export function Legend({ items }: { items: { color: string; label: string; shape?: "dot" | "line" | "dash" }[] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[#6a5550]">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          {item.shape === "line" || item.shape === "dash" ? (
            <span
              className="inline-block w-4 border-t-2"
              style={{ borderColor: item.color, borderStyle: item.shape === "dash" ? "dashed" : "solid" }}
            />
          ) : (
            <span className="inline-block size-2.5 rounded-full" style={{ background: item.color }} />
          )}
          {item.label}
        </li>
      ))}
    </ul>
  );
}

export function FigureCanvas({ canvasRef, label }: { canvasRef: React.RefObject<HTMLCanvasElement | null>; label: string }) {
  return <canvas ref={canvasRef} role="img" aria-label={label} className="block w-full" />;
}

export function CodePanel({ snippet, highlight = [] }: { snippet: Snippet; highlight?: [number, number][] }) {
  const lines = snippet.code.replace(/\n$/, "").split("\n");
  const on = (n: number) => highlight.some(([a, b]) => n >= a && n <= b);
  const preRef = useRef<HTMLPreElement>(null);
  const first = highlight.length ? Math.min(...highlight.map(([a]) => a)) : 0;
  // Bring the first highlighted line into view inside the panel (never scrolls the page).
  useEffect(() => {
    const pre = preRef.current;
    const el = pre?.querySelector<HTMLElement>(`[data-line="${first}"]`);
    if (!pre || !el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    pre.scrollTo({ top: Math.max(0, el.offsetTop - 24), behavior: reduce ? "auto" : "smooth" });
  }, [first, snippet]);
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-lg bg-[#04081c] text-[#f2ede7] shadow-[7px_7px_0_#d55555]">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2.5 text-[12px]">
        <span className="shrink-0 whitespace-nowrap font-[Maragsa,Georgia,serif] text-[15px] text-[#f2b8b0]">From the project</span>
        <span className="truncate font-mono text-white/55">{snippet.file}</span>
      </div>
      <pre ref={preRef} className="pretty-scroll relative flex-1 overflow-auto py-3 text-[12.5px] leading-[1.6]">
        <code className="font-mono">
          {lines.map((text, i) => (
            <span
              key={i}
              data-line={i + 1}
              className={`block whitespace-pre-wrap border-l-2 pl-12 pr-4 -indent-9 transition-colors duration-300 ${
                on(i + 1) ? "border-[#d55555] bg-[#d55555]/20 text-white" : "border-transparent text-white/60"
              }`}
            >
              <span className="mr-4 inline-block w-5 select-none indent-0 text-right text-white/25">{i + 1}</span>
              {text || " "}
            </span>
          ))}
        </code>
      </pre>
      {snippet.note && <p className="border-t border-white/10 px-4 py-3 text-[12px] leading-relaxed text-white/60">{snippet.note}</p>}
    </div>
  );
}

export function StepFigure({ steps, title }: { steps: Step[]; title?: string }) {
  const [active, setActive] = useState(0);
  const step = steps[active];
  const tabId = useId();
  return (
    <div className="my-12">
      {title && <h3 className="mb-3 text-[20px] font-semibold text-[#04081c]">{title}</h3>}
      <div role="tablist" aria-label={title ?? "Steps"} className="mb-5 flex flex-wrap gap-x-5 gap-y-2 border-b border-[#cfbdb5]">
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
            <span className="mr-1.5 tabular-nums">{i + 1}</span>
            {s.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" aria-labelledby={`${tabId}-${active}`} className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <div key={active} className="voyage-fade rounded-lg border border-[#cfbdb5] bg-[#f7f3ee] p-3">
            {step.figure}
          </div>
          <div className="mt-4 text-[15px] leading-relaxed text-[#382d2a]">{step.caption}</div>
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
        <div className="min-w-0 lg:max-h-[560px]">
          <CodePanel snippet={step.code} highlight={step.highlight} />
        </div>
      </div>
    </div>
  );
}

/**
 * A slot for a screenshot or screen recording from Unity.
 * Drop a file at public/images/procedural-voyage/<name>.mp4 (or .png) and it appears here.
 */
export function MediaSlot({ name, kind = "video", caption }: { name: string; kind?: "video" | "image"; caption: string }) {
  const src = `/images/procedural-voyage/${name}.${kind === "video" ? "mp4" : "png"}`;
  // Check the file exists before rendering the player, so a missing capture shows a placeholder.
  const [status, setStatus] = useState<"checking" | "ok" | "missing">("checking");
  useEffect(() => {
    let live = true;
    fetch(src, { method: "HEAD" })
      .then((r) => live && setStatus(r.ok && !(r.headers.get("content-type") ?? "").includes("text/html") ? "ok" : "missing"))
      .catch(() => live && setStatus("missing"));
    return () => {
      live = false;
    };
  }, [src]);
  const missing = status === "missing";
  const setMissing = (v: boolean) => v && setStatus("missing");
  return (
    <figure className="my-12">
      <div className="overflow-hidden rounded-lg bg-[#04081c] shadow-[7px_7px_0_#d55555]">
        {status === "checking" ? (
          <div className="aspect-video bg-[#e8dfd6]" />
        ) : missing ? (
          <div className="flex aspect-video flex-col items-center justify-center gap-2 border-2 border-dashed border-[#d55555]/50 bg-[#e8dfd6] p-6 text-center">
            <span className="font-[Maragsa,Georgia,serif] text-2xl text-[#d55555]">{kind === "video" ? "Recording" : "Screenshot"} from Unity</span>
            <span className="max-w-md text-[13px] text-[#6a5550]">
              Add <code className="rounded bg-[#f2ede7] px-1.5 py-0.5 font-mono text-[12px]">public{src}</code> and it will show here.
            </span>
          </div>
        ) : kind === "video" ? (
          <video
            className="block aspect-video w-full object-cover"
            src={src}
            autoPlay
            muted
            loop
            playsInline
            controls
            preload="metadata"
            onError={() => setMissing(true)}
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="block aspect-video w-full object-cover" src={src} alt={caption} onError={() => setMissing(true)} />
        )}
      </div>
      <figcaption className="mt-3 text-[13px] text-[#6a5550]">
        <span className="mr-2 font-semibold uppercase tracking-[0.15em] text-[#d55555]">In the engine</span>
        {caption}
      </figcaption>
    </figure>
  );
}

export function Chapter({
  id, number, title, question, children,
}: { id: string; number: string; title: string; question: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="border-t border-[#cfbdb5] pt-14 pb-10">
      <div className="lg:pl-36">
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="font-[Maragsa,Georgia,serif] text-4xl leading-tight text-[#d55555] md:text-5xl">
            <span className="sr-only">{number} </span>{title}
          </h2>
          <p className="mt-2 text-[18px] font-semibold text-[#04081c]">{question}</p>
          {children}
        </div>
      </div>
    </section>
  );
}

export function Prose({ children }: { children: ReactNode }) {
  return <div className="mt-5 max-w-2xl space-y-4 text-[17px] leading-relaxed text-[#382d2a]">{children}</div>;
}

export function Bridge({ children }: { children: ReactNode }) {
  return (
    <p className="mt-6 max-w-2xl border-l-2 border-[#d55555] pl-4 font-[Maragsa,Georgia,serif] text-[22px] leading-snug text-[#04081c]">
      {children}
    </p>
  );
}

export const M = ({ children }: { children: ReactNode }) => (
  <code className="rounded bg-[#e8dfd6] px-1.5 py-0.5 font-mono text-[0.88em] text-[#04081c]">{children}</code>
);
