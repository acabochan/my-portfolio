"use client";

import Image from "next/image";
import { useState } from "react";
import ArtFrame from "@/app/art/ArtFrame";

const images = Array.from(
  { length: 9 },
  (_, index) => `/images/sigarilyo_${index + 1}.png`
);

export default function SigarilyoPage() {
  const [currentImage, setCurrentImage] = useState(0);

  const showPrevious = () => {
    setCurrentImage((current) => (current - 1 + images.length) % images.length);
  };

  const showNext = () => {
    setCurrentImage((current) => (current + 1) % images.length);
  };

  return (
    <ArtFrame category="books">
      <h1
        className="mb-6 text-2xl font-semibold sm:text-3xl"
        style={{ fontFamily: '"Maragsa", Georgia, serif' }}
      >
        Sigarilyo
      </h1>

      <section className="mb-16" aria-label="Click through the Sigarilyo zine">
        <p className="mb-4 text-sm font-medium text-[#d55555]">
          Click / flip through
        </p>

        <button
          type="button"
          onClick={showNext}
          className="block w-full cursor-pointer"
          aria-label="Show next Sigarilyo page"
        >
          <Image
            src={images[currentImage]}
            alt={`Sigarilyo zine page ${currentImage + 1}`}
            width={3811}
            height={2858}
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
            aria-label="Show previous Sigarilyo page"
          >
            Previous
          </button>
          <span className="text-sm text-[#d55555]" aria-live="polite">
            {currentImage + 1} / {images.length}
          </span>
          <button
            type="button"
            onClick={showNext}
            className="rounded-full border-2 border-[#d55555] px-5 py-2 text-sm font-medium text-[#d55555] transition-colors hover:bg-[#d55555] hover:text-white"
            aria-label="Show next Sigarilyo page"
          >
            Next
          </button>
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        {images.map((src, index) => (
          <Image
            key={src}
            src={src}
            alt={`Sigarilyo zine page ${index + 1}`}
            width={3811}
            height={2858}
            priority={index === 0}
            className="h-auto w-full"
            sizes="(min-width: 768px) 50vw, 100vw"
          />
        ))}
      </div>
    </ArtFrame>
  );
}
