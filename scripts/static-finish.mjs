// After `STATIC_BUILD=1 bun run build`: turn dist/client into a plain static site (index.html, SPA fallback, offline worker).
// Uses only files from the repository build: no downloads, so it runs the same on any host or offline.
import { copyFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { generateSW } from "workbox-build";
import { workboxOptions } from "./offline-worker.mjs";

if (process.env.STATIC_BUILD) {
  const dir = "dist/client";
  const shell = [`${dir}/_shell.html`, `${dir}/index.html`].find((file) => existsSync(file));
  if (!shell) throw new Error(`Built site not found: ${dir} has no _shell.html or index.html`);
  if (shell !== `${dir}/index.html`) copyFileSync(shell, `${dir}/index.html`);
  copyFileSync(shell, `${dir}/404.html`); // hosts that serve 404.html for unknown paths
  writeFileSync(`${dir}/_redirects`, "/*  /index.html  200\n"); // Netlify/Cloudflare-style SPA fallback
  // Every image must be bundled from src/assets: a hosted-asset path would 404 outside Lovable.
  const hosted = readdirSync(`${dir}/assets`).filter((name) => name.endsWith(".js") && readFileSync(`${dir}/assets/${name}`, "utf8").includes("/__l5e/"));
  if (hosted.length) throw new Error(`Bundles reference Lovable-hosted files: ${hosted.join(", ")}`);
  const { count, warnings } = await generateSW({ ...workboxOptions, globDirectory: dir, swDest: `${dir}/sw.js`, skipWaiting: true, clientsClaim: true });
  if (warnings.length) throw new Error(`Offline worker: ${warnings.join("; ")}`);
  console.log(`static site ready in ${dir}: index.html, sw.js (${count} files available offline) — point your hosting at this folder`);
}
