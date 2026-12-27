import assert from "node:assert/strict";
import postcss from "postcss";
import selectorParser from "postcss-selector-parser";
import { topics } from "../scripts/catalogue.mjs";
import { presentation, samePresentation } from "./guide-presentation.mjs";
import { fonts } from "./still.mjs";

// Read the exported HTML in inert documents. No guide or example script can
// supply a missing dependency or element to a copied document.
function documents(html) {
  const page = document.createElement("template");
  page.innerHTML = html;
  const blocks = page.content.querySelectorAll(".guide-demo");
  const guide = page.content.querySelector("article.jsy-manual__body");
  const headings = Array.from(guide.querySelectorAll(":scope > h2"), (h) => h.textContent);
  const quick = guide.querySelector(".manual-quick code");
  const full = guide.querySelector(".manual-page code");
  const application = guide.classList.contains("guide-build");
  if (!full?.textContent.startsWith("<!doctype html>")) throw new Error("Missing full document");
  if (application) {
    if (
      headings.join("|") !== "How it works|Build this page" ||
      !page.content.querySelector("#sample")
    )
      throw new Error("Missing application walkthrough");
  } else if (
    // On "Which part do I need?" tables that compare the parts take the place of the classes.
    !/Quick implementation\|Full implementation(\|.*)?\|Class reference/.test(headings.join("|")) &&
    !headings.includes("Ask for something")
  ) {
    throw new Error("Missing implementation or class reference");
  } else if (
    !quick?.textContent.trim() ||
    !guide.querySelector(".manual-quick [data-copy]") ||
    !guide.querySelector(".jsy-manual__table tbody td") ||
    blocks.length < 2
  )
    throw new Error("Missing example, implementation or class reference");
  for (const match of full.textContent.matchAll(
    /(?:src|href|poster)="(\.\/[\w./-]+)(?:#[^"]*)?"/g,
  )) {
    const path = match[1];
    if (
      !path.endsWith(".html") &&
      !guide.querySelector(`.manual-resources:has(+ .manual-page) a[download][href="${path}"]`)
    )
      throw new Error(`Missing download for ${path}`);
  }
  const examples = Array.from(blocks, (demo) => {
    if (!application && !demo.querySelector(".jsy-manual__stage > .jsy"))
      throw new Error("Missing live example");
    const source = demo.querySelector(".manual-document code").textContent;
    const doc = new DOMParser().parseFromString(source, "text/html");
    // The film player only mounts after a visitor chooses a clip.
    for (const nested of doc.querySelectorAll("template")) nested.replaceWith(nested.content);
    const ids = [...doc.querySelectorAll("[id]")].map((el) => el.id);
    const broken = ids.filter((id, i) => ids.indexOf(id) !== i);
    for (const attr of [
      "for",
      "aria-controls",
      "aria-labelledby",
      "aria-describedby",
      "commandfor",
      "popovertarget",
      "list",
    ]) {
      for (const el of doc.querySelectorAll(`[${attr}]`)) {
        for (const id of el.getAttribute(attr).split(/\s+/)) {
          if (!ids.includes(id)) broken.push(`${attr}=${id}`);
        }
      }
    }
    const assets = new Set();
    for (const node of doc.querySelectorAll("[src],[data-src],[poster],[href]")) {
      for (const attr of ["src", "data-src", "poster", "href"]) {
        const path = node.getAttribute(attr);
        if (path && attr !== "href" && !path.startsWith("./") && !path.startsWith("data:"))
          broken.push(`${attr}=${path}`);
        if (path?.startsWith("#") && !ids.includes(path.slice(1))) broken.push(path);
        if (path?.startsWith("./") && !path.includes(".html")) assets.add(path.split("#")[0]);
      }
    }
    const listed = [...demo.querySelectorAll(".guide-files a[download]")].map((a) =>
      a.getAttribute("href"),
    );
    return {
      label: demo.querySelector(".jsy-manual__heading button").getAttribute("aria-label"),
      source,
      assets: [...assets],
      listed,
      broken,
      // checkExamples already compares the combined reference against its live rendering.
      combined: Boolean(demo.querySelector(".source a")),
    };
  });
  if (!application) {
    // A Full download must never conceal a missing Quick dependency.
    const demo = Array.from(blocks).findIndex(
      (block) => block.querySelector(".manual-markup code").textContent === quick.textContent,
    );
    if (demo < 0) throw new Error("Quick markup does not match a live example");
    const downloads = [];
    const title = Array.from(guide.querySelectorAll(":scope > h2")).find(
      (heading) => heading.textContent === "Quick implementation",
    );
    for (let el = title.nextElementSibling; el.localName !== "h2"; el = el.nextElementSibling) {
      for (const link of el.querySelectorAll("a[download]"))
        downloads.push(link.getAttribute("href"));
    }
    examples[demo].quick = downloads;
  }
  const reference = [];
  const classes = Array.from(guide.querySelectorAll(":scope > h2")).find(
    (heading) => heading.textContent === "Class reference",
  );
  if (classes) {
    const table = classes.nextElementSibling;
    for (const row of table.tBodies[0].rows) {
      for (const code of row.cells[0].querySelectorAll("code")) {
        const name = code.textContent.trim();
        if (!name.startsWith(".")) continue;
        if (!row.cells[1]?.textContent.trim()) throw new Error(`Missing explanation for ${name}`);
        // A combined selector can describe two classes on the same element.
        for (const token of name.slice(1).split(".")) reference.push(`.${token}`);
      }
    }
  }
  return { examples, reference };
}

