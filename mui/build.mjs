// The adapter's JavaScript, from src/: its types are read from the source itself. `npm install` runs it (package.json: prepare).
import { build } from "esbuild";
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
await build({
  entryPoints: readdirSync(join(here, "src")).map((f) => join(here, "src", f)),
  outdir: join(here, "dist"),
  format: "esm",
  target: "es2022",
  jsx: "automatic",
});
