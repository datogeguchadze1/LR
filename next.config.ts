import type { NextConfig } from "next";

/**
 * Cache Components is intentionally off: almost every CodeCraft page depends on
 * the signed-in user, so pages are rendered per request (see docs/IMPLEMENTATION_PLAN.md).
 */

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
];

// WebContainers need SharedArrayBuffer, which needs cross-origin isolation.
// Only the workspace routes are isolated so the rest of the app is unaffected.
const isolationHeaders = [
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
];

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/playground", headers: isolationHeaders },
      { source: "/playground/:path*", headers: isolationHeaders },
      { source: "/projects/:path*", headers: isolationHeaders },
      // Assets loaded by isolated pages must be same-origin or carry CORP.
      {
        source: "/_next/:path*",
        headers: [{ key: "Cross-Origin-Resource-Policy", value: "same-origin" }],
      },
      {
        source: "/vendor/:path*",
        headers: [{ key: "Cross-Origin-Resource-Policy", value: "same-origin" }],
      },
      // Loaded by the Python, C# and SQL sandboxes, whose origin is opaque.
      {
        source: "/vendor/pyodide/:path*",
        headers: [{ key: "Access-Control-Allow-Origin", value: "*" }],
      },
      {
        source: "/vendor/csharp/:path*",
        headers: [{ key: "Access-Control-Allow-Origin", value: "*" }],
      },
      {
        source: "/vendor/pglite/:path*",
        headers: [{ key: "Access-Control-Allow-Origin", value: "*" }],
      },
      // These folders have the version in their names.
      {
        source: "/vendor/csharp/:version/:file",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/vendor/pglite/:version/:file",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
};

export default nextConfig;
