import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { delimiter, dirname, join } from "node:path";
import { chromium } from "playwright";
import { stylesheets } from "../scripts/build.mjs";
import fonts from "../scripts/fonts.json" with { type: "json" };
import { verifyComponents } from "./components.browser.mjs";
import { verifyGuide } from "./guide.browser.mjs";

// Run against the installed package, with no route to a working copy or external host.
const origin = "http://foundation.test";
const fixture = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Foundation checks</title><link rel="icon" href="data:,">
<style>
  .motion {transition: color 1s; scroll-behavior:smooth}
  .jsy[data-jsy-theme="custom"] {
    --jsy-theme-action: light-dark(#4b2576, #ddc2ff);
    --jsy-theme-on-action: light-dark(white, #21183d);
  }
</style>
<body><main id="root" class="jsy">
  <button type="button" class="motion" id="primary">Save changes</button>
  <a id="link" href="#next">Review details</a>
  <div id="panel" class="jsy" data-jsy-density="compact">
    <button id="secondary" type="button">Review</button>
    <div id="deep" class="jsy" data-jsy-theme="blue"><a href="#next">Details</a></div>
  </div>
  <section class="jsy-grid" id="grid">
    <div><h2>Reading and navigation</h2><p>AnUnbrokenReferenceThatMustWrapEvenAtDoubleSize</p></div>
    <div class="jsy-stack"><strong>System overview</strong><small>Last updated today</small>
    <button type="button">Review pending changes before continuing</button></div>
  </section>
  <div hidden class="jsy-grid" id="hidden">Hidden</div>
  <span id="next" class="jsy-sr-only">Details</span>
</main><aside id="outside" class="motion">Outside the scope</aside></body></html>`;

async function sheet(page, name) {
  await page.addStyleTag({ url: `${origin}/${name}.css` });
}
async function style(page, id, property) {
  return page
    .locator(`#${id}`)
    .evaluate((el, key) => getComputedStyle(el).getPropertyValue(key), property);
}
async function choose(page, id, values) {
  await page.locator(`#${id}`).evaluate((node, attributes) => {
    for (const [key, value] of Object.entries(attributes)) {
      const name = `data-jsy-${key}`;
      if (value === null) node.removeAttribute(name);
      else node.setAttribute(name, value);
    }
  }, values);
}

async function checkContrast(page) {
  const themes = ["rust", "blue", "teal", "green", "indigo", "violet"];
  const results = await page.evaluate((names) => {
    const surface = document.createElement("div");
    surface.className = "jsy";
    const ink = document.createElement("span");
    surface.append(ink);
    document.body.append(surface);
    const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    function luminance(role) {
      ink.style.color = `var(--jsy-color-${role})`;
      ctx.fillStyle = getComputedStyle(ink).color;
      ctx.fillRect(0, 0, 1, 1);
      const channels = Array.from(ctx.getImageData(0, 0, 1, 1).data)
        .slice(0, 3)
        .map((n) => n / 255)
        .map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4));
      return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
    }
    const checks = [];
    const actions = new Set();
    for (const appearance of ["light", "dark", "contrast"]) {
      surface.dataset.jsyAppearance = appearance;
      for (const theme of names) {
        surface.dataset.jsyTheme = theme;
        function pair(fg, bg, min = 4.5) {
          const a = luminance(fg),
            b = luminance(bg);
          checks.push({
            appearance,
            theme,
            fg,
            bg,
            min,
            ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
          });
        }
        if (appearance === "light") actions.add(luminance("action"));
        for (const bg of ["canvas", "surface", "surface-soft"]) {
          for (const role of ["text", "text-muted", "action", "action-hover"]) pair(role, bg);
          for (const role of ["focus", "border-strong"]) pair(role, bg, 3);
        }
        for (const role of ["positive", "negative", "warning", "info"]) {
          pair(role, "canvas");
          pair(role, "surface-soft");
          for (const fg of [role, "text", "action", "action-hover"]) pair(fg, `${role}-soft`);
        }
        // A conflict row keeps muted labels on the warning surface.
        pair("text-muted", "warning-soft");
        // Selected rows can contain links, status text, checkboxes and focus outlines.
        for (const role of ["text", "text-muted", "action", "action-hover", "positive", "warning"])
          pair(role, "action-soft");
        for (const role of ["focus", "border-strong"]) pair(role, "action-soft", 3);
        pair("on-action", "action");
        pair("on-action", "action-hover");
      }
    }
    surface.remove();
    return {
      count: checks.length,
      failures: checks.filter((c) => c.ratio < c.min),
      themes: actions.size,
    };
  }, themes);
  assert.equal(results.themes, themes.length);
  assert.deepEqual(results.failures, []);
  console.log("Contrast pairs checked:", results.count);
}

