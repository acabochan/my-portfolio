"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Navbar from "@/components/navbar";
import HoverWord from "@/components/HoverWord";
import { projects as codeProjects } from "./code/projects";
import { projects as artProjects } from "./art/projects";
import { homeThumb } from "./homeThumbs";

/*
  "Developer" sits in the top-left corner and "Artist" in the bottom-right. The project thumbnails
  float in a loose cloud between them, each tied to its word by a faint line (code → Developer,
  art → Artist).

  - Drag anywhere to pull everything around: the pictures trail behind, shake and tilt, and spring
    back into place when you let go.
  - Hover a picture to enlarge it; its neighbours shrink a little and ease out of the way.

  Thumbnail positions are in a design space (W × H) scaled to fit the middle of the screen. Each entry
  is [project title, centre x, centre y, width]. Titles must match code/projects.ts and art/projects.ts.
*/

type Slot = [title: string, x: number, y: number, w: number];
type Layout = { W: number; H: number; thumb: number; slots: Slot[] };

const CODE_TITLES = new Set([
  "Real Time Procedural Ocean & Island Generator",
  "Good Samaritan Shelter Website Redesign",
  "Trial & Error",
]);

const WIDE: Layout = {
  W: 1300,
  H: 713,
  thumb: 1,
  slots: [
    ["Good Samaritan Shelter Website Redesign", 290, 216, 240],
    ["Tagay", 501, 357, 150],
    ["Real Time Procedural Ocean & Island Generator", 655, 124, 330],
    ["I’m Busog (Busog na Ako)", 926, 130, 180],
    ["Lets Play Dolls", 1166, 100, 268],
    ["Trial & Error", 135, 423, 270],
    ["Can I Dance Too? (Pwede rin ba akong sumayaw?)", 742, 377, 300],
    ["Thanks For Resisting", 1023, 322, 230],
    ["Manananggal", 416, 551, 260],
    ["Sigarilyo", 155, 627, 230],
    ["What Are Your Thoughts on Jollibee?", 682, 596, 240],
  ],
};

const TALL: Layout = {
  W: 588,
  H: 1060,
  thumb: 1,
  slots: [
    ["Real Time Procedural Ocean & Island Generator", 165, 124, 330],
    ["Good Samaritan Shelter Website Redesign", 464, 120, 240],
    ["Trial & Error", 180, 352, 240],
    ["I’m Busog (Busog na Ako)", 389, 337, 150],
    ["Tagay", 533, 330, 110],
    ["Lets Play Dolls", 449, 527, 270],
    ["Can I Dance Too? (Pwede rin ba akong sumayaw?)", 150, 569, 300],
    ["Thanks For Resisting", 439, 737, 250],
    ["Manananggal", 170, 781, 260],
    ["Sigarilyo", 439, 939, 250],
    ["What Are Your Thoughts on Jollibee?", 180, 970, 240],
  ],
};

type Project = { title: string; image: string; href: string; ratio: number };

const allProjects: Project[] = [
  ...codeProjects.map((p) => ({
    title: p.title,
    image: homeThumb(p.image),
    href: p.link ?? "/code",
    ratio: 3 / 4,
  })),
  ...artProjects
    .filter((p) => typeof (p as { title?: string }).title === "string")
    .map((p) => ({
      title: (p as { title: string }).title,
      image: homeThumb(p.image),
      href: (p as { link?: string }).link ?? "/art",
      ratio: p.height / p.width,
    })),
];

type Hub = "dev" | "art";
type Item = Project & {
  hub: Hub;
  x: number;
  y: number;
  w: number;
  h: number;
  lag: number;
};

function itemsFor(layout: Layout): Item[] {
  return layout.slots.flatMap(([title, x, y, baseW], i) => {
    const w = baseW * layout.thumb;
    const p = allProjects.find((q) => q.title === title);
    if (!p) return [];
    let width = w;
    let h = w * p.ratio;
    if (h > w * 1.35) {
      h = w * 1.35;
      width = h / p.ratio;
    }
    // Each picture follows the drag at its own pace, so the lines stretch unevenly.
    const lag = 0.08 + ((i * 37) % 7) * 0.012;
    return [
      {
        ...p,
        hub: CODE_TITLES.has(title) ? "dev" : "art",
        x,
        y,
        w: width,
        h,
        lag,
      },
    ];
  });
}

