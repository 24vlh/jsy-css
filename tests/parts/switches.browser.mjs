import assert from "node:assert/strict";
import { fits, focused, held, until } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/switches.html`);
  const names = page.getByRole("switch", { name: "Show station names" });
  const thumb = () => names.evaluate((el) => getComputedStyle(el, "::before").translate);
  assert.ok(await names.isChecked());
  // The words stand beside their switch, however wide the label is.
  const gap = await names.evaluate((el) => {
    const words = document.createRange();
    words.selectNodeContents(el.nextSibling);
    return words.getBoundingClientRect().left - el.getBoundingClientRect().right;
  });
  assert.ok(gap > 4 && gap < 16, `${gap} pixels between the switch and its words`);
  assert.equal(await thumb(), "18px");
  await page.evaluate(() => (document.documentElement.dir = "rtl"));
  await until(thumb, "-18px", "The thumb goes the other way in a right-to-left page");
  await page.evaluate(() => (document.documentElement.dir = "ltr"));
  // The control stays beside the first line of a long label.
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(`${origin}/switches.html?scale=200`);
  await fits(page);
  await page.setViewportSize({ width: 1280, height: 900 });

  const guest = page.getByRole("switch", { name: "Guest network" });
  const status = page.locator("[data-slow-group] output");
  if (!scripts) {
    await guest.check();
    assert.ok(await guest.isChecked());
    return;
  }
  await held(page, async () => {
    await guest.press("Space");
    assert.equal(await guest.getAttribute("aria-busy"), "true");
    assert.match(await status.textContent(), /changing/);
    await focused(guest);
  });
  await status.filter({ hasText: "Guest network is on" }).waitFor();
  assert.equal(await guest.getAttribute("aria-busy"), null);
}
