import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  serverExternalPackages: ["glyphtex-engine"],
  outputFileTracingIncludes: {
    "/api/profile/upload": [
      "./node_modules/@napi-rs/**/*",
      "./node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs",
    ],
    "/api/resume/export": [
      "./node_modules/@napi-rs/**/*",
      "./node_modules/glyphtex-engine/wasm/tectonic_wasm.wasm",
      "./node_modules/glyphtex-engine/wasm/tectonic-bundle.tar.gz",
      "./node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs",
    ],
  },
  cacheComponents: true,
  partialPrefetching: true,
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
