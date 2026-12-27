import assert from "node:assert/strict";
import { fits, focused } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/inbox.html`);
  const root = page.locator("#sample");
  const bell = root.locator("[data-bell]");
  const panel = root.locator("#inbox-panel");
  const list = root.locator("#inbox-page");
  const count = bell.locator(".jsy-count");
  await panel.waitFor({ state: "hidden" });
  assert.ok(await list.isVisible());
  // The bell opens the panel in every case.
  await bell.focus();
  await page.keyboard.press("Enter");
  assert.ok(await panel.isVisible());
  if (!scripts) {
    await root.locator("[data-read-all]").first().waitFor({ state: "hidden" });
    await root.locator("[data-filter]").waitFor({ state: "hidden" });
    assert.ok(await list.locator("a").first().getAttribute("href"));
    return;
  }
  await page.keyboard.press("Tab");
  // Firefox stops at a part that scrolls first, so that the arrow keys can move it.
  if (await panel.evaluate((el) => el === document.activeElement)) {
    assert.ok(await panel.evaluate((el) => el.scrollHeight > el.clientHeight));
    await page.keyboard.press("Tab");
  }
  await focused(panel.getByRole("button", { name: "Mark all as read" }));
  await page.keyboard.press("Escape");
  await panel.waitFor({ state: "hidden" });
  await focused(bell);

  // Reading an entry changes both places and the number.
  assert.equal(await count.textContent(), "3");
  await bell.click();
  await panel.getByRole("link", { name: /Tomas Lind replied/ }).click();
  assert.equal(await count.textContent(), "2");
  assert.equal(await list.locator("[data-jsy-unread]").count(), 2);
  assert.equal(await bell.getAttribute("aria-label"), "Notifications, 2 unread");
  await panel.getByRole("link", { name: "Show all" }).click();
  await panel.waitFor({ state: "hidden" });

  // The filter hides whole days. Everything read shows one calm message.
  await list.getByRole("radio", { name: "Unread" }).check({ force: true });
  assert.equal(await list.locator(".jsy-inbox__entry:visible").count(), 2);
  assert.equal(await list.locator(".jsy-inbox__day:visible").count(), 1);
  await list.getByRole("button", { name: "Mark all as read" }).click();
  assert.ok(await list.getByText("You have read everything").isVisible());
  await count.waitFor({ state: "hidden" });
  assert.equal(await bell.getAttribute("aria-label"), "Notifications, none unread");
  await list.getByRole("button", { name: "Undo" }).click();
  assert.equal(await count.textContent(), "2");

  await root.getByRole("button", { name: "Let a new one arrive" }).click();
  assert.equal(await count.textContent(), "3");
  assert.match(await root.locator("output").textContent(), /Outer pier/);
  assert.ok(await list.getByRole("link", { name: /Outer pier/ }).isVisible());

  for (const query of ["", "?scale=200"]) {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(`${origin}/example-inbox.html${query}`);
    await bell.click();
    const box = await panel.boundingBox();
    assert.ok(box.x >= 0 && box.x + box.width <= 360, `The panel fits a phone ${query}`);
    await fits(page);
    await page.keyboard.press("Escape");
    // Below the words, a quiet action begins where they begin.
    const left = (part) =>
      part.evaluate((el) => {
        const words = document.createRange();
        words.selectNodeContents(el);
        return words.getBoundingClientRect().left;
      });
    const entry = list.locator('[data-entry="letter"]');
    const [action, detail] = [
      await left(entry.locator(".jsy-inbox__action")),
      await left(entry.locator(".jsy-inbox__detail")),
    ];
    assert.ok(Math.abs(action - detail) <= 1, `${query}: ${action} and ${detail}`);
  }
}