async function checkSurfaces(page) {
  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => document.activeElement.id), "primary");
  assert.equal(await style(page, "primary", "outline-width"), "3px");
  assert.equal(await style(page, "primary", "outline-style"), "solid");
  assert.equal(await style(page, "hidden", "display"), "none");
  assert.equal(await style(page, "next", "position"), "absolute");
  assert.equal(await style(page, "primary", "min-block-size"), "46px");
  assert.equal(await style(page, "secondary", "min-block-size"), "38px");
  assert.equal(await style(page, "outside", "--jsy-color-text"), "");
  assert.equal(await style(page, "outside", "box-sizing"), "content-box");
  assert.equal(await style(page, "root", "background-color"), "rgb(255, 255, 255)");
  await page.emulateMedia({ colorScheme: "dark" });
  const dark = await style(page, "root", "background-color");
  assert.notEqual(dark, "rgb(255, 255, 255)");
  assert.equal(await style(page, "panel", "background-color"), dark);
  await choose(page, "panel", { appearance: "light", density: "regular" });
  assert.equal(await style(page, "panel", "background-color"), "rgb(255, 255, 255)");
  assert.equal(await style(page, "secondary", "min-block-size"), "46px");
  assert.equal(await style(page, "root", "background-color"), dark);
  await choose(page, "root", { appearance: "contrast", scale: "150" });
  await choose(page, "panel", { appearance: null, density: "compact" });
  assert.equal(await style(page, "deep", "background-color"), "rgb(0, 0, 0)");
  assert.equal(
    await page.locator("#deep a").evaluate((el) => getComputedStyle(el).color),
    "rgb(255, 255, 0)",
  );
  assert.equal(await style(page, "deep", "font-size"), "24px");
  await choose(page, "deep", { appearance: "light", scale: "100" });
  assert.equal(
    await page.locator("#deep a").evaluate((el) => getComputedStyle(el).color),
    "rgb(32, 94, 150)",
  );
  assert.equal(await style(page, "deep", "font-size"), "16px");
  await choose(page, "root", { appearance: "system", theme: "custom", scale: "125" });
  assert.equal(await style(page, "link", "color"), "rgb(221, 194, 255)");
  await page.emulateMedia({ colorScheme: "light" });
  assert.equal(await style(page, "link", "color"), "rgb(75, 37, 118)");
  assert.equal(await style(page, "root", "font-size"), "20px");
  await choose(page, "root", { theme: null });
  assert.equal(await style(page, "link", "color"), "rgb(184, 61, 36)");
  await page.emulateMedia({ reducedMotion: "reduce", forcedColors: "active" });
  assert.equal(await style(page, "primary", "transition-duration"), "0s");
  assert.equal(await style(page, "outside", "transition-duration"), "1s");
  assert.equal(await style(page, "root", "--jsy-motion-duration"), "0ms");
  assert.equal(await style(page, "primary", "scroll-behavior"), "auto");
  assert.equal(await style(page, "primary", "outline-style"), "solid");
  assert.equal(await style(page, "primary", "border-top-style"), "solid");
  assert.equal(await style(page, "root", "--jsy-shadow-raised"), "none");
  await page.emulateMedia({
    reducedMotion: "no-preference",
    forcedColors: "none",
    colorScheme: "light",
  });
  await choose(page, "root", { motion: "reduce", scale: "100" });
  assert.equal(await style(page, "primary", "transition-duration"), "0s");
  const columns = () =>
    page
      .locator("#grid > *")
      .evaluateAll((items) => new Set(items.map((item) => item.getBoundingClientRect().left)).size);
  assert.equal(await columns(), 2);
  // The host can keep the old root-relative threshold or let the local scale
  // determine when the grid stops fitting two columns.
  await page.setViewportSize({ width: 820, height: 740 });
  assert.equal(await columns(), 2);
  await choose(page, "root", { scale: "200" });
  assert.equal(await columns(), 1);
  await page
    .locator("#grid")
    .evaluate((grid) => grid.style.setProperty("--jsy-column-min", "18rem"));
  assert.equal(await columns(), 2);
  await page.locator("#grid").evaluate((grid) => grid.style.removeProperty("--jsy-column-min"));
  await page.setViewportSize({ width: 320, height: 740 });
  assert.equal(await style(page, "primary", "font-size"), "32px");
  assert.equal(await columns(), 1);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);

  await choose(page, "root", { scale: "100" });
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  assert.equal(await style(page, "primary", "font-size"), "32px");
  assert.equal(await style(page, "secondary", "min-block-size"), "76px");
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
}

