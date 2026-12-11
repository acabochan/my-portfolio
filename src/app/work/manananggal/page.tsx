"use client";

import Image from "next/image";
import { useState } from "react";
import ArtFrame from "@/app/art/ArtFrame";

const spreads = [
  { src: "/images/Andrea_Spread1.jpg", width: 4316, height: 2788 },
  { src: "/images/Andrea_Spread2.jpg", width: 4249, height: 2784 },
  { src: "/images/Andrea_Spread3.jpeg", width: 2876, height: 1849 },
  { src: "/images/Andrea_Spread4.jpeg", width: 2896, height: 1872 },
  { src: "/images/Andrea_Spread5.jpeg", width: 2841, height: 1844 },
  { src: "/images/Andrea_Spread6.jpeg", width: 2783, height: 1845 },
  { src: "/images/Andrea_Spread7.jpeg", width: 2885, height: 1882 },
  { src: "/images/Andrea_Spread8.jpeg", width: 2866, height: 1880 },
];

const pages = [
  { src: "/images/Andrea_Cover.jpeg", width: 3022, height: 1971 },
  ...spreads,
];

export default function ManananggalPage() {
  const [currentSpread, setCurrentSpread] = useState(0);

  const showPrevious = () => {
    setCurrentSpread((current) => (current - 1 + pages.length) % pages.length);
  };

  const showNext = () => {
    setCurrentSpread((current) => (current + 1) % pages.length);
  };

  const selectedSpread = pages[currentSpread];

  return (
    <ArtFrame category="books">
      <h1
        className="mb-6 text-2xl font-semibold sm:text-3xl"
        style={{ fontFamily: '"Maragsa", Georgia, serif' }}
      >
        Manananggal
      </h1>

      <section className="mb-16" aria-label="Click through the Manananggal zine">
        <p className="mb-4 text-sm font-medium text-[#d55555]">
          Click / flip through
        </p>

        <button
          type="button"
          onClick={showNext}
          className="block w-full cursor-pointer"
          aria-label="Show next Manananggal spread"
        >
          <Image
            src={selectedSpread.src}
            alt={currentSpread === 0 ? "Manananggal zine cover" : `Manananggal zine spread ${currentSpread}`}
            width={selectedSpread.width}
            height={selectedSpread.height}
            priority
            className="h-auto w-full"
            sizes="(min-width: 1152px) 1056px, 100vw"
          />
        </button>

        <div className="mt-4 flex items-center justify-between">
          <button
            type="button"
            onClick={showPrevious}
            className="rounded-full border-2 border-[#d55555] px-5 py-2 text-sm font-medium text-[#d55555] transition-colors hover:bg-[#d55555] hover:text-white"
            aria-label="Show previous Manananggal spread"
          >
            Previous
          </button>
          <span className="text-sm text-[#d55555]" aria-live="polite">
            {currentSpread + 1} / {pages.length}
          </span>
          <button
            type="button"
            onClick={showNext}
            className="rounded-full border-2 border-[#d55555] px-5 py-2 text-sm font-medium text-[#d55555] transition-colors hover:bg-[#d55555] hover:text-white"
            aria-label="Show next Manananggal spread"
          >
            Next
          </button>
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        {spreads.map((spread, index) => (
          <Image
            key={spread.src}
            src={spread.src}
            alt={`Manananggal zine spread ${index + 1}`}
            width={spread.width}
            height={spread.height}
            priority={index < 2}
            className="h-auto w-full"
            sizes="(min-width: 768px) 50vw, 100vw"
          />
        ))}
      </div>
    </ArtFrame>
  );
}
