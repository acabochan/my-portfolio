import type { Metadata } from "next";
import Image from "next/image";
import ArtFrame from "@/app/art/ArtFrame";

export const metadata: Metadata = {
  title: "I’m Busog | Andrea Cabochan",
  description: "A cookbook based on interviews with my Lola, a food photography series, and a cooking event. Wooden utensils by Soph Paris.",
};

const cookbook = [
  { file: "cover", alt: "Green and cream I’m Busog cookbook cover spread" },
  { file: "bicol-express", alt: "Bicol Express recipe spread with a photograph of the dish, rice, and wooden utensils" },
  { file: "chicken-sisig", alt: "Chicken sisig recipe spread with close-up food photographs and a wooden fork" },
  { file: "ube-egg-pie", alt: "Ube egg pie recipe spread with a photograph of the pie and a wooden fork" },
];

const photoSections = [
  {
    title: "Food photography",
    images: [
      { file: "plated-dish-and-rice", width: 1920, height: 1440, alt: "A plated dish with greens, rice, and a wooden serving spoon" },
      { file: "dish-in-ceramic-bowl", width: 1920, height: 1440, alt: "A sauced dish in a cream ceramic bowl beside a wooden spoon" },
      { file: "eggplant-omelet", width: 1920, height: 1440, alt: "An eggplant omelet on a wooden plate beside a carved fork" },
      { file: "wooden-tableware", width: 1440, height: 1920, alt: "An overhead place setting with rice, wooden utensils, and a wooden plate" },
    ],
  },
  {
    title: "Cooking event",
    images: [
      { file: "rolling-station", width: 1920, height: 1752, alt: "Uncooked rolls stacked on a plate beside the stove" },
      { file: "frying-rolls", width: 1920, height: 1082, alt: "Tongs turning golden rolls in a frying pan" },
      { file: "platter-of-rolls", width: 1920, height: 1584, alt: "Hands lifting a platter of freshly fried rolls" },
      { file: "eggplant-recipe-cards", width: 1920, height: 1288, alt: "Tortang talong recipe cards beside a bowl of eggplants" },
      { file: "lugaw-recipe-cards", width: 1920, height: 1385, alt: "Illustrated lugaw recipe cards on the counter next to a pressure cooker" },
      { file: "ube-pie-recipe-cards", width: 1920, height: 1318, alt: "Printed ube egg pie recipe cards on the kitchen counter" },
      { file: "food-at-the-stove", width: 1920, height: 1257, alt: "An open pot of lugaw beside cooked eggplant at the stove" },
    ],
  },
];

export default function ImBusogPage() {
  return (
    <ArtFrame category="books">
      <header className="mb-8 max-w-3xl">
        <h1 className="mb-3 font-[Maragsa,Georgia,serif] text-2xl font-semibold sm:text-3xl">
          I’m Busog (Busog na Ako)
        </h1>
        <p className="leading-relaxed">
          I made this cookbook from interviews with my Lola, Teresita Manalo. I photographed the dishes and hosted a cooking event as part of the project. My collaborator, Soph Paris, made the wooden utensils.
        </p>
      </header>
      <div className="grid gap-5 sm:gap-8">
        {cookbook.map(({ file, alt }, index) => (
          <Image
            key={file}
            src={`/images/im-busog/${file}.webp`}
            alt={alt}
            width={2560}
            height={1280}
            sizes="(min-width: 768px) calc(100vw - 15rem), (min-width: 640px) calc(100vw - 4rem), calc(100vw - 2.5rem)"
            loading={index === 0 ? "eager" : undefined}
            className="h-auto w-full"
          />
        ))}
      </div>
      {photoSections.map(({ title, images }) => (
        <section key={title} className="mt-10 sm:mt-14">
          <h2 className="mb-4 font-[Maragsa,Georgia,serif] text-xl font-semibold sm:text-2xl">{title}</h2>
          <div className="columns-1 gap-5 sm:columns-2 sm:gap-8">
            {images.map(({ file, alt, width, height }) => (
              <Image
                key={file}
                src={`/images/im-busog/${file}.webp`}
                alt={alt}
                width={width}
                height={height}
                sizes="(min-width: 768px) calc((100vw - 17rem) / 2), (min-width: 640px) calc((100vw - 6rem) / 2), calc(100vw - 2.5rem)"
                className="mb-5 h-auto w-full break-inside-avoid sm:mb-8"
              />
            ))}
          </div>
        </section>
      ))}
    </ArtFrame>
  );
}
