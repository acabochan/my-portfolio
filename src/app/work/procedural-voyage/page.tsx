import type { Metadata } from "next";
import VoyageLesson from "./VoyageLesson";
import "./voyage.css";

export const metadata: Metadata = {
  title: "Real Time Procedural Ocean & Island Generator | Andrea Cabochan",
  description:
    "How an ocean meets a generated island: FFT waves, procedural islands, sky and mist, and a shallow-water coast in Unity, explained with interactive figures.",
};

export default function ProceduralVoyagePage() {
  return (
    <div className="min-h-screen bg-[#f2ede7] text-[#04081c]">

      <VoyageLesson />
    </div>
  );
}