// Compare the installed selectors to actual reference cells. Examples, snippets and
// the guide's own markup can all use a class without ever explaining it.
export async function verifyReference(page, origin, files) {
  const reference = new Map();
  for (const { id } of topics) {
    const { reference: names } = await page.evaluate(documents, files.get(`${id}.html`).toString());
    for (const name of names) {
      if (!reference.has(name)) reference.set(name, []);
      reference.get(name).push(`${id}.html`);
    }
  }
  const selectors = new Set();
  const parser = selectorParser((root) =>
    root.walkClasses((node) => {
      selectors.add(`.${node.value}`);
    }),
  );
  for (const bundle of ["all.css", "developer.css"]) {
    postcss.parse(files.get(bundle).toString()).walkRules((rule) => {
      parser.processSync(rule.selector);
    });
  }
  assert.deepEqual([...reference.keys()].sort(), [...selectors].sort(), "CSS class reference");
  await page.goto(`${origin}/index.html`);
  await page.getByRole("button", { name: "Search guide" }).click();
  const results = await page.locator("#guide-search").evaluate(
    (dialog, names) => {
      const input = dialog.querySelector('input[type="search"]');
      return names.map((name) => {
        input.value = name;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        return [name, dialog.querySelector("nav a")?.pathname.slice(1)];
      });
    },
    [...selectors],
  );
  for (const [name, path] of results) {
    assert.ok(reference.get(name).includes(path), `First result for ${name}: ${path}`);
  }
}

/** An empty page beside the guide, as in somebody's own application. `show` puts a document into it. */
async function emptyPage(page, origin) {
  const consumer = await page.context().newPage();
  const url = `${origin}/consumer.html`;
  let html = "<!doctype html>";
  await consumer.route(url, (route) => route.fulfill({ contentType: "text/html", body: html }));
  await consumer.goto(url);
  await page.bringToFront();
  async function show(source) {
    // Give application scripts their own window. Static examples can reuse a blank page.
    const reload = source.includes("<script") || html.includes("<script");
    html = source;
    if (reload) await consumer.goto(url);
    else await consumer.setContent(source);
    await fonts(consumer);
  }
  return { consumer, show };
}

