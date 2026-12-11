"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function LegacyWorkPage() {
  useEffect(() => {
    const filter = new URLSearchParams(window.location.search).get("filter");
    window.location.replace(filter === "code" ? "/code" : "/art");
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center gap-8">
      <Link className="underline" href="/art">Art</Link>
      <Link className="underline" href="/code">Code</Link>
    </main>
  );
}
