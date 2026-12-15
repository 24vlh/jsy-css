import assert from "node:assert/strict";

export async function verifySite(page, origin, scripts) {
  const wide = { width: 1280, height: 800 };
  const narrow = { width: 360, height: 740 };
  const header = page.locator(".jsy-masthead");
  const button = header.locator(".jsy-masthead__toggle");
  const nav = header.locator(".jsy-masthead__links");
  const first = nav.locator(":scope > a").first();
  const explore = nav.locator("summary");
  const panel = nav.locator(".jsy-masthead__panel");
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
  const showLinks = async () => {
    if (scripts) await button.press("Enter");
    await nav.waitFor();
  };

  await page.setViewportSize(wide);
  await page.goto(`${origin}/site.html?theme=blue`);
  await page.evaluate(() => document.fonts.ready);
  await location("site");
  assert.equal(await button.isVisible(), false);
  const position = (await header.boundingBox()).y;
  await page.keyboard.press("Tab");
  await page.locator("a.jsy-skip:focus").waitFor();
  assert.equal((await header.boundingBox()).y, position);
  await page.keyboard.press("Enter");
  await page.locator("main:focus").waitFor();
  await page.keyboard.press("Tab");
  await page.locator(".coast-opening a:focus").waitFor();

  await explore.press("Enter");
  await panel.waitFor();
  assert.equal(await panel.locator("a").count(), 6);
  if (scripts) {
    await page.keyboard.press("Tab");
    await panel.locator("a:focus").waitFor();
    await page.keyboard.press("Escape");
    await nav.locator("summary:focus").waitFor();
    assert.equal(await panel.isVisible(), false);
    await explore.click();
    await page.locator(".coast-charts h2").click();
    assert.equal(await panel.isVisible(), false);
    await explore.click();
  }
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
    await first.focus();
    await page.setViewportSize(narrow);
    await header.locator('[aria-expanded="true"]').waitFor();
    assert.ok(
      await first.evaluate((link) => link === document.activeElement),
      "Lost the focused site link",
    );
    await page.keyboard.press("Escape");
    await header.locator("button:focus").waitFor();
    await page.setViewportSize(wide);
    await nav.locator("a:focus").waitFor();
  }
  await page.setViewportSize(narrow);
  await page.goto(`${origin}/gallery.html`);
  assert.equal(await button.isVisible(), scripts);
  assert.equal(await nav.isVisible(), !scripts);
  await showLinks();
  await explore.press("Enter");
  await panel.waitFor();
  if (scripts) {
    await panel.locator("a").first().press("Escape");
    assert.equal(await panel.isVisible(), false);
    assert.equal(await nav.isVisible(), true);
    await page.keyboard.press("Escape");
    assert.equal(await nav.isVisible(), false);
    await header.locator("button:focus").waitFor();
    await showLinks();
    await explore.click();
  }
  await panel.locator('a[href*="#lessons"]').click();
  await location("gallery", "#lessons");
  const bar = await page.locator(".masthead").boundingBox();
  const lessons = await page.locator("#lessons").boundingBox();
  assert.ok(lessons.y >= bar.y + bar.height && lessons.y < bar.y + bar.height + 10);
  assert.equal(await nav.isVisible(), !scripts);
  await footer.getByRole("link", { name: "How to read a tide chart" }).click();
  await location("article");
  await header.locator(".jsy-identity").click();
  await location("site");
  await footer.getByRole("link", { name: "JSY CSS guide" }).click();
  await page.waitForURL("**/index.html");
  await page.setViewportSize(wide);
}
