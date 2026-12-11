import type { Metadata } from "next";
import ArtGallery from "./ArtGallery";

export const metadata: Metadata = {
  title: "Art | Andrea Cabochan",
  description: "Artist books, print experiments, illustration, and design by Andrea Cabochan.",
};

export default function ArtPage() {
  return <ArtGallery />;
}
