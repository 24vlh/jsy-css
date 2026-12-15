import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { build } from "esbuild";

const outdir = "dist/jsy-css";
const entries = ["all.css", "foundation.css", "fonts.css"];
export async function buildPackage() {
  await mkdir(outdir, { recursive: true });
  await build({
    entryPoints: entries.map((name) => `src/${name}`),
    bundle: true,
    outdir,
    loader: { ".ttf": "file" },
    assetNames: "assets/fonts/[name]",
    legalComments: "none",
    logOverride: { "css-syntax-error": "error" },
  });
  await copyFile("assets/fonts/OFL.txt", `${outdir}/assets/fonts/OFL.txt`);
  const manifest = {
    name: "@24vlh/jsy-css",
    version: "0.0.0",
    private: true,
    sideEffects: ["**/*.css"],
    exports: Object.fromEntries(entries.map((name) => [`./${name}`, `./${name}`])),
  };
  await writeFile(`${outdir}/package.json`, `${JSON.stringify(manifest, null, 2)}\n`);
}

if (import.meta.main) await buildPackage();
