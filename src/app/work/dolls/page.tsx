"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import ArtFrame from "@/app/art/ArtFrame";

const dolls = [
  { width: 2858, height: 3811 },
  { width: 4644, height: 3484 },
  { width: 2858, height: 3811 },
  { width: 4710, height: 3532 },
  { width: 5162, height: 3870 },
  { width: 2858, height: 3811 },
  { width: 5342, height: 3544 },
  { width: 4688, height: 3518 },
  { width: 2858, height: 3811 },
  { width: 4058, height: 3044 },
  { width: 4232, height: 3174 },
  { width: 2904, height: 2178 },
  { width: 3868, height: 2902 },
  { width: 3754, height: 2816 },
  { width: 5282, height: 3962 },
  { width: 2858, height: 3811 },
].map((image, index) => ({
  ...image,
  src: `/images/dolls/dolls_${index + 1}.png`,
  alt: `Let's Play Dolls print ${index + 1}`,
}));

export default function DollsPage() {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  useEffect(() => {
    if (selectedIndex === null) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedIndex(null);
      if (event.key === "ArrowLeft") {
        setSelectedIndex((current) =>
          current === null ? null : (current - 1 + dolls.length) % dolls.length
        );
      }
      if (event.key === "ArrowRight") {
        setSelectedIndex((current) =>
          current === null ? null : (current + 1) % dolls.length
        );
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedIndex]);

  return (
    <ArtFrame category="books">
      <h1
        className="mb-6 text-2xl font-semibold sm:text-3xl"
        style={{ fontFamily: '"Maragsa", Georgia, serif' }}
      >
        Let&apos;s Play Dolls
      </h1>

      <div className="columns-1 gap-6 md:columns-2">
        {dolls.map((doll, index) => (
          <div key={doll.src} className="mb-6 break-inside-avoid">
            <button
              type="button"
              onClick={() => setSelectedIndex(index)}
              className="block w-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d55555]"
              aria-label={`Open doll print ${index + 1} in full screen`}
            >
              <Image
                src={doll.src}
                alt={doll.alt}
                width={doll.width}
                height={doll.height}
                priority={index < 2}
                className="h-auto w-full"
                sizes="(min-width: 768px) 50vw, 100vw"
              />
            </button>
          </div>
        ))}
      </div>

      {selectedIndex !== null && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 md:p-10"
          role="dialog"
          aria-modal="true"
          aria-label={`Doll print ${selectedIndex + 1} enlarged`}
          onClick={() => setSelectedIndex(null)}
        >
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              const bounds = event.currentTarget.getBoundingClientRect();
              const clickedLeftHalf = event.clientX < bounds.left + bounds.width / 2;
              setSelectedIndex(
                clickedLeftHalf
                  ? (selectedIndex - 1 + dolls.length) % dolls.length
                  : (selectedIndex + 1) % dolls.length
              );
            }}
            className="inline-flex max-h-[82vh] max-w-[88vw] cursor-pointer items-center justify-center"
            aria-label="Click the left or right half to browse doll prints"
          >
            <Image
              src={dolls[selectedIndex].src}
              alt={dolls[selectedIndex].alt}
              width={dolls[selectedIndex].width}
              height={dolls[selectedIndex].height}
              className="h-auto max-h-[82vh] w-auto max-w-[88vw] object-contain"
              sizes="100vw"
            />
          </button>
        </div>
      )}
    </ArtFrame>
  );
}
