import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { build } from "esbuild";
import workspace from "../package.json" with { type: "json" };
import { compact } from "./compact.mjs";
import { differences, fragile } from "./compare.mjs";
import { iconFiles } from "./icons.mjs";
import { parts, register } from "./parts.mjs";

const outdir = "dist/jsy-css";
const repository = "https://github.com/24vlh/jsy-css";
export const stylesheets = [
  "all.css",
  "developer.css",
  "foundation.css",
  "fonts.css",
  "fonts-complete.css",
  ...parts,
];

// TypeScript finds the types of an icon module beside it.
export const target = (name) =>
  name.endsWith(".js")
    ? { types: `./${name.replace(/js$/, "d.ts")}`, default: `./${name}` }
    : `./${name}`;

// How much a visitor may have to load, in bytes as a server sends them. A part that needs more has
// probably become two parts. Raise a number only with a reason.
export const limits = {
  "all.css": 64_000,
  "developer.css": 18_000,
  "foundation.css": 6_500,
  "fonts.css": 1_500,
  "icons/core.js": 8_000,
};
export const limitOf = (name) => limits[name] ?? 5_000;

/** Every rule of the source stands in the package, and an application can minify it again. */
async function checkPackage(folder) {
  const faults = [];
  for (const name of stylesheets) {
    const css = await readFile(`${folder}/${name}`, "utf8");
    for (const fault of differences(`src/${name}`, css)) faults.push(`${name}: ${fault}`);
  }
  for (const value of await fragile(await readFile(`${folder}/all.css`, "utf8")))
    faults.push(`Another minifier changes the meaning of ${value}`);
  for (const name of [
    ...stylesheets,
    ...Object.keys(iconFiles).filter((one) => one.endsWith(".js")),
  ]) {
    const size = gzipSync(await readFile(`${folder}/${name}`), { level: 9 }).length;
    if (size > limitOf(name)) faults.push(`${name}: ${size} bytes, ${limitOf(name)} are allowed`);
  }
  if (faults.length) throw new Error(`The package is not as it should be.\n${faults.join("\n")}`);
}

export async function buildPackage() {
  // A file that was renamed or removed must not stay in the package.
  await rm(outdir, { recursive: true, force: true });
  await mkdir(outdir, { recursive: true });
  await build({
    entryPoints: stylesheets.map((name) => `src/${name}`),
    outbase: "src",
    bundle: true,
    outdir,
    loader: { ".woff2": "file" },
    assetNames: "assets/fonts/[name]",
    legalComments: "none",
    // Only spaces and comments go. A tool that also rewrites values once changed the meaning of one,
    // and compressed the files are no smaller for it.
    minifyWhitespace: true,
    logOverride: { "css-syntax-error": "error" },
  });
  for (const name of stylesheets) {
    const file = `${outdir}/${name}`;
    await writeFile(file, compact(await readFile(file, "utf8")));
  }
  await copyFile("assets/fonts/OFL.txt", `${outdir}/assets/fonts/OFL.txt`);
  await copyFile("LICENSE", `${outdir}/LICENSE`);
  await mkdir(`${outdir}/icons`, { recursive: true });
  for (const [file, content] of Object.entries(iconFiles))
    await writeFile(`${outdir}/${file}`, content);
  await checkPackage(outdir);
  // The numbers behind the look, for a chart, a mail or a program that cannot read CSS.
  await copyFile("values.json", `${outdir}/values.json`);
  // The tool that writes a stylesheet with only the parts in use, and the list it reads.
  await copyFile("scripts/pick.mjs", `${outdir}/pick.js`);
  await writeFile(`${outdir}/parts.json`, `${JSON.stringify(register, null, 2)}\n`);
  // A build that is tried out before the release says which one it is, such as 1.0.0-rc.1.build.7.
  const { JSY_BUILD: number } = process.env;
  // Links to other documents and pictures have to work outside the repository too. The tag names the
  // candidate and not the build.
  const tag = `v${workspace.version}${number ? `-${number.replace(/\.build\.\d+$/, "")}` : ""}`;
  const readme = await readFile("README.md", "utf8");
  await writeFile(
    `${outdir}/README.md`,
    readme
      .replaceAll(/\]\((?!https?:|#)([^)]+)\)/g, `](${repository}/blob/${tag}/$1)`)
      .replaceAll(
        /(src|srcset)="(?!https?:)(\.github\/[^"]+)"/g,
        `$1="${repository}/raw/${tag}/$2"`,
      ),
  );
  const manifest = {
    name: "@24vlh/jsy-css",
    version: number ? `${workspace.version}-${number}` : workspace.version,
    description: workspace.description,
    license: workspace.license,
    homepage: `${repository}#readme`,
    repository: { type: "git", url: `git+${repository}.git` },
    private: true,
    type: "module",
    sideEffects: ["**/*.css"],
    style: "./all.css",
    bin: { "jsy-css": "./pick.js" },
    exports: {
      ".": "./all.css",
      ...Object.fromEntries(
        [...stylesheets, ...Object.keys(iconFiles)]
          .filter((name) => !name.endsWith(".d.ts"))
          .map((name) => [`./${name}`, target(name)]),
      ),
      "./parts.json": "./parts.json",
      "./values.json": "./values.json",
      "./package.json": "./package.json",
    },
  };
  await writeFile(`${outdir}/package.json`, `${JSON.stringify(manifest, null, 2)}\n`);
}

if (import.meta.main) await buildPackage();
