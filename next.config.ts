import type { NextConfig } from "next";

/* The approved existing Netlify catalog release exposes only the read-only UI. */
const publishedNetlifyCatalog = process.env.NETLIFY === "true" && process.env.CONTEXT === "production" && process.env.BRANCH === "deploy/netlify-horeca-readonly";

const nextConfig: NextConfig = {
  ...(process.env.NETLIFY === "true" ? { experimental: { turbopackFileSystemCacheForBuild: false } } : {}),
  env: {
    ...(publishedNetlifyCatalog ? { HORECA_CUSTOMER_ACCESS_PREVIEW: "1", HORECA_SUPPORT_CATALOG_ENABLED: "1", HORECA_PUBLIC_FAQ_ENABLED: "1" } : {}),
    HORECA_CUSTOMER_AUTH_BUILD: publishedNetlifyCatalog && process.env.URL === "https://royal-baltic-horeca-netlify-test.netlify.app" && process.env.HORECA_CUSTOMER_AUTH_NETLIFY_BUILD === "1" ? "1" : "0",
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
