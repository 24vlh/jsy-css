import assert from "node:assert/strict";
import { rewritten } from "../rewritten.mjs";

export const alone = true;

export default async function (page, origin, scripts) {
  if (!scripts) return;
  const groups = page.locator("[data-tiles]").first();
  const pictures = groups.locator(".jsy-tile");
  // Five hundred pictures: the script starts with them in the page, and the browser draws a few.
  await rewritten(page, `${origin}/media-library.html`, (html) =>
    html.replace(
      /(id="group-1"[\s\S]*?<ul class="jsy-tiles">)([\s\S]*?)(<\/ul>\s*<\/section>)/,
      (_all, start, tiles, end) => start + tiles.repeat(70) + end,
    ),
  );
  assert.ok((await pictures.count()) >= 490);
  await pictures.first().scrollIntoViewIfNeeded();
  const seen = await groups.evaluate((root) => {
    const images = [...root.querySelectorAll(".jsy-tile img")];
    return images.filter((el) => el.checkVisibility({ contentVisibilityAuto: true })).length;
  });
  assert.ok(seen > 0 && seen < 150, `${seen} tiles are drawn`);
  const spent = await groups.evaluate(async (root) => {
    const frame = () => new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
    const boxes = root.querySelectorAll(".jsy-tile input");
    const times = [];
    for (const [i, range] of [
      [0, false],
      [3, false],
      [480, true],
    ]) {
      await frame();
      const begun = performance.now();
      boxes[i].dispatchEvent(new MouseEvent("click", { bubbles: true, shiftKey: range }));
      root.getBoundingClientRect();
      await frame();
      times.push(performance.now() - begun);
    }
    return times;
  });
  assert.equal(await groups.locator("[data-count]").textContent(), "479 pictures selected");
  assert.ok(Math.max(spent[0], spent[1]) < 100, `One choice took ${spent.map(Math.round)} ms`);
}
