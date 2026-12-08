// One definition of the offline worker for both builds: the Lovable publish (vite-plugin-pwa) and the static site (static-finish.mjs).
// Everything it caches comes from the built folder itself, so no host or network service is needed at build time.
/** @type {import("workbox-build").GenerateSWOptions["runtimeCaching"]} */
const runtimeCaching = [
  { urlPattern: ({ request, url, sameOrigin }) => sameOrigin && request.mode === "navigate" && !url.pathname.startsWith("/~oauth"), handler: "NetworkFirst", options: {
    cacheName: "rozitta-pages-v1", networkTimeoutSeconds: 3, expiration: { maxEntries: 40 },
    plugins: [{ handlerDidError: async () => {
      const cache = await caches.open("rozitta-pages-v1");
      const shell = await cache.match("/");
      if (!shell) throw new Error("No offline app shell");
      return shell;
    } }],
  } },
  { urlPattern: ({ url, sameOrigin }) => sameOrigin && /^\/assets\/.*-[a-zA-Z0-9_-]{6,}\.(js|css|webp|png|jpg|woff2)$/.test(url.pathname), handler: "CacheFirst", options: { cacheName: "rozitta-assets-v1", expiration: { maxEntries: 350 } } },
];

export const workboxOptions = {
  globPatterns: ["assets/**/*.{js,css,webp,png,jpg,woff2}"],
  dontCacheBustURLsMatching: /^assets\//, // names already carry a content hash
  maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
  navigateFallback: null,
  cleanupOutdatedCaches: true,
  runtimeCaching,
};
