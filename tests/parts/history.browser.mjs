import assert from "node:assert/strict";
import { each, fits, until } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${origin}/history.html`);
  const log = page.locator(".jsy-log", { has: page.locator(".jsy-log__entry--negative") });
  // A full date and time stands in one line and never runs into the next column.
  for (const time of await each(log.locator("time")))
    assert.ok(await time.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
  const signs = await page
    .locator(".jsy-timeline > [class*=jsy-timeline__event--]")
    .evaluateAll((all) => all.map((el) => getComputedStyle(el, "::before").maskImage));
  assert.equal(new Set(signs).size, 3, "Three different signs");
  for (const query of ["", "?scale=200"]) {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(`${origin}/history.html${query}`);
    await fits(page, query);
  }
  if (!scripts) return;
  // Ten thousand lines: the last one stays in view and paper gets them all.
  await log.evaluate((el) => {
    const line = el.lastElementChild;
    el.append(...Array.from({ length: 10000 }, () => line.cloneNode(true)));
    el.scrollTop = el.scrollHeight;
  });
  await until(
    () => log.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop),
    (left) => left < 4,
    "The last line is in view",
  );
  await page.emulateMedia({ media: "print" });
  assert.ok(
    await log.evaluate((el) => el.scrollHeight <= el.clientHeight + 1 && el.clientHeight > 100_000),
    "Paper shows every line",
  );
  await page.emulateMedia({ media: "screen" });
}
