import { existsSync, readdirSync, readFileSync } from "node:fs";
import postcss from "postcss";
import { pick } from "./pick.mjs";

// src/all.css names every part once, in the order that every page uses.
export const parts = Array.from(
  readFileSync("src/all.css", "utf8").matchAll(
    /@import "\.\/((?:components|patterns)\/[\w-]+\.css)"/g,
  ),
  ([, name]) => name,
);

// Layout classes are part of foundation.css, which every page loads.
const foundation = new Set(
  ["src/base", "src/layout"].flatMap((folder) =>
    readdirSync(folder).flatMap((name) =>
      Array.from(
        readFileSync(`${folder}/${name}`, "utf8").matchAll(/\.(jsy-[a-z0-9]+(?:-[a-z0-9]+)*)/g),
        ([, block]) => block,
      ),
    ),
  ),
);

// A block belongs to the file that has the most rules for it alone. Other files only place it.
const blocks = {};
{
  const rules = new Map();
  for (const file of parts) {
    postcss.parse(readFileSync(`src/${file}`, "utf8")).walkRules((rule) => {
      const blocks = new Set(
        Array.from(rule.selector.matchAll(/\.(jsy-[a-z0-9]+(?:-[a-z0-9]+)*)/g), ([, name]) => name),
      );
      for (const block of blocks) {
        const counts = rules.get(block) ?? rules.set(block, new Map()).get(block);
        counts.set(file, (counts.get(file) ?? 0) + 1 / blocks.size ** 2);
      }
    });
  }
  for (const [block, counts] of [...rules].sort(([a], [b]) => (a < b ? -1 : 1)))
    if (!foundation.has(block)) blocks[block] = [...counts].sort((a, b) => b[1] - a[1])[0][0];
}
export const register = { order: parts, blocks };

// The stylesheets for the classes in an example, including those that its script adds.
export const stylesheetsFor = (...sources) => pick(sources.join("\n"), register);

// These pages combine the scripts of several examples.
const combined = {
  "list-details": ["focus-place", "list-width", "list-details"],
  "list-width": ["focus-place", "list-width"],
  inspection: ["focus-place", "list-width", "inspection"],
  "record-inspector": ["focus-place", "list-width", "record-inspector"],
  theatre: ["carousel", "film-search", "theatre"],
  "reading-journey": [
    "document",
    "images",
    "answer-cards",
    "sharing",
    "reading-journey",
    "participation",
  ],
  "device-operations": ["gateway-model", "device-operations"],
  launcher: ["launcher", "reorder"],
  "sign-in": ["show-password", "sign-in"],
  developer: ["installation", "project", "code"],
  installation: ["installation", "project", "code"],
  "tool-reference": ["project"],
  masthead: ["focus-place", "masthead"],
  "shell-menu": ["focus-place", "shell-menu"],
  "header-search": ["focus-place", "header-search"],
};

// These pages show another state of an example and share its script.
const shared = {
  playlist: "video",
  figures: "images",
  "place-collections": "directory",
  "single-choice": "questions",
  "multiple-choice": "questions",
  "searchable-selection": "selection",
  chips: "selection",
  transfers: "explorer",
  "qr-code": "copy-value",
};

// The script of a page has the name of its example.
export function scriptFor(id) {
  const name = shared[id] ?? id;
  return combined[name] || existsSync(`docs/examples/${name}.js`) ? name : "";
}

export const scriptParts = (name) => combined[name] ?? [name];
