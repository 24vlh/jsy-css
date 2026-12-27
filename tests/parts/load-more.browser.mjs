import assert from "node:assert/strict";
import { fits, focused, held } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/example-load-more.html`);
  const sample = page.locator("#sample");
  const days = sample.locator("[data-days] > section");
  const count = sample.locator("[data-count]");
  const more = sample.locator("[data-more]");
  const answer = sample.locator("[data-answer]");
  const footer = sample.locator("footer a");
  assert.equal(await days.count(), 2);
  if (!scripts) {
    const link = sample.getByRole("link", { name: "Show two earlier days" });
    assert.equal(await link.getAttribute("href"), "?days=4");
    await more.waitFor({ state: "hidden" });
    return;
  }
  await held(page, async () => {
    await more.press("Enter");
    assert.equal(await more.getAttribute("aria-busy"), "true");
    await focused(more);
  });
  await days.nth(3).waitFor();
  // Reading goes on at the first new day.
  await focused(days.nth(2).locator("h4"));
  assert.equal(await count.textContent(), "4 of 6 days");
  assert.match(await sample.locator(".jsy-more output").textContent(), /2 earlier days added/);
  assert.match(page.url(), /days=4/);
  await page.reload();
  assert.equal(await days.count(), 4);
  await answer.selectOption("fail");
  await more.click();
  await sample.locator("[data-failure]").waitFor();
  assert.equal(await days.count(), 4);
  assert.equal(await more.textContent(), "Try again");
  await more.click();
  await days.nth(5).waitFor();
  await more.waitFor({ state: "hidden" });

  // By itself the list grows only near the end and leaves the focus where it is.
  await page.setViewportSize({ width: 800, height: 500 });
  await page.goto(`${origin}/example-load-more.html`);
  const automatic = sample.locator("[data-automatic]");
  await automatic.focus();
  await page.keyboard.press("Space");
  await days.nth(3).waitFor();
  await focused(automatic);
  await footer.focus();
  assert.ok(await footer.isVisible());

  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(`${origin}/example-load-more.html?scale=200`);
  await fits(page);
}
