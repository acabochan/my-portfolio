"use client";

import Navbar from "@/components/navbar";

const resumeUrl = "/Andrea_Cabochan_Resume.pdf";

export default function ResumePage() {
  return (
    <div
      className="min-h-screen w-full"
      style={{ backgroundColor: "#f2ede7" }}
    >
      <Navbar />

      <div className="flex justify-center px-4 pt-12 pb-24">
        <div className="w-full max-w-5xl">
          <a href={resumeUrl} download className="mb-4 inline-block underline">
            Download resume (PDF)
          </a>
          <iframe
            src={resumeUrl}
            title="Andrea Cabochan’s resume"
            className="w-full rounded-md shadow-lg border-0"
            style={{ height: "calc(100vh - 220px)" }}
          />
        </div>
      </div>
    </div>
  );
}
