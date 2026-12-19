// Bundles the API (with the engine inlined) into apps/server/dist/index.js for production hosts.
import { build } from "esbuild";

await build({
  entryPoints: ["apps/server/src/index.ts"],
  outfile: "apps/server/dist/index.js",
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node20",
  sourcemap: false,
  logLevel: "info",
  // Keep npm packages external; inline our workspace engine.
  external: ["express", "cors", "dotenv", "zod"],
  banner: {
    js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
  },
});
