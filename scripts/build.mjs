import { mkdir, writeFile } from "node:fs/promises";
import { build } from "esbuild";

const outdir = "dist/jsy-css";
const entries = ["all.css", "foundation.css"];
await mkdir(outdir, { recursive: true });
await build({
  entryPoints: entries.map((name) => `src/${name}`),
  bundle: true,
  outdir,
  legalComments: "none",
  logOverride: { "css-syntax-error": "error" },
});
const manifest = {
  name: "@24vlh/jsy-css",
  version: "0.0.0",
  private: true,
  sideEffects: ["**/*.css"],
  exports: Object.fromEntries(entries.map((name) => [`./${name}`, `./${name}`])),
};
await writeFile(`${outdir}/package.json`, `${JSON.stringify(manifest, null, 2)}\n`);
