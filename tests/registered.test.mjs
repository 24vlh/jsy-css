import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import postcss from "postcss";

// A registered name has one meaning and one starting value for the whole page. A second part that takes the same
// name for something else gets that value and not its own.
function shared(files) {
  const home = new Map();
  const roots = Object.entries(files).map(([file, css]) => [file, postcss.parse(css)]);
  for (const [file, root] of roots)
    root.walkAtRules("property", ({ params }) => home.set(params.trim(), file));
  const faults = new Set();
  for (const [file, root] of roots)
    root.walkDecls(({ prop, value }) => {
      for (const name of [prop, ...(value.match(/--[\w-]+/g) ?? [])])
        if (home.has(name) && home.get(name) !== file) faults.add(`${file}: ${name}`);
    });
  return { names: home.size, faults: [...faults] };
}

test("a registered name is used only in the file that registers it", async () => {
  const files = {};
  for (const name of await readdir("src", { recursive: true }))
    if (name.endsWith(".css")) files[name] = await readFile(`src/${name}`, "utf8");
  const { names, faults } = shared(files);
  assert.ok(names > 0);
  assert.deepEqual(faults, []);
});

test("a second use of a registered name is found, whether it is set or read", () => {
  const registered =
    '@property --_edge { syntax: "<length>"; inherits: false; initial-value: 0px }';
  const files = {
    "fade.css": `${registered} a { mask-size: var(--_edge) }`,
    "bar.css": "b { top: calc(0px - var(--_edge, 0px)) }",
    "sheet.css": "c { --_edge: 2rem }",
    "other.css": "d { --_edge-other: 2rem }",
  };
  assert.deepEqual(shared(files), { names: 1, faults: ["bar.css: --_edge", "sheet.css: --_edge"] });
});
