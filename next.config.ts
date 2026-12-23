import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  ...(process.env.NETLIFY === "true" ? { experimental: { turbopackFileSystemCacheForBuild: false } } : {}),
  env: {
    HORECA_NETLIFY_SHOWCASE: process.env.NETLIFY === "true" || process.env.HORECA_NETLIFY_SHOWCASE === "1" ? "1" : "0",
  },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: "base-uri 'self'; object-src 'none'; frame-ancestors 'none'" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    }];
  },
};

export default nextConfig;
