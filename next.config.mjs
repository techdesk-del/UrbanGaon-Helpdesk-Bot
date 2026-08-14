/** @type {import('next').NextConfig} */
const nextConfig = {
  // pdf-parse v2 uses pdfjs-dist internally, which tries to resolve a PDF
  // web worker file. When bundled by Turbopack/webpack it can't find the
  // worker mjs file in the server chunk directory.
  //
  // Marking these packages as server-external tells Next.js to load them
  // via Node.js native require() at runtime instead of bundling them —
  // which is the correct mode for a server-only file-parsing utility.
  serverExternalPackages: ["pdf-parse", "pdfjs-dist"],

  outputFileTracingIncludes: {
    "/api/**/*": ["./documents/**/*"],
  },

  turbopack: {},
};

export default nextConfig;
