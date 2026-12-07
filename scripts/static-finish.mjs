// After `STATIC_BUILD=1 bun run build`: make the built client folder a plain static site (index.html + SPA fallback).
// Looks in dist/client first, then .output/public (other build presets put the site there).
import { copyFileSync, existsSync, writeFileSync, readdirSync, readFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
if (process.env.STATIC_BUILD) {
  const dir = ["dist/client", ".output/public"].find((d) => existsSync(`${d}/_shell.html`) || existsSync(`${d}/index.html`));
  if (!dir) throw new Error("Built site not found in dist/client or .output/public");
  // Self-hosted sites have no Lovable asset proxy: materialize pointer URLs in the exported folder.
  for (const file of readdirSync("src/assets").filter((name) => name.endsWith(".asset.json"))) {
    const asset = JSON.parse(readFileSync(`src/assets/${file}`, "utf8"));
    if (!asset.url.startsWith("/__l5e/assets-v1/") || asset.url.includes("..")) throw new Error(`Invalid asset path: ${file}`);
    const response = await fetch(new URL(asset.url, "https://rozitta-s-mires.lovable.app"));
    if (!response.ok || response.headers.get("content-type")?.split(";")[0] !== asset.content_type) throw new Error(`Could not export asset ${file}: ${response.status}`);
    const target = `${dir}${asset.url}`;
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, Buffer.from(await response.arrayBuffer()));
  }
  const shell = existsSync(`${dir}/_shell.html`) ? `${dir}/_shell.html` : `${dir}/index.html`;
  if (shell !== `${dir}/index.html`) copyFileSync(shell, `${dir}/index.html`);
  copyFileSync(shell, `${dir}/404.html`); // hosts that serve 404.html for unknown paths
  writeFileSync(`${dir}/_redirects`, "/*  /index.html  200\n"); // Netlify/Cloudflare-style SPA fallback
  console.log(`static site ready in ${dir} (index.html) — point your hosting at this folder`);
}
