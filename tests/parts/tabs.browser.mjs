import assert from "node:assert/strict";
import { rewritten } from "../rewritten.mjs";
import { drawn, fits, focused } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(`${origin}/tabs.html`);
  const list = page.getByRole("tablist", { name: "Stations" });
  if (!scripts) {
    assert.ok(await page.getByRole("heading", { name: "East channel" }).isVisible());
    return;
  }
  // All tabs stay in one row. The page does not get wider, the row scrolls.
  const tops = await list
    .getByRole("tab")
    .evaluateAll((tabs) => new Set(tabs.map((el) => el.offsetTop)).size);
  assert.equal(tops, 1);
  assert.ok(await list.evaluate((el) => el.scrollWidth > el.clientWidth));
  await fits(page);
  await list.getByRole("tab", { name: "North basin" }).focus();
  await page.keyboard.press("End");
  const last = list.getByRole("tab", { name: "East channel" });
  await focused(last);
  assert.ok(await page.getByRole("tabpanel", { name: "East channel" }).isVisible());
  await drawn(page);
  const inside = await last.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const frame = el.parentElement.getBoundingClientRect();
    return box.left >= frame.left - 1 && box.right <= frame.right + 1;
  });
  assert.ok(inside, "The selected tab is in full view");
  // Below each other the chosen tab looks like the page of a menu, with its fill and without a line.
  await page.goto(`${origin}/example-tabs.html`);
  const [fill, line, chosen] = await page.evaluate(() => {
    const tab = document.querySelector('[aria-orientation="vertical"] > [aria-selected="true"]');
    const sample = document.createElement("i");
    sample.style.background = "var(--jsy-color-chosen)";
    document.querySelector("#sample").append(sample);
    const colour = (el) => getComputedStyle(el).backgroundColor;
    return [colour(tab), getComputedStyle(tab, "::after").content, colour(sample)];
  });
  assert.equal(fill, chosen);
  assert.equal(line, "none");
  // Without a chosen tab, or with one that nobody can open, the first one that works is open.
  for (const [words, change] of [
    ["none is chosen", (html) => html.replace(' aria-selected="true"', ' aria-selected="false"')],
    [
      "the chosen one is disabled",
      (html) => html.replace(' aria-selected="true"', ' aria-selected="true" disabled'),
    ],
  ]) {
    await rewritten(page, `${origin}/example-tabs.html`, change);
    const chosen = page
      .locator("#sample .jsy-tabs__list")
      .first()
      .locator('[aria-selected="true"]');
    assert.equal(await chosen.count(), 1, words);
    assert.equal(await chosen.isDisabled(), false, words);
    const panel = await chosen.getAttribute("aria-controls");
    assert.ok(await page.locator(`#${panel}`).isVisible(), `${words}: a section is open`);
  }
}
