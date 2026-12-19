// Builds Vercel's Build Output API layout (https://vercel.com/docs/build-output-api/v3):
//   .vercel/output/static            the site (apps/web/dist)
//   .vercel/output/functions/api.func the whole API, one Node function at /api/*
//   .vercel/output/config.json       routing: /api to the function, SPA fallback for pages
// Deterministic and independent of Vercel's framework auto-detection.
import { build } from "esbuild";
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { execSync } from "node:child_process";
import path from "node:path";

const out = path.resolve(".vercel/output");
await rm(out, { recursive: true, force: true });
await mkdir(path.join(out, "functions/api.func"), { recursive: true });

console.log("Building site...");
execSync("npm run build", { stdio: "inherit" });
await cp(path.resolve("apps/web/dist"), path.join(out, "static"), { recursive: true });

console.log("Bundling API...");
await build({
  stdin: {
    contents: 'import { app } from "../apps/server/src/app.ts";\nexport default app;\n',
    resolveDir: path.resolve("scripts"),
    sourcefile: "vercel-entry.ts",
    loader: "ts",
  },
  outfile: path.join(out, "functions/api.func/index.mjs"),
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  logLevel: "warning",
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
});

await writeFile(path.join(out, "functions/api.func/.vc-config.json"), JSON.stringify({
  runtime: "nodejs22.x",
  handler: "index.mjs",
  launcherType: "Nodejs",
  supportsResponseStreaming: true,
  maxDuration: 60,
}, null, 2));

await writeFile(path.join(out, "config.json"), JSON.stringify({
  version: 3,
  routes: [
    { src: "^/api(?:/.*)?$", dest: "/api" },
    { handle: "filesystem" },
    { src: "^/.*$", dest: "/index.html" },
  ],
}, null, 2));

console.log("Vercel output ready in .vercel/output");
