#!/usr/bin/env node
// Writes the imports for the parts whose classes appear in some files or folders:
//   jsy-css src node_modules/@24vlh/jsy-angular/fesm2022/24vlh-jsy-angular.mjs > src/jsy.css
import { readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// The one rule for which file a class belongs to. The guide of JSY CSS uses it too.
export function pick(text, { order, blocks }) {
  const used = new Set();
  for (const [, block] of text.matchAll(/\b(jsy-[a-z0-9]+(?:-[a-z0-9]+)*)/g))
    if (Object.hasOwn(blocks, block)) used.add(blocks[block]);
  return order.filter((name) => used.has(name));
}

function read(path) {
  if (!statSync(path).isDirectory()) return readFileSync(path, "utf8");
  return readdirSync(path, { withFileTypes: true })
    .filter(({ name }) => name !== "node_modules" && !name.startsWith("."))
    .map((entry) => {
      const name = join(path, entry.name);
      const wanted =
        entry.isDirectory() ||
        /\.(?:[cm]?[jt]sx?|html?|vue|svelte|astro|md|mdx|php|cshtml|razor)$/i.test(name);
      return wanted ? read(name) : "";
    })
    .join("\n");
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const paths = process.argv.slice(2);
  if (!paths.length) {
    console.error(
      "Name the files or folders that use JSY CSS, for example: jsy-css src > src/jsy.css",
    );
    process.exit(1);
  }
  const parts = JSON.parse(readFileSync(new URL("./parts.json", import.meta.url), "utf8"));
  const files = pick(paths.map(read).join("\n"), parts);
  console.log("/* Written by jsy-css from the classes in use. Run it again after a change. */");
  for (const name of ["foundation.css", ...files]) console.log(`@import "@24vlh/jsy-css/${name}";`);
}
