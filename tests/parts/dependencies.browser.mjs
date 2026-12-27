import assert from "node:assert/strict";
import { each } from "../still.mjs";

// Somebody who cannot go on finds out which part holds the work up, without leaving the list.
export default async function (page, origin) {
  await page.goto(`${origin}/dependencies.html`);
  const root = page.locator("#sample");
  const waiting = root.locator("li li").filter({ has: page.locator(".jsy-status--warning") });
  assert.equal(await waiting.count(), 1, "One part holds the report up");
  const reason = waiting.locator("details");
  assert.ok(await reason.locator("p").isVisible(), "Its reason is there without a click");
  assert.match(await waiting.innerText(), /East channel[\s\S]*Stale[\s\S]*15 minutes/);
  await reason.locator("summary").press("Enter");
  assert.ok(!(await reason.locator("p").isVisible()), "The reason closes with the keyboard");
  await reason.locator("summary").press("Enter");
  assert.ok(await reason.locator("p").isVisible());

  for (const [width, scale] of [
    [1280, 100],
    [320, 100],
    [390, 200],
  ]) {
    await page.setViewportSize({ width, height: 800 });
    await root.evaluate((el, size) => {
      el.dataset.jsyScale = size;
    }, scale);
    for (const list of await each(root.locator(".jsy-dependencies__children"))) {
      // The line leads from a part to what it needs. It goes past every entry and ends at the last one.
      const lines = await list.evaluate((el) =>
        [...el.children].map((item) => {
          const box = item.getBoundingClientRect();
          const words = document.createRange();
          words.selectNodeContents(item);
          const after = getComputedStyle(item, "::after");
          return {
            deeper: box.left >= el.parentElement.getBoundingClientRect().left,
            clear: words.getBoundingClientRect().left - box.left >= 12,
            goesOn: after.content !== "none" && Number.parseFloat(after.blockSize) > 0,
            fits: words.getBoundingClientRect().right <= innerWidth,
          };
        }),
      );
      assert.ok(lines.length >= 2);
      assert.deepEqual(
        lines,
        lines.map((_, i) => ({
          deeper: true,
          clear: true,
          goesOn: i < lines.length - 1,
          fits: true,
        })),
        `${width} pixels, ${scale} %`,
      );
    }
  }
}
