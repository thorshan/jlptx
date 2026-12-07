import type { NextConfig } from "next";

const backendUrl = process.env.BACKEND_URL;

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/api/*": ["./dist-server/**/*", "./package.json"],
    "/api/[...all]": ["./dist-server/**/*", "./package.json"],
    "/pages/api/[...all]": ["./dist-server/**/*", "./package.json"],
  },
  async rewrites() {
    // Optional: proxy /api to a separate backend in local/dev setups.
    // When unset (e.g. Vercel unified deploy), the Next API catch-all serves /api.
    if (backendUrl) {
      return [
        {
          source: "/api/:path*",
          destination: `${backendUrl}/api/:path*`,
        },
      ];
    }
    return [];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
