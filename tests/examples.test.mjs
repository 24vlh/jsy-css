import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { promisify } from "node:util";
import postcss from "postcss";
import { compositions } from "../scripts/catalogue.mjs";
import { sitePages } from "../scripts/page-directory.mjs";
import { parts, scriptParts, stylesheetsFor } from "../scripts/parts.mjs";
import { profiles } from "../scripts/places.mjs";

const names = (css) => new Set(Array.from(css.matchAll(/\.(jsy-[\w-]+)/g), ([, name]) => name));

test("every part is in all.css once and in no hidden file", async () => {
  const files = [];
  for (const folder of ["components", "patterns"])
    for (const name of await readdir(`src/${folder}`)) files.push(`${folder}/${name}`);
  assert.deepEqual([...parts].sort(), files.sort());
});

test("an example gets the stylesheets of its classes in the order of all.css", () => {
  assert.deepEqual(stylesheetsFor('<p class="jsy-field"><a class="jsy-button jsy-cluster">'), [
    "components/button.css",
    "components/field.css",
  ]);
  // The script of an example can add a part that its page does not show yet.
  assert.deepEqual(stylesheetsFor("<ul>", 'item.className = "jsy-toast-region";'), [
    "components/toast.css",
  ]);
  assert.deepEqual(stylesheetsFor('<main class="jsy jsy-stack jsy-measure">'), []);
});

test("the directory of the example site lists every page that carries its header", async () => {
  const carries = [];
  for (const id of Object.keys(compositions)) {
    const source = `docs/examples/${Object.hasOwn(profiles, id) ? "profile" : id}.html`;
    if ((await readFile(source, "utf8")).includes("<!-- site header -->")) carries.push(id);
  }
  assert.ok(carries.length > 20);
  assert.deepEqual([...sitePages].sort(), carries.sort());
});

test("the foundation names no class of a part", async () => {
  // The list of parts would give such a class to the foundation and leave its own file out.
  const own = new Map();
  for (const file of parts)
    postcss.parse(await readFile(`src/${file}`, "utf8")).walkRules(({ selector }) => {
      const blocks = new Set([...names(selector)].map((name) => name.split(/--|__/)[0]));
      if (blocks.size === 1) own.set([...blocks][0], file);
    });
  const taken = [];
  for (const [block, file] of own)
    if (!stylesheetsFor(`<p class="${block}">`).length) taken.push(`${block} of ${file}`);
  assert.deepEqual(taken, []);
});

test("the guide explains every setting that its examples use", async () => {
  const texts = [await readFile("README.md", "utf8"), await readFile("FOUNDATIONS.md", "utf8")];
  for (const file of await readdir("docs/pages"))
    texts.push(await readFile(`docs/pages/${file}`, "utf8"));
  // What stands in an example or in its code explains nothing.
  const explained = new Set(
    texts.flatMap((text) =>
      text.replaceAll(/<template\b.*?<\/template>/gs, "").match(/--jsy-[\w-]+/g),
    ),
  );
  const open = [];
  for (const file of await readdir("docs/examples")) {
    const text = await readFile(`docs/examples/${file}`, "utf8");
    for (const [, styles] of text.matchAll(/\bstyle="([^"]*)"/g))
      for (const [, name] of styles.matchAll(/(--jsy-[\w-]+)\s*:/g))
        if (!explained.has(name)) open.push(`${name} in ${file}`);
  }
  assert.deepEqual([...new Set(open)], []);
});

