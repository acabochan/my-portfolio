import type { Metadata } from "next";
import Image from "next/image";
import ArtFrame from "@/app/art/ArtFrame";

export const metadata: Metadata = {
  title: "What Are Your Thoughts on Jollibee? | Andrea Cabochan",
  description: "A risograph-printed book with screen-printed packaging, shown in At What Cost at Gallery 263.",
};

const images = [
  { file: "peach-mango-pie-packaging", width: 1920, height: 1440, alt: "Peach mango pie packages arranged in a fan" },
  { file: "book-and-packaging", width: 1484, height: 1920, alt: "Peach mango pie packaging beside an open book asking what comes to mind when you think of Jollibee" },
  { file: "childhood-spreads", width: 1484, height: 1920, alt: "Childhood section opener and an interior spread from the book" },
  { file: "mascot-spreads", width: 1484, height: 1920, alt: "The Bee Mascot section opener and a spread with repeated mascot illustrations" },
  { file: "packaging-in-hand", width: 1920, height: 1440, alt: "A hand holding one package beneath another with a peach mango pie partly visible" },
  { file: "packaging-detail", width: 1920, height: 1440, alt: "Close-up of the overlapping screen-printed peach mango pie packages" },
];

const fullWidth = "(min-width: 768px) calc(100vw - 15rem), (min-width: 640px) calc(100vw - 4rem), calc(100vw - 2.5rem)";
const columnWidth = "(min-width: 768px) calc((100vw - 17rem) / 2), (min-width: 640px) calc((100vw - 6rem) / 2), calc(100vw - 2.5rem)";

export default function JollibeePage() {
  return (
    <ArtFrame category="books">
      <header className="mb-6">
        <h1 className="mb-3 font-[Maragsa,Georgia,serif] text-2xl font-semibold sm:text-3xl">
          What Are Your Thoughts on Jollibee?
        </h1>
        <p>A risograph-printed book with screen-printed packaging.</p>
        <p className="mt-2">Exhibited in <cite>At What Cost</cite> at Gallery 263.</p>
      </header>

      <div className="grid items-start gap-5 sm:grid-cols-2 sm:gap-8">
        {images.map(({ file, width, height, alt }, index) => (
          <Image
            key={file}
            src={`/images/jollibee/${file}.webp`}
            alt={alt}
            width={width}
            height={height}
            sizes={index === 0 ? fullWidth : columnWidth}
            loading={index === 0 ? "eager" : undefined}
            className={`h-auto w-full ${index === 0 ? "sm:col-span-2" : ""}`}
          />
        ))}
        <figure>
          <Image
            src="/images/jollibee/gallery-263-installation.webp"
            alt="The book and its packaging displayed on a plinth at Gallery 263"
            width={1486}
            height={1920}
            sizes={columnWidth}
            className="h-auto w-full"
          />
          <figcaption className="mt-2 text-sm">
            Installation view, <cite>At What Cost</cite>, Gallery 263
          </figcaption>
        </figure>
      </div>
    </ArtFrame>
  );
}
