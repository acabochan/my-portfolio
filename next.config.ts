import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",

  // GitHub Pages cannot run the Next.js image optimizer
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
