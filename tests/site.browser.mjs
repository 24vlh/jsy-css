import assert from "node:assert/strict";
import { drawn, fonts, still } from "./still.mjs";

export async function verifySite(page, origin, scripts) {
  const wide = { width: 1280, height: 800 };
  const narrow = { width: 360, height: 740 };
  const header = page.locator(".jsy-masthead");
  const button = header.locator(".jsy-masthead__toggle");
  const menu = header.locator(".jsy-masthead__menu");
  const nav = header.locator(".jsy-masthead__links");
  const guides = nav.locator("details").first();
  const panel = guides.locator(".jsy-masthead__panel");
  const footer = page.locator(".jsy-footer");
  const location = async (id, hash = "") => {
    await page.waitForURL((url) => url.pathname === `/${id}.html` && url.hash === hash);
    assert.equal(await header.locator('[aria-current="page"]').count(), 1);
    assert.equal(await footer.locator('[aria-current="page"]').count(), 1);
    for (const region of [header, footer]) {
      const current = new URL(
        await region.locator('[aria-current="page"]').getAttribute("href"),
        page.url(),
      );
      assert.equal(current.pathname, `/${id}.html`);
    }
    if (hash) await page.locator(`${hash}:target:focus`).waitFor();
  };
  await page.setViewportSize(wide);
  await page.goto(`${origin}/site.html?theme=blue`);
  await fonts(page);
  await location("site");
  assert.equal(await button.isVisible(), false);
  const position = (await header.boundingBox()).y;
  await page.keyboard.press("Tab");
  await page.locator("a.jsy-skip:focus").waitFor();
  await drawn(page);
  assert.equal((await header.boundingBox()).y, position);
  await page.keyboard.press("Enter");
  await page.locator("main:focus").waitFor();
  await page.keyboard.press("Tab");
  await page.locator(".coast-opening a:focus").waitFor();

  await guides.locator("summary").press("Enter");
  await panel.waitFor();
  assert.equal(await panel.locator("li a").count(), 6);
  if (scripts) {
    await page.keyboard.press("Tab");
    await panel.locator("a:focus").waitFor();
    await page.keyboard.press("Escape");
    await guides.locator("summary:focus").waitFor();
    assert.equal(await panel.isVisible(), false);
    await guides.locator("summary").click();
    await page.locator(".jsy-footer__intro p").click();
    assert.equal(await panel.isVisible(), false);
    await page.evaluate(() => scrollTo(0, 0));
    await guides.locator("summary").click();
  }
  await still(panel);
  await panel.locator('a[href*="#average"]').click();
  await location("technical", "#average");
  if (scripts) assert.equal(new URL(page.url()).search, "?theme=blue");
  await page.locator(".jsy-breadcrumbs a").click();
  await location("site");
  await page.locator(".coast-charts figure").nth(1).locator("a").click();
  await location("gallery", "#plot-3");
  assert.match(await page.locator(":target").textContent(), /South quay/);
  await footer.getByRole("link", { name: /Back to top/ }).click();
  assert.equal(await page.evaluate(() => scrollY), 0);
  await page.keyboard.press("Tab");
  await page.locator("a.jsy-skip:focus").waitFor();

  if (scripts) {
    // The width changes while a section link has the focus. It moves to a control that is there.
    await nav.locator(":scope > a").first().focus();
    await page.setViewportSize(narrow);
    await header.locator(".jsy-masthead__toggle:focus").waitFor();
    await page.setViewportSize(wide);
  }
  await page.setViewportSize(narrow);
  await page.goto(`${origin}/gallery.html`);
  assert.equal(await nav.isVisible(), false);
  // The menu is a native popover, so it opens with and without scripts.
  await button.press("Enter");
  await menu.locator(".jsy-masthead__head button:focus").waitFor();
  await page.keyboard.press("Escape");
  await menu.waitFor({ state: "hidden" });
  await header.locator("button:focus").waitFor();
  await button.click();
  await still(menu);
  await guides.locator("summary").click();
  await still(panel);
  await panel.locator('a[href*="technical.html#average"]').click();
  await location("technical", "#average");
  assert.equal(await nav.isVisible(), false);
  await page.goto(`${origin}/gallery.html`);
  await footer.getByRole("link", { name: "Video lessons" }).click();
  await location("gallery", "#lessons");
  const bar = await page.locator(".masthead").boundingBox();
  const lessons = await page.locator("#lessons").boundingBox();
  assert.ok(lessons.y >= bar.y + bar.height && lessons.y < bar.y + bar.height + 32);
  await footer.getByRole("link", { name: "How to read a tide chart" }).click();
  await location("article");
  await header.locator(".jsy-identity").click();
  await location("site");
  await footer.getByRole("link", { name: "JSY CSS guide" }).click();
  await page.waitForURL("**/index.html");
  await page.setViewportSize(wide);
}