const isExternal = (href: string) => /^https?:\/\//.test(href);
const DRAG_THRESHOLD = 5;

// Hover: how much the hovered picture grows, how far its neighbours move away and how much they
// shrink at most, and how quickly that falls off with distance (in design units).
const HOVER_SCALE = 1.22;
const PUSH = 26;
const SHRINK = 0.12;
const REACH = 300;

type Vec = { x: number; y: number };
type Fit = {
  s: number;
  ox: number;
  oy: number;
  word: number;
  // Where the two words sit, as CSS offsets inside the canvas.
  dev: { left: number; top: number };
  art: { right: number; bottom: number };
};

export default function Home() {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const hubRefs = useRef<Record<Hub, HTMLDivElement | null>>({
    dev: null,
    art: null,
  });
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const lineRefs = useRef<(SVGLineElement | null)[]>([]);

  const [layout, setLayout] = useState<Layout>(WIDE);
  const [fit, setFit] = useState<Fit>({
    s: 1,
    ox: 0,
    oy: 0,
    word: 1,
    dev: { left: 40, top: 40 },
    art: { right: 40, bottom: 40 },
  });
  const [grabbing, setGrabbing] = useState(false);
  const items = itemsFor(layout);

  // Where each word's lines start (its centre, in viewport px, at rest).
  const anchors = useRef<Record<Hub, Vec & { rx: number; ry: number }>>({
    dev: { x: 0, y: 0, rx: 0, ry: 0 },
    art: { x: 0, y: 0, rx: 0, ry: 0 },
  });

  // Drag offset (screen px) and each element's current offset, sprung toward it.
  const target = useRef<Vec>({ x: 0, y: 0 });
  const hubPos = useRef<Vec>({ x: 0, y: 0 });
  const hubVel = useRef<Vec>({ x: 0, y: 0 });
  const itemPos = useRef<Vec[]>([]);
  const itemVel = useRef<Vec[]>([]);
  const itemScale = useRef<number[]>([]);
  const hovered = useRef(-1);
  const dragging = useRef(false);
  const raf = useRef<number | null>(null);
  const drag = useRef({ id: -1, startX: 0, startY: 0, moved: false });
  const suppressClick = useRef(false);
  const kick = useRef<() => void>(() => {});

  // Pick the layout and fit the thumbnail cloud between the two corner words.
  useEffect(() => {
    const onResize = () => {
      const vp = viewportRef.current;
      if (!vp) return;
      const vw = vp.clientWidth;
      const vh = vp.clientHeight;
      const tall = vw / vh < 0.9;
      const next = tall ? TALL : WIDE;
      const margin = tall ? 20 : Math.max(24, Math.min(48, vw * 0.03));
      if (tall) {
        // Phones: words above and below the collage.
        const wx = Math.max(28, vw * 0.09);
        const wy = margin + 6;
        const fitFor = (w: number) =>
          Math.min(
            (vw - margin * 2) / next.W,
            (vh - (72 * w + wy + 16) * 2) / next.H,
          );
        // The words zoom with the collage.
        const word = Math.min(0.62, fitFor(0.62) * 1.15);
        const band = 72 * word + wy + 16;
        const s = fitFor(word);
        setLayout(next);
        setFit({
          s,
          ox: (vw - next.W * s) / 2,
          oy: band + (vh - band * 2 - next.H * s) / 2,
          word,
          dev: { left: wx, top: wy },
          art: { right: wx, bottom: wy },
        });
        return;
      }
      // Wide screens: "Developer" above the collage, "Artist" below it, and the thumbnails contained
      // in the space between.
      // Everything zooms together to fit the window: the words scale with the collage.
      const gap = 14;
      const fitFor = (w: number) => {
        const band = margin + 84 * w + gap; // 84: the word plus its icon
        return Math.min((vw - margin * 2) / next.W, (vh - band * 2) / next.H);
      };
      const word = Math.min(1, fitFor(1) * 1.3);
      const wordH = 84 * word;
      const band = margin + wordH + gap;
      const s = fitFor(word);
      const ox = (vw - next.W * s) / 2;
      const oy = band + (vh - band * 2 - next.H * s) / 2;
      // The words sit out toward the sides of the screen, above and below the collage.
      const side = (edge: number) => margin + (edge - margin) * 0.3;
      setLayout(next);
      setFit({
        s,
        ox,
        oy,
        word,
        dev: { left: side(ox), top: oy - gap - wordH },
        art: {
          right: side(vw - (ox + next.W * s)),
          bottom: vh - (oy + next.H * s) - gap - wordH,
        },
      });
    };
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Animation loop: springs pull everything toward the drag offset (or home, once released),
  // and toward the hover arrangement.
  useEffect(() => {
    const n = items.length;
    itemPos.current = Array.from(
      { length: n },
      (_, i) => itemPos.current[i] ?? { x: 0, y: 0 },
    );
    itemVel.current = Array.from(
      { length: n },
      (_, i) => itemVel.current[i] ?? { x: 0, y: 0 },
    );
    itemScale.current = Array.from(
      { length: n },
      (_, i) => itemScale.current[i] ?? 1,
    );
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    // Measure the words, now laid out at this size, for the line anchors.
    const vp = viewportRef.current;
    if (vp) {
      const base = vp.getBoundingClientRect();
      (["dev", "art"] as const).forEach((k) => {
        const el = hubRefs.current[k];
        if (!el) return;
        const r = el.getBoundingClientRect();
        anchors.current[k] = {
          x: r.left + r.width / 2 - base.left - hubPos.current.x,
          y: r.top + r.height / 2 - base.top - hubPos.current.y,
          // The lines stop on an oval just outside the word, so they burst out from around it.
          rx: r.width / 2 + 22 * fit.word,
          ry: r.height / 2 + 18 * fit.word,
        };
      });
    }

    const write = () => {
      const hp = hubPos.current;
      (["dev", "art"] as const).forEach((k) => {
        const el = hubRefs.current[k];
        if (el) el.style.transform = `translate(${hp.x}px, ${hp.y}px)`;
      });
      items.forEach((it, i) => {
        const p = itemPos.current[i];
        const v = itemVel.current[i];
        const sc = itemScale.current[i];
        // Tilt with speed, so moving it shakes the pictures.
        const tilt = Math.max(-9, Math.min(9, v.x * 0.45 - v.y * 0.15));
        const el = itemRefs.current[i];
        if (el) {
          el.style.transform = `translate(${p.x}px, ${p.y}px) rotate(${tilt}deg) scale(${sc})`;
          el.style.zIndex = i === hovered.current ? "15" : "10";
        }
        const line = lineRefs.current[i];
        if (line) {
          const a = anchors.current[it.hub];
          const ax = a.x + hp.x;
          const ay = a.y + hp.y;
          const bx = fit.ox + it.x * fit.s + p.x;
          const by = fit.oy + it.y * fit.s + p.y;
          // Start where the line leaves the oval around the word.
          const dx = bx - ax;
          const dy = by - ay;
          const k =
            1 /
            Math.sqrt(
              (dx * dx) / (a.rx * a.rx) + (dy * dy) / (a.ry * a.ry) || 1,
            );
          line.setAttribute("x1", String(ax + dx * Math.min(k, 1)));
          line.setAttribute("y1", String(ay + dy * Math.min(k, 1)));
          line.setAttribute("x2", String(bx));
          line.setAttribute("y2", String(by));
        }
      });
    };

    const tick = () => {
      const t = target.current;
      const hv = dragging.current ? -1 : hovered.current;
      let busy = dragging.current;

      // Where each picture wants to be, and how big, given the hover.
      const goals = items.map((it, i) => {
        if (hv < 0) return { x: t.x, y: t.y, s: 1 };
        if (i === hv) return { x: t.x, y: t.y, s: HOVER_SCALE };
        const h = items[hv];
        const dx = it.x - h.x;
        const dy = it.y - h.y;
        const d = Math.hypot(dx, dy) || 1;
        const f = Math.exp(-d / REACH);
        const push = PUSH * f * fit.s;
        return {
          x: t.x + (dx / d) * push,
          y: t.y + (dy / d) * push,
          s: 1 - SHRINK * f,
        };
      });

      if (reduce) {
        hubPos.current = { ...t };
        goals.forEach((g, i) => {
          itemPos.current[i] = { x: g.x, y: g.y };
          itemVel.current[i] = { x: 0, y: 0 };
          itemScale.current[i] = g.s;
        });
      } else {
        const step = (
          p: Vec,
          v: Vec,
          gx: number,
          gy: number,
          k: number,
          damp: number,
        ) => {
          v.x = (v.x + (gx - p.x) * k) * damp;
          v.y = (v.y + (gy - p.y) * k) * damp;
          p.x += v.x;
          p.y += v.y;
          if (
            Math.abs(gx - p.x) +
              Math.abs(gy - p.y) +
              Math.abs(v.x) +
              Math.abs(v.y) >
            0.05
          )
            busy = true;
          else {
            p.x = gx;
            p.y = gy;
            v.x = 0;
            v.y = 0;
          }
        };
        // Words follow closely; pictures lag behind and wobble as they settle.
        step(hubPos.current, hubVel.current, t.x, t.y, 0.2, 0.74);
        items.forEach((it, i) => {
          const g = goals[i];
          step(itemPos.current[i], itemVel.current[i], g.x, g.y, it.lag, 0.86);
          const sc = itemScale.current[i];
          const next = sc + (g.s - sc) * 0.16;
          if (Math.abs(g.s - next) > 0.001) busy = true;
          itemScale.current[i] = Math.abs(g.s - next) > 0.001 ? next : g.s;
        });
      }
      write();
      raf.current = busy ? requestAnimationFrame(tick) : null;
    };

    kick.current = () => {
      if (raf.current === null) raf.current = requestAnimationFrame(tick);
    };
    write();
    return () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current);
      raf.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout, fit]);

  const setHover = (i: number) => {
    if (hovered.current === i) return;
    hovered.current = i;
    kick.current();
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (drag.current.id !== -1) return;
    drag.current = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
    };
    suppressClick.current = false;
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (e.pointerId !== d.id) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      d.moved = true;
      suppressClick.current = true;
      dragging.current = true;
      // Capture only once it's really a drag, so a plain click still opens the project.
      viewportRef.current?.setPointerCapture(e.pointerId);
      setGrabbing(true);
    }
    target.current = { x: dx, y: dy };
    kick.current();
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (e.pointerId !== drag.current.id) return;
    drag.current.id = -1;
    dragging.current = false;
    setGrabbing(false);
    // Snap back home.
    target.current = { x: 0, y: 0 };
    kick.current();
  };

  const onOpenCheck = (e: React.MouseEvent) => {
    if (suppressClick.current) {
      e.preventDefault();
      suppressClick.current = false;
    }
  };

  const wordStyle: React.CSSProperties = {
    fontWeight: "normal",
    color: "#2d2d2d",
    fontFamily: "'Maragsa', serif",
    lineHeight: 1,
  };
  const iconStyle: React.CSSProperties = {
    imageRendering: "pixelated",
    userSelect: "none",
    pointerEvents: "none",
  };
  const icon = Math.round(90 * fit.word);

  return (
    <div
      className="flex h-dvh flex-col overflow-hidden"
      style={{ backgroundColor: "#f2ede7" }}
    >
      <Navbar />

      <div
        ref={viewportRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className={`relative min-h-0 flex-1 select-none overflow-hidden ${
          grabbing ? "cursor-grabbing" : "cursor-grab"
        }`}
        style={{ touchAction: "none" }}
      >
        <>
          {/* Faint lines from each word to its projects */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 h-full w-full overflow-visible"
          >
            <g stroke="#2d2d2d" strokeOpacity="0.22" strokeWidth="1">
              {items.map((it, i) => (
                <line
                  key={it.title}
                  ref={(el) => {
                    lineRefs.current[i] = el;
                  }}
                />
              ))}
            </g>
          </svg>

          {items.map((it, i) => {
            const external = isExternal(it.href);
            return (
              <Link
                key={it.title}
                ref={(el) => {
                  itemRefs.current[i] = el;
                }}
                href={it.href}
                aria-label={`${it.title}${external ? " (opens in a new tab)" : ""}`}
                draggable={false}
                onClick={onOpenCheck}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") setHover(i);
                }}
                onPointerLeave={() => setHover(-1)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(-1)}
                {...(external
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
                className="group absolute z-10 block outline-none"
                style={{
                  left: fit.ox + (it.x - it.w / 2) * fit.s,
                  top: fit.oy + (it.y - it.h / 2) * fit.s,
                  width: it.w * fit.s,
                  // Scale and tilt around the picture's centre, not the caption's.
                  transformOrigin: `${(it.w * fit.s) / 2}px ${(it.h * fit.s) / 2}px`,
                }}
              >
                <div
                  className="relative overflow-hidden rounded-[3px] group-focus-visible:ring-2 group-focus-visible:ring-[#d55555]"
                  style={{ height: it.h * fit.s }}
                >
                  <Image
                    src={it.image}
                    alt=""
                    fill
                    sizes="340px"
                    draggable={false}
                    className="pointer-events-none object-cover"
                  />
                </div>
                {/* Title, shown on hover, on a label so it stays readable over other pictures */}
                <p
                  className={`pointer-events-none absolute z-10 w-max ${
                    // Bottom row: put the title above the picture so it stays on screen.
                    it.y + it.h / 2 > layout.H * 0.85
                      ? "bottom-full mb-1"
                      : "top-full mt-1"
                  } max-w-[22rem] rounded-[2px] bg-[#f2ede7] px-1.5 py-0.5 text-[13px] leading-snug text-[#2d2d2d] opacity-0 shadow-[0_1px_0_rgba(45,45,45,0.08)] group-hover:opacity-100 group-focus-visible:opacity-100 motion-safe:transition-opacity motion-safe:duration-200 ${
                    it.x > layout.W * 0.62 ? "right-0 text-right" : "left-0"
                  }`}
                >
                  {it.title}
                </p>
              </Link>
            );
          })}

          {/* Developer, top left */}
          <div
            ref={(el) => {
              hubRefs.current.dev = el;
            }}
            className="absolute z-20"
            style={{ top: fit.dev.top, left: fit.dev.left }}
          >
            <div
              className="flex items-baseline whitespace-nowrap"
              style={{ gap: 12 * fit.word }}
            >
              <HoverWord
                text="Developer"
                style={{ ...wordStyle, fontSize: 72 * fit.word }}
              />
              <span
                style={{
                  display: "inline-flex",
                  transform: `translate(${-30 * fit.word}px, ${20 * fit.word}px)`,
                }}
              >
                <Image
                  src="/pix_cursor.png"
                  alt=""
                  width={icon}
                  height={icon}
                  priority
                  style={iconStyle}
                />
              </span>
            </div>
          </div>

          {/* Artist, bottom right */}
          <div
            ref={(el) => {
              hubRefs.current.art = el;
            }}
            className="absolute z-20"
            style={{ bottom: fit.art.bottom, right: fit.art.right }}
          >
            <div
              className="flex items-baseline whitespace-nowrap"
              style={{ gap: 12 * fit.word }}
            >
              <span
                style={{
                  display: "inline-flex",
                  transform: `translate(${15 * fit.word}px, ${20 * fit.word}px)`,
                }}
              >
                <Image
                  src="/pix_star.png"
                  alt=""
                  width={icon}
                  height={icon}
                  priority
                  style={iconStyle}
                />
              </span>
              <HoverWord
                text="Artist"
                style={{ ...wordStyle, fontSize: 72 * fit.word }}
              />
            </div>
          </div>
        </>
      </div>
    </div>
  );
}
