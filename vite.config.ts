// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { VitePWA } from "vite-plugin-pwa";
import { workboxOptions } from "./scripts/offline-worker.mjs";

// A static site needs no server bundle: without the deploy plugin every host gets the same dist/client folder,
// and scripts/static-finish.mjs writes its offline worker there.
const staticBuild = !!process.env['STATIC_BUILD'];

export default defineConfig({
  ...(staticBuild ? { nitro: false as const } : {}),
  plugins: [VitePWA({
    strategies: "generateSW", filename: "sw.js", outDir: "dist/client", disable: staticBuild,
    injectRegister: null, registerType: "autoUpdate", manifest: false,
    devOptions: { enabled: false },
    workbox: workboxOptions,
  })],
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
    // STATIC_BUILD=1 bun run build → static site (for Layero etc.); data goes browser → database directly.
    ...(staticBuild ? { spa: { enabled: true } } : {}),
  },
});
