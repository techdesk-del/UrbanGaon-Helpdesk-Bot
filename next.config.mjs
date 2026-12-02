/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["pdf-parse", "pdfjs-dist"],

  outputFileTracingIncludes: {
    "/api/**/*": ["./documents/**/*"],
  },

  turbopack: {},

  // Enterprise Security Headers (OWASP Hardening)
  async headers() {
    const isProd = process.env.NODE_ENV === "production";

    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "X-DNS-Prefetch-Control",
            value: "on",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          ...(isProd
            ? [
                {
                  key: "X-Frame-Options",
                  value: "DENY", // Anti-Clickjacking (enforced in production)
                },
              ]
            : []),
          {
            key: "X-Content-Type-Options",
            value: "nosniff", // Anti-MIME Sniffing
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(self), geolocation=(), interest-cohort=()",
          },
          {
            key: "X-XSS-Protection",
            value: "1; mode=block",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
