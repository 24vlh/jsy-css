import assert from "node:assert/strict";
import { fits, focused } from "../still.mjs";

export default async function (page, origin) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${origin}/actions.html`);
  const row = page.locator(".jsy-actions--fold");
  const more = row.getByRole("button", { name: "More" });
  const log = row.getByRole("button", { name: "Save the log" });
  const card = page.locator(".jsy-card", { has: row });
  const width = (size) => card.evaluate((el, value) => (el.style.inlineSize = value), `${size}px`);
  await width(320);
  assert.ok(await more.isVisible());
  await log.waitFor({ state: "hidden" });
  assert.equal(await row.locator("> .jsy-button:visible").count(), 3);
  // Keyboard: open, reach the first action, leave with Escape and return to the button.
  await more.focus();
  await page.keyboard.press("Enter");
  assert.ok(await log.isVisible());
  await page.keyboard.press("Tab");
  assert.equal(
    await page.evaluate(() => document.activeElement.textContent.trim()),
    "Copy the address",
  );
  await page.keyboard.press("Escape");
  await log.waitFor({ state: "hidden" });
  await focused(more);
  // Pointer: a press beside the menu closes it.
  await more.click();
  assert.ok(await log.isVisible());
  await page.mouse.click(4, 400);
  await log.waitFor({ state: "hidden" });
  // With enough room the same buttons stand in the row.
  await card.evaluate((el) => {
    el.style.inlineSize = "1000px";
    el.querySelector(".jsy-card__title").hidden = true;
  });
  assert.ok(await log.isVisible());
  await more.waitFor({ state: "hidden" });
  const tops = await row
    .locator(".jsy-button:visible")
    .evaluateAll((all) => all.map((el) => Math.round(el.getBoundingClientRect().top)));
  assert.equal(new Set(tops).size, 1, "One row");
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(`${origin}/actions.html?scale=200`);
  await fits(page);
}
