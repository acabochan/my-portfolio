"use client";

import type { CSSProperties } from "react";
import type { Material } from "../lib";

const INK = "#04081c";
const CREAM = "#f2ede7";

/** CSS versions of the canvas textures, for legend swatches. */
const swatch: Record<Material, CSSProperties> = {
  deep: { backgroundImage: `repeating-linear-gradient(0deg, ${INK} 0 1px, transparent 1px 3px)` },
  water: { backgroundImage: `repeating-linear-gradient(0deg, ${INK} 0 1px, transparent 1px 5px)` },
  shallow: { backgroundImage: `repeating-linear-gradient(0deg, ${INK} 0 1px, transparent 1px 9px)` },
  sand: { backgroundImage: `radial-gradient(${INK} 0.7px, transparent 0.9px)`, backgroundSize: "4px 4px" },
  veg: { backgroundImage: `radial-gradient(circle, transparent 1.1px, ${INK} 1.2px 1.8px, transparent 1.9px)`, backgroundSize: "5px 5px" },
  rock: { backgroundImage: `repeating-linear-gradient(-45deg, ${INK} 0 1px, transparent 1px 4px)` },
  belt: { backgroundImage: `repeating-linear-gradient(45deg, ${INK} 0 0.6px, transparent 0.6px 6px)` },
  dots: { backgroundImage: `radial-gradient(${INK} 0.8px, transparent 1px)`, backgroundSize: "5px 5px" },
  foam: {},
  plain: {},
};

export type KeyItem =
  | { label: string; line: "solid" | "dash" | "dot"; width?: number }
  | { label: string; dot: "fill" | "ring" | "square" | "cross" }
  | { label: string; material: Material }
  | { label: string; glyph: string };

export function Key({ items }: { items: KeyItem[] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] text-[#04081c]">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          {"glyph" in item ? (
            <span className="inline-block w-3 text-center text-[12px] font-bold leading-none">{item.glyph}</span>
          ) : "line" in item ? (
            <span
              className="inline-block w-5"
              style={{ borderTop: `${item.width ?? 2}px ${item.line === "dash" ? "dashed" : item.line === "dot" ? "dotted" : "solid"} ${INK}` }}
            />
          ) : "dot" in item ? (
            item.dot === "cross" ? (
              <span className="inline-block w-3 text-center text-[13px] leading-none">×</span>
            ) : (
              <span
                className={`inline-block size-2.5 ${item.dot === "square" ? "" : "rounded-full"}`}
                style={{ background: item.dot === "ring" ? CREAM : INK, border: `1.5px solid ${INK}` }}
              />
            )
          ) : (
            <span className="inline-block h-3 w-5 border" style={{ borderColor: INK, background: CREAM, ...swatch[item.material] }} />
          )}
          {item.label}
        </li>
      ))}
    </ul>
  );
}
