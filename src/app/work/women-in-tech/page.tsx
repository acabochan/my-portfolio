import Image from "next/image";
import ArtFrame from "@/app/art/ArtFrame";

export default function WomenInTechPage() {
  return (
    <ArtFrame category="designs">
      <h1 className="mb-3 font-[Maragsa,Georgia,serif] text-2xl font-semibold sm:text-3xl">
        Women In Tech Brand Design
      </h1>
      <p className="mb-6">App design</p>
      <Image
        src="/images/WIT.png"
        alt="Women In Tech design"
        width={1366}
        height={768}
        className="h-auto w-full"
      />
      <a
        href="https://www.tuftswit.com/"
        target="_blank"
        rel="noopener noreferrer"
        className="mt-6 inline-block underline underline-offset-4"
      >
        Visit the Tufts Women In Tech website ↗
      </a>
    </ArtFrame>
  );
}
