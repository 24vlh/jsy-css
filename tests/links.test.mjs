import assert from "node:assert/strict";
import { readdir } from "node:fs/promises";
import test from "node:test";
import { catalogue, compositions, pages, topics } from "../scripts/catalogue.mjs";
import { guideFiles } from "../scripts/guide.mjs";

// Read the finished guide as text, with the links in closed sections too. No browser is needed.
test("every link and picture of the guide leads somewhere", async () => {
  const files = await guideFiles("dist/jsy-css");
  const routes = topics.map(({ id }) => `${id}.html`);
  assert.equal(new Set(routes).size, routes.length);
  assert.equal(new Set(catalogue.map((group) => group.anchor)).size, catalogue.length);
  assert.deepEqual(
    (await readdir("docs/pages")).filter((name) => name.endsWith(".html")).sort(),
    Object.keys(pages)
      .map((id) => `${id}.html`)
      .sort(),
  );
  const documents = new Map();
  for (const [file, bytes] of files) {
    if (!file.endsWith(".html") || file.startsWith("frame-")) continue;
    const html = bytes.toString().replaceAll(/<code>.*?<\/code>/gs, "");
    const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), (match) => match[1]);
    assert.equal(new Set(ids).size, ids.length, `Duplicate ID in ${file}`);
    assert.doesNotMatch(html, /target="_blank"/);
    documents.set(file, html);
  }
  assert.deepEqual(
    [...documents.keys()].sort(),
    [...routes.flatMap((file) => [file, `example-${file}`]), "downloads/gauge-kit.html"].sort(),
  );
  const links = (html) =>
    Array.from(html.matchAll(/href="\.\/([\w-]+\.html)"/g), (match) => match[1]);
  const all = documents
    .get("index.html")
    .match(/<nav class="jsy-page-directory guide-directory".*?<\/nav>/s);
  assert.deepEqual(links(all[0]), routes);
  for (const route of routes) {
    const html = documents.get(route);
    const menu = html.match(/<nav aria-label="CSS documentation">.*?<\/nav>/s)[0];
    assert.deepEqual(links(menu), routes, `Missing link on ${route}`);
    assert.deepEqual(
      [...menu.matchAll(/href="\.\/([^"]+)" aria-current="page"/g)].map((m) => m[1]),
      [route],
    );
    assert.match(html, /class="guide-pane"/);
    assert.ok(html.includes(`href="./example-${route}"`));
    const standalone = documents.get(`example-${route}`);
    assert.doesNotMatch(standalone, /class="(?:masthead|sidebar|guide-pane)"|src="\.\/guide[-.]/);
    if (Object.hasOwn(compositions, route.slice(0, -5))) {
      for (const path of links(standalone))
        assert.ok(
          !Object.hasOwn(compositions, path.slice(0, -5)),
          `Left standalone example at ${path}`,
        );
    }
  }
  const missing = [];
  for (const [file, html] of documents) {
    for (const [, path, hash] of html.matchAll(
      /(?:href|src|poster)="\.\/([^"#?]+)(?:\?[^"#]*)?(?:#([^"]+))?"/g,
    )) {
      if (!files.has(path)) missing.push(`${file}: ${path}`);
      else if (hash && !documents.get(path)?.includes(`id="${hash}"`))
        missing.push(`${file}: ${path}#${hash}`);
    }
  }
  assert.deepEqual(missing, []);
});

test("a link inside an example still works after someone copied the code", async () => {
  const dead = [];
  for (const [file, bytes] of await guideFiles("dist/jsy-css")) {
    if (!file.endsWith(".html")) continue;
    for (const [, listing] of bytes.toString().matchAll(/manual-markup.*?<code>(.*?)<\/code>/gs)) {
      const code = listing.replaceAll(/<\/?span[^>]*>/g, "").replaceAll("&quot;", '"');
      for (const [, id] of code.matchAll(/href="#([^"]+)"/g))
        if (!code.includes(` id="${id}"`)) dead.push(`${file}: #${id}`);
    }
  }
  assert.deepEqual(dead, []);
});
