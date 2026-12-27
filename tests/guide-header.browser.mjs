import assert from "node:assert/strict";
import { fonts, until } from "./still.mjs";

export async function verifyGuideHeader(page, origin) {
  const size = page.viewportSize();
  const bar = page.getByRole("navigation", { name: "JSY CSS guide" });
  const display = bar.locator(".guide-display");
  const controls = bar.locator("#options");
  const targetVisible = async () => {
    await fonts(page);
    const header = await bar.boundingBox();
    const target = await page.locator(":target").boundingBox();
    assert.equal(header.y, 0);
    assert.ok(target.y >= header.height && target.y < page.viewportSize().height);
  };
  await page.goto(`${origin}/article.html?theme=blue&density=compact#intervals`);
  await targetVisible();
  const scroll = await page.evaluate(() => scrollY);
  assert.ok(scroll > 0);
  // A real pointer click on the sticky control should leave the passage in place.
  const dark = await bar.getByRole("radio", { name: "Dark" }).boundingBox();
  await page.mouse.click(dark.x + dark.width / 2, dark.y + dark.height / 2);
  await until(() => page.evaluate(() => document.body.dataset.jsyAppearance === "dark"));
  assert.equal(await page.evaluate(() => scrollY), scroll);
  await page.getByRole("link", { name: "missing reading" }).click();
  await page.waitForURL("**/technical.html*#inspect");
  await targetVisible();
  const query = "?appearance=dark&theme=blue&density=compact&scale=100";
  assert.equal(new URL(page.url()).search, query);
  await bar.locator(".guide-find").click();
  const search = page.locator("#guide-search");
  assert.ok(await search.evaluate((el) => el.matches(":modal")));
  assert.equal(await search.locator("[aria-current]").count(), 1);
  await search.getByRole("searchbox").fill(".jsy-answer-card");
  await search.getByRole("link", { name: "Answer cards" }).click();
  await page.waitForURL("**/answer-cards.html*");
  assert.equal(new URL(page.url()).search, query);

  await page.setViewportSize({ width: 320, height: 320 });
  await page.goto(`${origin}/panel.html${query}`);
  assert.ok(await controls.isHidden());
  assert.equal(await display.locator("span").textContent(), "dark · blue · compact · 100%");
  await display.press("Enter");
  await page.keyboard.press("Tab");
  // Firefox stops at a part that scrolls first, so that the arrow keys can move it.
  if (await controls.evaluate((el) => el === document.activeElement)) {
    assert.ok(await controls.evaluate((el) => el.scrollHeight > el.clientHeight));
    await page.keyboard.press("Tab");
  }
  assert.ok(
    await controls.locator("[name=appearance]:checked").evaluate((el) => el.matches(":focus")),
  );
  await controls.locator("select").selectOption("200");
  assert.equal(await page.locator("#sample").getAttribute("data-jsy-scale"), "200");
  assert.ok(
    await controls.evaluate(
      (el) =>
        el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().bottom <= innerHeight + 1,
    ),
  );
  await page.keyboard.press("Escape");
  assert.ok(await controls.isHidden());
  assert.ok(await display.evaluate((el) => el.matches(":focus")));
  await bar.locator(".brand").click();
  await page.waitForURL("**/index.html*");
  assert.equal(new URL(page.url()).search, query.replace("100", "200"));
  assert.equal(await display.locator("span").textContent(), "dark · blue · compact · 200%");

  await page.goto(`${origin}/panel.html${query}`);
  await page.locator("#delayed").check();
  await bar.getByRole("button", { name: "Reset" }).click();
  await until(() => page.evaluate(() => document.body.dataset.jsyAppearance === "light"));
  assert.ok(await page.locator("#delayed").isChecked());
  assert.equal(await display.locator("span").textContent(), "light · rust · regular · 100%");
  await page.setViewportSize(size);
}
