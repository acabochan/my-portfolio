import type { Metadata } from "next";
import Image from "next/image";
import ArtFrame from "@/app/art/ArtFrame";

export const metadata: Metadata = {
  title: "Can I Dance Too? | Andrea Cabochan",
  description: "Selected spreads from a book design about music, culture, and identity in the Philippines.",
};

const spreads = [
  { file: "spread-02.png", alt: "Original Pinoy Musings title spread, credited to Althea Culaba" },
  { file: "spread-11.png", alt: "A Lesbian Tale spread with figures drawn from type and the line She presses her hand against her back" },
  { file: "spread-13.png", alt: "Teal photograph of a singer and drummer beside an essay on precolonial Filipino music" },
  { file: "spread-17.png", alt: "Text radiating from a black record on a cream spread" },
  { file: "spread-22.png", alt: "Concert photograph in teal alongside an essay and pull quote" },
  { file: "spread-25.png", alt: "Black and cream piano keys arranged across an orange and cream spread" },
  { file: "spread-35.png", alt: "Warm-toned concertgoers beneath a chapter heading on contemporary Filipino music" },
];

export default function CanIDanceTooPage() {
  return (
    <ArtFrame category="books">
      <header className="mb-6">
        <h1 className="mb-3 font-[Maragsa,Georgia,serif] text-2xl font-semibold sm:text-3xl">
          Can I Dance Too? (Pwede rin ba akong sumayaw?)
        </h1>
        <p>Text by Althea Culaba · Ramblings by Andrea Cabochan</p>
      </header>
      <div className="grid gap-5 sm:gap-8">
        {spreads.map(({ file, alt }, index) => (
          <Image
            key={file}
            src={`/images/can-i-dance-too/${file}`}
            alt={alt}
            width={1800}
            height={1350}
            sizes="(min-width: 768px) calc(100vw - 15rem), (min-width: 640px) calc(100vw - 4rem), calc(100vw - 2.5rem)"
            loading={index === 0 ? "eager" : undefined}
            className="h-auto w-full"
          />
        ))}
      </div>
    </ArtFrame>
  );
}
