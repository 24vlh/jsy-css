import assert from "node:assert/strict";
import { focused, fonts } from "../still.mjs";

// Four pages of one small application, and the series that it publishes.
export default async function (page, origin, scripts) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${origin}/example-publishing.html`);
  await fonts(page);
  const current = page.locator('.jsy-navigation [aria-current="page"]');
  assert.equal(await current.textContent(), "Plan");
  // The two lists share their columns, although their buttons say more and less.
  for (const part of ["title", "detail", "state"]) {
    const lefts = await page
      .locator(`.jsy-record__${part}`)
      .evaluateAll((all) => all.map((el) => Math.round(el.getBoundingClientRect().left)));
    assert.equal(lefts.length, 4);
    assert.equal(new Set(lefts).size, 1, `${part}: ${lefts}`);
  }
  // On a phone the first thing that waits is in view, with its button.
  await page.setViewportSize({ width: 390, height: 844 });
  const answer = await page.getByRole("link", { name: "Write it" }).boundingBox();
  const menu = await page.locator(".jsy-shell__sidebar").boundingBox();
  assert.ok(answer.y + answer.height < menu.y, `Above the menu: ${answer.y} and ${menu.y}`);
  assert.ok(menu.y + menu.height >= 843, "The menu stands at the lower edge");

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByRole("link", { name: "New article" }).click();
  await page.waitForURL(/example-writing\.html$/);
  const [text, about] = await Promise.all(
    [".jsy-editor", ".jsy-shell__aside"].map((part) => page.locator(part).boundingBox()),
  );
  assert.ok(text.width > about.width && about.x >= text.x + text.width, "The text has more room");
  const summary = page.getByLabel("Summary");
  await page.getByRole("button", { name: "Send to Ines" }).click();
  await focused(summary);
  await summary.fill("Read the time between two high waters.");
  await page.getByRole("button", { name: "Send to Ines" }).click();
  await page.waitForURL(/example-publishing\.html\?summary=/);

  await page.goto(`${origin}/example-series.html`);
  const follow = page.locator("[data-follow]");
  assert.equal(await follow.isVisible(), scripts);
  assert.equal(await page.locator(".jsy-article-list").first().locator("h3 a").count(), 3);
  if (!scripts) return;
  await follow.click();
  assert.equal(await follow.getAttribute("aria-pressed"), "true");
  assert.equal((await follow.innerText()).trim(), "You hear about new parts");
}
