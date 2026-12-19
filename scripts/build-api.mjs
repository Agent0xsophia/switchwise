// Bundles the API (express, zod and the engine inlined) into api/index.mjs, a single Vercel function.
import { build } from "esbuild";
import path from "node:path";

await build({
  stdin: {
    contents: 'import { app } from "../apps/server/src/app.ts";\nexport default app;\n',
    resolveDir: path.resolve("api"),
    sourcefile: "vercel-entry.ts",
    loader: "ts",
  },
  outfile: "api/index.mjs",
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node20",
  sourcemap: false,
  logLevel: "info",
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
});
