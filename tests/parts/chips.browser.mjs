import assert from "node:assert/strict";
import { fits, focused } from "../still.mjs";

export default async function (page, origin, _scripts) {
  await page.goto(`${origin}/chips.html`);
  // Checkboxes and radios in chips need no script.
  const wind = page.getByRole("checkbox", { name: "Wind" });
  const chip = page.locator("label.jsy-chip").filter({ hasText: "Wind" });
  const width = async () => Math.round((await chip.boundingBox()).width);
  const before = await width();
  assert.ok(await wind.isChecked());
  await chip.click();
  assert.equal(await wind.isChecked(), false);
  assert.equal(await width(), before, "A choice moves nothing");
  // Somebody with a keyboard arrives with Tab. Only then the browser promises to show the place.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await focused(wind);
  await page.keyboard.press("Space");
  assert.ok(await wind.isChecked());
  assert.notEqual(await chip.evaluate((el) => getComputedStyle(el).outlineStyle), "none");
  assert.ok(await page.getByRole("checkbox", { name: "Films" }).isDisabled());
  await page.getByRole("radio", { name: "Today" }).focus();
  await page.keyboard.press("ArrowRight");
  await focused(page.getByRole("radio", { name: "This week" }));
  assert.equal(await page.locator('a.jsy-chip[aria-current="page"]').count(), 1);
  await page.locator("a.jsy-chip", { hasText: "Tides" }).click();
  await page.waitForURL("**/article.html*");

  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(`${origin}/chips.html?scale=200`);
  await fits(page);
  const heights = await page
    .locator("label.jsy-chip")
    .evaluateAll((chips) => chips.map((el) => el.getBoundingClientRect().height));
  assert.ok(Math.min(...heights) >= 24);
}
