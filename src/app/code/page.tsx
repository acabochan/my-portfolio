import type { Metadata } from "next";
import Navbar from "@/components/navbar";
import CodeGallery from "./CodeGallery";

export const metadata: Metadata = {
  title: "Code | Andrea Cabochan",
  description: "Software, games, and immersive experiences by Andrea Cabochan.",
};

export default function CodePage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <CodeGallery />
    </div>
  );
}
