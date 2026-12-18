import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/",
        has: [{ type: "host", value: "careerforge-ai(?:-[a-z0-9-]+)?[.]vercel[.]app" }],
        destination: "https://roleyukti.vercel.app/",
        permanent: false,
      },
      // Supabase can return a code to the Site URL when the callback isn't allowed.
      // Exchange it on the origin that holds the sign-in verifier cookie.
      {
        source: "/",
        has: [{ type: "query", key: "code", value: "[a-fA-F0-9-]{36}" }],
        destination: "/auth/callback",
        permanent: false,
      },
    ];
  },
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
