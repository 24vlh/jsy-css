import assert from "node:assert/strict";
import { drawn, each, until } from "../still.mjs";

// Runs in the page. Names every element that has a width counted in letters and itself moves for ever.
function both() {
  const rules = [];
  const walk = (list) => {
    for (const rule of list) {
      if (rule.selectorText) rules.push(rule);
      if (rule.cssRules) walk(rule.cssRules);
    }
  };
  for (const sheet of document.styleSheets) walk(sheet.cssRules);
  const values = ({ style }) => [...style].map((key) => [key, style.getPropertyValue(key)]);
  const letters = /\dch\b/;
  const named = rules
    .flatMap(values)
    .filter(([key, value]) => key.startsWith("--") && letters.test(value))
    .map(([key]) => `var(${key}`);
  const counted = rules.filter((rule) =>
    values(rule).some(
      ([key, value]) =>
        !key.startsWith("--") &&
        (letters.test(value) || named.some((name) => value.includes(name))),
    ),
  );
  const moving = document
    .getAnimations()
    .map(({ effect }) => effect)
    .filter((effect) => effect.getComputedTiming().iterations === Number.POSITIVE_INFINITY);
  const wrong = moving
    .filter(({ pseudoElement, target }) => {
      return !pseudoElement && counted.some((rule) => target.matches(rule.selectorText));
    })
    .map(({ target }) => `${target.localName}.${[...target.classList].join(".")}`);
  return { moving: moving.length, counted: counted.length, wrong };
}

// Runs in the page. How wide the element has to be, counted with the letters that the page shows now.
function measured(el) {
  const measure = getComputedStyle(el).getPropertyValue("--jsy-content-measure").trim();
  if (!/^\d+ch$/.test(measure)) throw new Error(`The measure is ${measure}`);
  const zeros = document.createElement("span");
  zeros.textContent = "0".repeat(20);
  zeros.style.position = "absolute";
  el.after(zeros);
  const letter = zeros.getBoundingClientRect().width / 20;
  zeros.remove();
  return letter * Number.parseInt(measure, 10);
}

// The font arrives after the page was drawn, as over a slow connection. A width counted in letters then
// follows the new letters. Chromium often keeps the old width of an element that itself moves for ever.
// On a busy computer it does so in most visits but not in all, so the first question is about the cause and has
// one answer. The second looks at the width that a visitor gets.
export default async function (page, origin) {
  const { promise: seen, resolve: release } = Promise.withResolvers();
  await page.route("**/*.woff2", async (route) => {
    await seen;
    await route.fallback();
  });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(`${origin}/data-states.html`, { waitUntil: "commit" });
  const parts = page.locator(".jsy-skeleton--article");
  await parts.first().waitFor();
  await until(() => page.evaluate(() => performance.getEntriesByType("paint").length));
  const found = await until(
    () => page.evaluate(both),
    ({ moving, counted }) => moving > 0 && counted > 5,
    "Nothing moves, or no width is counted in letters",
  );
  const names = found.wrong.join(", ");
  assert.equal(names, "", `A width counted in letters on an element that moves for ever: ${names}`);

  // Until our font arrives the page uses one of the computer, and its letters can be exactly as wide as ours. Then
  // nothing would change. This one is ours again with letters that are a fifth narrower. Its address ends in a
  // question, so it is not held back.
  await page.evaluate((address) => {
    const style = document.createElement("style");
    style.textContent = `@font-face { font-family: "Stand-in"; size-adjust: 80%; src: url("${address}") }
      .jsy { --jsy-font-body: "JSY Plex", "Stand-in" }`;
    document.head.append(style);
    // A browser asks for a font further down the list only when it needs one.
    document.fonts.load('1rem "Stand-in"');
  }, `${origin}/assets/fonts/ibm-plex-sans-400-latin.woff2?stand-in`);
  await until(
    () => page.evaluate(() => document.fonts.check('1rem "Stand-in"')),
    true,
    "The stand-in never came",
  );
  const width = (el) => getComputedStyle(el).maxInlineSize;
  const fits = async (part) => {
    const wanted = await part.evaluate(measured);
    return Math.abs(Number.parseFloat(await part.evaluate(width)) - wanted) < 1;
  };
  await until(() => fits(parts.first()), true, "The page does not use the stand-in");
  const before = await parts.first().evaluate(width);
  release();
  await until(() => page.evaluate(() => document.fonts.status), "loaded", "The font never arrives");
  await drawn(page);
  for (const part of await each(parts)) {
    // Read it before anything is added to the page. An addition makes the browser compute it again.
    const has = await part.evaluate(width);
    assert.notEqual(has, before, `The width stayed ${has} after the font had arrived`);
    const wanted = await part.evaluate(measured);
    assert.ok(Math.abs(Number.parseFloat(has) - wanted) < 1, `${has} wide and not ${wanted}`);
  }
}
