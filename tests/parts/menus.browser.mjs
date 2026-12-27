import assert from "node:assert/strict";
import { focused } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/menus.html`);
  const box = page.locator("[data-menu]");
  const trigger = box.locator("[popovertarget]");
  const status = box.locator("output");
  assert.equal(await trigger.isVisible(), scripts);
  assert.match(await status.textContent(), /Grid lines/);
  if (!scripts) return;
  const popup = page.locator("#view-options");
  const grid = popup.locator('[role="menuitemcheckbox"]', { hasText: "Grid lines" });
  const names = popup.locator('[role="menuitemcheckbox"]', { hasText: "Station names" });
  const newest = popup.locator('[role="menuitemradio"]', { hasText: "Newest first" });
  const highest = popup.locator('[role="menuitemradio"]', { hasText: "Highest first" });

  // Headings and lines are no entries: four steps down lead back to the first.
  await trigger.press("ArrowDown");
  for (const item of [grid, names, newest, highest, grid]) {
    await focused(item);
    await page.keyboard.press("ArrowDown");
  }
  // A screen reader hears the name without the keys that stand beside it.
  assert.equal(
    await popup.getByRole("menuitemcheckbox", { name: "Grid lines", exact: true }).count(),
    1,
  );
  // Space changes a tick and leaves the menu open. Enter changes it and closes.
  await focused(names);
  await page.keyboard.press("Space");
  assert.equal(await names.getAttribute("aria-checked"), "true");
  assert.ok(await popup.isVisible());
  await page.keyboard.press("h");
  await focused(highest);
  await page.keyboard.press("Enter");
  await popup.waitFor({ state: "hidden" });
  await focused(trigger);
  assert.equal(await newest.getAttribute("aria-checked"), "false");
  assert.equal(await status.textContent(), "Shown: Grid lines, Station names, Highest first");
  // The shortcut works while the menu is closed.
  await page.keyboard.press("Alt+g");
  assert.equal(await grid.getAttribute("aria-checked"), "false");
  // A tick never moves the words.
  await trigger.click();
  const start = (item) =>
    item.evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el.firstChild);
      return Math.round(range.getBoundingClientRect().left);
    });
  assert.equal(await start(grid), await start(names));
  await page.keyboard.press("Escape");
  await popup.waitFor({ state: "hidden" });

  // A line between commands does not stop the arrow keys.
  const more = page.locator("#sample [popovertarget]");
  await more.press("ArrowDown");
  await page.locator("#selection-menu [role=menuitem]:focus").waitFor();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await focused(page.getByRole("menuitem", { name: "Clear selection" }));

  // The menu stays at its button on a narrow phone with large text.
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(`${origin}/menus.html?scale=200`);
  await trigger.click();
  await popup.locator(":focus").waitFor();
  const place = await popup.boundingBox();
  const button = await trigger.boundingBox();
  assert.ok(place.x >= 0 && place.x + place.width <= 360);
  const gap = Math.max(place.y - button.y - button.height, button.y - place.y - place.height);
  assert.ok(gap >= 0 && gap <= 24, `The menu is ${gap}px away from its button`);
}
