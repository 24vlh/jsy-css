import assert from "node:assert/strict";
import { phone } from "../browser.mjs";
import { each } from "../still.mjs";

export default async function (page, origin) {
  await page.goto(`${origin}/small-text.html`);
  const clipped = page.locator("#sample .jsy-clip--lines");
  const lines = await clipped.evaluate((el) => {
    const height = Number.parseFloat(getComputedStyle(el).lineHeight);
    const shown = el.clientHeight;
    // Safari doesn't count the lines that it leaves out, so the text says itself how high it is without the limit.
    el.style.setProperty("-webkit-line-clamp", "none");
    const cut = el.clientHeight > shown;
    el.style.removeProperty("-webkit-line-clamp");
    return { shown: Math.round(shown / height), cut };
  });
  assert.deepEqual(lines, { shown: 2, cut: true });
  // A count keeps its shape beside large and small text.
  for (const count of await each(page.locator("#sample .jsy-count"))) {
    const { width, height } = await count.boundingBox();
    assert.ok(width >= height - 0.5 && height >= 23.5);
  }

  // A key on a button has the colour of its words. A touch screen has no keys, so it shows none.
  const key = page.locator(".jsy-button--primary > .jsy-key");
  const [ink, words] = await key.evaluate((el) =>
    [el, el.parentElement].map((part) => getComputedStyle(part).color),
  );
  assert.equal(ink, words);
  assert.ok(await key.isVisible());
  const context = await page
    .context()
    .browser()
    .newContext({
      ...phone,
      viewport: { width: 390, height: 844 },
    });
  const touched = await context.newPage();
  await touched.goto(`${origin}/small-text.html`);
  assert.ok(await touched.locator(".jsy-button--primary").isVisible());
  assert.ok(await touched.locator(".jsy-button--primary > .jsy-key").isHidden());
  await context.close();

  // Every line of a point begins under its first word, beside the check mark or its own icon.
  const points = page.locator("ul.jsy-points > li");
  const marks = await points.evaluateAll((all) =>
    all.map((el) => getComputedStyle(el, "::before").content),
  );
  assert.deepEqual(marks, ['""', '""', "none"]);
  for (const direction of ["ltr", "rtl"]) {
    const starts = await points.first().evaluate((el, dir) => {
      el.parentElement.dir = dir;
      el.parentElement.style.inlineSize = "16rem";
      const range = document.createRange();
      range.selectNodeContents(el);
      const box = el.getBoundingClientRect();
      return [...range.getClientRects()].map((part) =>
        Math.round(dir === "rtl" ? box.right - part.right : part.left - box.left),
      );
    }, direction);
    assert.ok(starts.length > 1, "The point has several lines");
    assert.equal(new Set(starts).size, 1, `Lines begin at ${starts} (${direction})`);
    assert.ok(starts[0] >= 24);
  }
}
