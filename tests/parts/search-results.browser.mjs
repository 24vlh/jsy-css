import assert from "node:assert/strict";
import { each, fits, focused } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/example-search-results.html`);
  const sample = page.locator("#sample");
  const rows = sample.locator(".jsy-results > li:visible");
  const title = sample.locator("#results-title");
  const input = sample.locator("#results-query");
  assert.equal(await rows.count(), 8);
  assert.equal(await title.textContent(), "8 results for “tide”");
  assert.equal(await rows.first().locator("mark").first().textContent(), "tide");
  if (!scripts) {
    await input.fill("storm");
    await sample.getByRole("button", { name: "Search" }).click();
    await page.waitForURL(/\?q=storm&kind=&order=$/);
    return;
  }
  const kind = (name) => sample.getByRole("radio", { name });
  // The number stands apart from the word.
  const gap = await sample
    .locator(".jsy-segmented small")
    .first()
    .evaluate((number) => {
      const word = document.createRange();
      word.selectNode(number.previousSibling);
      return number.getBoundingClientRect().left - word.getBoundingClientRect().right;
    });
  assert.ok(gap >= 6, `Only ${gap}px between the word and its number`);
  await kind("Films").check();
  assert.equal(await rows.count(), 2);
  assert.match(page.url(), /kind=film/);
  await kind("All").check();
  await sample.locator('[name="order"]').selectOption("new");
  assert.equal(await rows.first().locator("time").getAttribute("datetime"), "2026-05-16");
  assert.equal(await rows.last().locator("time").getAttribute("datetime"), "2025-11-20");
  await sample.locator('[name="order"]').selectOption("");
  await input.fill("pier");
  await input.press("Enter");
  assert.equal(await title.textContent(), "3 results for “pier”");
  assert.equal(await rows.first().locator("a").textContent(), "Outer pier");
  await focused(input);
  // An empty kind names the way out.
  await sample.locator('[value="film"]').check();
  assert.equal(await rows.count(), 0);
  await sample.getByRole("button", { name: "Show all 3 results" }).click();
  assert.equal(await rows.count(), 3);
  await focused(title);
  // The address holds the search. Back returns to the one before.
  await page.reload();
  assert.equal(await title.textContent(), "3 results for “pier”");
  await input.fill("storm");
  await input.press("Enter");
  await page.goBack();
  assert.equal(await input.inputValue(), "pier");
  assert.equal(await rows.count(), 3);
  await input.fill("<b>");
  await input.press("Enter");
  assert.equal(await title.textContent(), "0 results for “<b>”");
  assert.ok(await sample.locator("[data-none]").isVisible());
  for (const scale of [100, 200]) {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(`${origin}/example-search-results.html?scale=${scale}`);
    await fits(page);
    for (const row of await each(rows))
      assert.ok(await row.evaluate((element) => element.scrollWidth <= element.clientWidth + 1));
  }
}
