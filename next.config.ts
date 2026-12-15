import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Proof-of-payment and menu images are up to 5 MB.
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  images: { remotePatterns: [{ protocol: "https", hostname: "*.supabase.co" }] },
  /* config options here */
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
