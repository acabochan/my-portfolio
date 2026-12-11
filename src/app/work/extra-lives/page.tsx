import type { Metadata } from "next";
import Image from "next/image";
import ArtFrame from "@/app/art/ArtFrame";

export const metadata: Metadata = {
  title: "CyberFrames: ExtraLives | Andrea Cabochan",
  description: "Poster design and exhibition installation at Boston Cyberarts Gallery.",
};

const posters = [
  { file: "open-call", alt: "ExtraLives open call poster with lime green halftone game controllers" },
  { file: "exhibition-poster", alt: "ExtraLives exhibition statement poster with pixel figures and green geometric shapes" },
];

const photos = [
  { file: "installation", alt: "ExtraLives poster installed beside a screen showing two game avatars, with controllers on a table" },
  { file: "reception-poster", alt: "ExtraLives reception poster displayed in the gallery window" },
  { file: "gallery-entrance", alt: "Black-and-white photograph of the Boston Cyberarts Gallery entrance" },
  { file: "doppelganger", alt: "Iluminada González’s Doppelg(AI)nger playing on a gallery screen above headphones" },
  { file: "nurturing-memory", alt: "Neeti Sivakumar’s Nurturing Memory: The Hug playing on a screen against a turquoise wall" },
  { file: "concorde", alt: "A blue pixelated computer character on a gallery screen" },
];

export default function ExtraLivesPage() {
  return (
    <ArtFrame category="designs">
      <header className="mb-6">
        <h1 className="mb-3 font-[Maragsa,Georgia,serif] text-2xl font-semibold sm:text-3xl">
          CyberFrames: ExtraLives
        </h1>
        <p>
          I designed the posters for CyberFrames: ExtraLives at Boston Cyberarts Gallery
          and helped organize and install the exhibition. The show explored how video
          games let us try out different identities and inhabit other worlds.
        </p>
      </header>
      <div className="grid gap-5 sm:grid-cols-2 sm:gap-8">
        {posters.map(({ file, alt }) => (
          <Image key={file} src={`/images/extra-lives/${file}.webp`} alt={alt}
            width={1920} height={2400} className="h-auto w-full" />
        ))}
      </div>
      <section className="mt-10" aria-labelledby="exhibition-photos">
        <h2 id="exhibition-photos" className="text-xl font-semibold">Exhibition photos</h2>
        <p className="mb-5">Photography by Iaritza Menjivar</p>
        <div className="grid gap-5 sm:grid-cols-2 sm:gap-8">
          {photos.map(({ file, alt }) => (
            <Image key={file} src={`/images/extra-lives/${file}.webp`} alt={alt}
              width={1920} height={1280} className="h-auto w-full" />
          ))}
        </div>
      </section>
    </ArtFrame>
  );
}