/** What a person copies from a page brings what they chose there and nothing that they typed. */
export async function verifyCopies(page, origin) {
  const { consumer, show } = await emptyPage(page, origin);

  const query = "?appearance=dark&theme=blue&density=compact&scale=125";
  await page.goto(`${origin}/fields.html${query}`);
  const example = page.locator(".guide-demo").filter({ has: page.locator("#batch-size") });
  await page.locator("#report-title").fill("Unpublished title");
  await example.locator(".jsy-manual__heading button").click();
  await example.locator(".manual-document summary").click();
  await example.locator(".guide-files > summary").click();
  assert.equal(await page.locator(".guide-files[open]").count(), 1);
  await example.locator(".manual-document [data-copy]").click();
  await example.locator("output").filter({ hasText: "Copied" }).waitFor();
  const source = await page.evaluate(() => navigator.clipboard.readText());
  assert.equal(source, await example.locator(".manual-document code").textContent());
  assert.doesNotMatch(source, /report-title|Unpublished title/);
  assert.doesNotMatch(await page.locator(".source code").textContent(), /Unpublished title/);
  await show(source);
  assert.ok(await consumer.locator("#batch-help").isHidden(), "A new form opens without errors");
  await consumer.locator("#batch-size").fill("12");
  await consumer.keyboard.press("Tab");
  await consumer.locator("#batch-help").waitFor();
  await consumer.locator("#batch-size").fill("6");
  assert.ok(await consumer.locator("#batch-help").isHidden());

  await page.goto(`${origin}/reading-room.html${query}`);
  const draft = page.locator("#sample textarea");
  await draft.fill("Unpublished observation");
  await page.locator(".guide-composition button[commandfor]").click();
  await page.locator(".source summary").click();
  await page.locator(".source [data-copy]").click();
  await page.locator(".source output").filter({ hasText: "Copied" }).waitFor();
  const html = await page.evaluate(() => navigator.clipboard.readText());
  assert.doesNotMatch(html, /Unpublished observation|\?appearance=|preview\.js|guide\.js/);
  assert.match(html, /data-jsy-scale="125"/);
  assert.equal(await draft.inputValue(), "Unpublished observation");
  await consumer.close();
}

/** Every example of one page works in a page of its own with only the files that the guide names for it. */
export async function verifyPortable(page, origin, id, files) {
  const { consumer, show } = await emptyPage(page, origin);
  async function render(source) {
    await show(source);
    return presentation(consumer, null, consumer.locator("body.jsy,body > .jsy").first());
  }
  const html = await consumer.evaluate(async (url) => (await fetch(url)).text(), `./${id}.html`);
  // The files that the linked fonts.css asks for, with their licence.
  const css = await consumer.evaluate(async () => (await fetch("./fonts.css")).text());
  const letters = [...css.matchAll(/url\("?(\.\/assets\/fonts\/[^")]+)/g)].map(([, file]) => file);
  assert.ok(letters.length >= 3, `fonts.css asks for ${letters.length} files`);
  letters.push("./assets/fonts/OFL.txt");
  const { examples: blocks } = await page.evaluate(documents, html);
  assert.ok(blocks.length, id);
  for (const { label, source, assets, listed, broken, combined, quick } of blocks) {
    const name = `${id} / ${label}`;
    assert.match(source, /^<!doctype html>/, name);
    assert.doesNotMatch(
      source,
      /(?:guide\.css|guide\.js|preview\.js|\?appearance=|\{\{markup\}\})/,
      name,
    );
    assert.deepEqual(broken, [], name);
    const required = [...assets, "./all.css", ...letters];
    assert.deepEqual([...listed].sort(), required.sort(), name);
    for (const path of listed) assert.ok(files.has(path.slice(2)), `${name} missing ${path}`);
    for (const suffix of [".css", ".js"]) {
      const ordered = (paths) =>
        paths.filter((path) => path.endsWith(suffix) && path !== "./all.css");
      assert.deepEqual(ordered(listed), ordered(assets), name);
    }
    if (quick) {
      const bundle = id === "developer" ? "./developer.css" : "./all.css";
      const paths = [bundle, ...assets.filter((path) => !path.endsWith(".css"))];
      assert.deepEqual(quick.sort(), paths.sort(), `${name} Quick downloads`);
      for (const path of quick) assert.ok(files.has(path.slice(2)), `${name} missing ${path}`);
    }
    if (combined) continue;
    const full = source
      .replace(/\.\/(?:foundation|developer)\.css/, "./all.css")
      .replaceAll(/<link rel="stylesheet" href="\.\/(?:components|patterns)\/[\w-]+\.css">/g, "");
    samePresentation(await render(full), await render(source), name);
  }
  await consumer.close();
}