test("a script for a part of the library works on any page, not only in the guide", async () => {
  // The guide puts each example into #sample. A script that asks for it does nothing in another page, so
  // none that the guide offers to save may do it, however it asks.
  const offered = new Set();
  for (const file of await readdir("docs/pages"))
    for (const [, name] of (await readFile(`docs/pages/${file}`, "utf8")).matchAll(
      /href="\.\/example-([\w-]+)\.js" download/g,
    ))
      for (const part of scriptParts(name)) offered.add(`${part}.js`);
  assert.ok(offered.size > 40, "The guide offers its scripts");
  const bound = [];
  for (const name of offered)
    if (/#sample\b|["'`]sample["'`]/.test(await readFile(`docs/examples/${name}`, "utf8")))
      bound.push(name);
  assert.deepEqual(bound, []);
});

test("the class reference names every class of the stylesheets, and no others", async () => {
  const documented = new Set();
  for (const file of await readdir("docs/pages")) {
    const page = await readFile(`docs/pages/${file}`, "utf8");
    const table =
      page.match(/<h2>Class reference<\/h2>\s*<table\b[^>]*>(.*?)<\/table>/s)?.[1] ?? "";
    // The class alone counts. An entry such as a.jsy-chip explains one use of it.
    for (const [, cell] of table.matchAll(/<tr>\s*<td>(.*?)<\/td>/gs))
      for (const [code] of cell.matchAll(/<code>\..*?<\/code>/gs))
        for (const name of names(code)) documented.add(name);
  }
  const styled = new Set();
  for (const file of await readdir("src", { recursive: true }))
    if (file.endsWith(".css"))
      for (const name of names(
        (await readFile(`src/${file}`, "utf8")).replace(/\/\*.*?\*\//gs, ""),
      ))
        styled.add(name);
  assert.deepEqual([...documented].sort(), [...styled].sort());
});

test("the command writes the imports for the classes in a folder", async (t) => {
  const { buildPackage } = await import("../scripts/build.mjs");
  await buildPackage();
  const folder = await mkdtemp(join(tmpdir(), "jsy-pick-"));
  t.after(() => rm(folder, { recursive: true, force: true }));
  await mkdir(join(folder, "pages/node_modules"), { recursive: true });
  await writeFile(join(folder, "pages/list.html"), '<table class="jsy-table jsy-stack">');
  await writeFile(join(folder, "app.ts"), 'const open = "jsy-button jsy-button--primary";');
  await writeFile(join(folder, "pages/node_modules/other.js"), '"jsy-tabs"');
  const { stdout } = await promisify(execFile)("node", ["dist/jsy-css/pick.js", folder]);
  assert.deepEqual(stdout.match(/@import .*/g), [
    '@import "@24vlh/jsy-css/foundation.css";',
    '@import "@24vlh/jsy-css/components/button.css";',
    '@import "@24vlh/jsy-css/components/table.css";',
  ]);
});

test("a class has its own rules in one file only", async () => {
  const { register } = await import("../scripts/parts.mjs");
  const files = new Map();
  for (const file of register.order) {
    postcss.parse(await readFile(`src/${file}`, "utf8")).walkRules((rule) => {
      // Only the part itself, without another part around it, a state or a modifier.
      for (const selector of rule.selector.split(/,(?![^(]*\))/)) {
        const block = /^\s*(?::where\()?\.jsy \.(jsy-[a-z0-9]+(?:-[a-z0-9]+)*)\)?\s*$/.exec(
          selector,
        )?.[1];
        if (block) files.set(block, (files.get(block) ?? new Set()).add(file));
      }
    });
  }
  const twice = [...files].filter(([, names]) => names.size > 1);
  assert.deepEqual(
    twice.map(([block, names]) => `${block}: ${[...names].join(", ")}`),
    [],
  );
});

test("every search field of the guide starts with the magnifier", async () => {
  // The frame looks the same on a button that opens the search, so the symbol has to be the same too.
  const other = [];
  let fields = 0;
  for (const folder of ["docs/examples", "docs/pages"])
    for (const file of (await readdir(folder)).filter((name) => name.endsWith(".html")))
      for (const [, next] of (await readFile(`${folder}/${file}`, "utf8")).matchAll(
        /<\w+[^>]* class="(?:[^"]* )?jsy-search__field(?: [^"]*)?"[^>]*>\s*([^\n]*)/g,
      )) {
        fields++;
        if (!next.startsWith("<!-- glyph Search -->")) other.push(`${file}: ${next}`);
      }
  assert.ok(fields > 0);
  assert.deepEqual(other, []);
});

test("a page that moves into the next one says so in its own head", async () => {
  // The browser asks when the content begins. A style sheet can arrive after that.
  const files = (await readdir("src", { recursive: true })).filter((name) => name.endsWith(".css"));
  const late = [];
  for (const file of files)
    if ((await readFile(`src/${file}`, "utf8")).includes("@view-transition")) late.push(file);
  assert.deepEqual(late, []);
  assert.match(await readFile("docs/page-movement.html", "utf8"), /^<style>[^<]+@view-transition/);
  const pages = [];
  for (const name of await readdir("docs/frames")) {
    const [first, ...rest] = (await readFile(`docs/frames/${name}`, "utf8")).split("\n");
    if (rest.join().includes("--jsy-motion-name")) pages.push(name);
    assert.equal(first.includes('"moves": true'), pages.includes(name), name);
  }
  assert.ok(pages.length > 1);
});
