/** Netlify migration is read-only, including on the generated production URL. */
export function netlifyShowcase(env?: NodeJS.ProcessEnv) {
  return (env ? env.HORECA_NETLIFY_SHOWCASE : process.env.HORECA_NETLIFY_SHOWCASE) === "1";
}

/** Production stays a read-only showcase until the commerce provider is separately accepted. */
export function isolatedShowcase(source: string | undefined, environment?: string) {
  return environment === "production" || source === "projection";
}

const standalonePages = new Set(["/", "/legal", "/terms", "/privacy", "/cookies"]);
const standaloneFiles = new Set([
  "/favicon.ico", "/favicon.svg", "/icon-192.png", "/icon-512.png",
  "/manifest.json", "/offline.html", "/sw.js",
]);

export function isolatedStorefrontRoute(pathname: string, method: string, netlifyDemo = false) {
  if (method !== "GET" && method !== "HEAD") return "closed";
  if (netlifyDemo && (["/privacy/request", "/cart", "/recipes/salmon-0.webp"].includes(pathname) || /^\/api\/store-media\/media-[0-9a-f]{32}$/.test(pathname))) return "allow";
  if (pathname === "/api/auth/get-session") return "anonymous";
  if (pathname === "/live") return "catalog-redirect";
  if (pathname === "/api/catalog" || standalonePages.has(pathname) ||
      standaloneFiles.has(pathname) || /^\/products\/[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(pathname) ||
      pathname === "/_next/image" ||
      ["/images/", "/design/", "/_next/static/"].some((prefix) => pathname.startsWith(prefix))) {
    return "allow";
  }
  return "closed";
}