async function checkTouch(browser, path) {
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } });
  await page.setContent(fixture);
  await page.addStyleTag({ path });
  assert.equal(await page.evaluate(() => matchMedia("(any-pointer: coarse)").matches), true);
  assert.equal(await style(page, "primary", "min-block-size"), "46px");
  assert.equal(await style(page, "secondary", "min-inline-size"), "44px");
  assert.equal(await style(page, "secondary", "min-block-size"), "44px");
  await page.close();
}

export async function verifyFoundations(cwd) {
  const installed = createRequire(join(cwd, "package.json"));
  const files = new Map();
  for (const entry of stylesheets) {
    files.set(`/${entry}`, installed.resolve(`@24vlh/jsy-css/${entry}`));
  }
  for (const file of Object.keys(fonts))
    files.set(`/${file}`, join(dirname(files.get("/fonts.css")), file));
  const local = process.env.PATH.split(delimiter)
    .map((dir) => join(dir, "chromium-browser"))
    .find((path) => existsSync(path));
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || (process.env.GITHUB_ACTIONS ? undefined : local),
  });
  const errors = [];
  try {
    for (const entry of ["foundation", "all"]) {
      const requests = new Set();
      const page = await browser.newPage({
        colorScheme: "light",
        viewport: { width: 1280, height: 800 },
      });
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (["error", "warning"].includes(message.type())) errors.push(message.text());
      });
      await page.route("**/*", (route) => {
        const url = new URL(route.request().url());
        if (url.origin === origin) {
          if (url.pathname === "/")
            return route.fulfill({ contentType: "text/html", body: fixture });
          if (files.has(url.pathname)) {
            requests.add(url.pathname);
            return route.fulfill({ path: files.get(url.pathname) });
          }
        }
        errors.push("Unexpected request");
        return route.abort();
      });
      await page.goto(origin);
      await sheet(page, entry);
      await checkContrast(page);
      await checkSurfaces(page);
      assert.deepEqual([...requests], [`/${entry}.css`]);
      await sheet(page, "fonts");
      const weights = await page.evaluate(async () => {
        const faces = await Promise.all(
          [400, 600, 700].map((weight) => document.fonts.load(`${weight} 16px "JSY Plex"`)),
        );
        return faces.flat().map((face) => face.weight);
      });
      assert.deepEqual(weights, ["400", "600", "700"]);
      assert.equal([...requests].filter((name) => name.endsWith(".ttf")).length, 3);
      await page.close();
      await checkTouch(browser, files.get(`/${entry}.css`));
    }
    assert.deepEqual(errors, []);
    console.log("Installed stylesheets passed Chromium", browser.version());
    await verifyComponents(browser, files);
    await verifyGuide(browser, dirname(files.get("/foundation.css")));
  } finally {
    await browser.close();
  }
}
