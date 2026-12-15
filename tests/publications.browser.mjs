import assert from "node:assert/strict";

const bounds = (locator) =>
  locator.evaluate((el) => {
    const { left, top, right, bottom } = el.getBoundingClientRect();
    return { left, top, right, bottom };
  });

async function cover(page, panoramic) {
  const artwork = await bounds(page.locator(".jsy-cover__media"));
  const text = await bounds(page.locator(".jsy-cover__copy"));
  if (panoramic) {
    assert.ok(artwork.top <= text.top && text.right < artwork.right);
    assert.ok(text.left >= artwork.left && text.bottom <= artwork.bottom + 1);
  } else {
    assert.ok(artwork.bottom <= text.top);
  }
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    page.viewportSize().width,
  );
}

export async function verifyPublications(page, origin, scripts) {
  const wide = { width: 1280, height: 800 };
  await page.setViewportSize(wide);
  await page.goto(`${origin}/site.html?theme=teal`);
  const lead = page.locator(".jsy-story--lead");
  const support = page.locator(".jsy-featured__support");
  assert.ok((await bounds(lead)).right < (await bounds(support)).left);
  assert.equal(await support.locator(".jsy-story").count(), 2);
  assert.equal(await support.locator("img").count(), 0);
  const title = await lead.locator("h3").textContent();
  const date = await lead.locator("time").getAttribute("datetime");
  await page
    .locator(".jsy-featured")
    .getByRole("link", { name: /full issue/ })
    .press("Enter");
  await page.waitForURL("**/journal.html*");
  if (scripts) assert.equal(new URL(page.url()).search, "?theme=teal");
  await page.evaluate(() => document.fonts.ready);
  await cover(page, true);

  // The cover must respond to its own container, even in a full-width browser.
  const wrapper = page.locator(".jsy-cover");
  await wrapper.evaluate((el) => (el.style.inlineSize = "22rem"));
  await cover(page, false);
  await wrapper.evaluate((el) => el.style.removeProperty("inline-size"));
  await wrapper.locator('a[href="#stories"]').press("Enter");
  await page.locator("#stories:target:focus").waitFor();
  await page.keyboard.press("Tab");
  const stories = page.locator(".jsy-article-list .jsy-story");
  assert.equal(await stories.count(), 5);
  const first = stories.first();
  assert.equal(await first.locator("a:focus").textContent(), title);
  assert.equal(await first.locator("time").getAttribute("datetime"), date);
  assert.ok(
    (await bounds(first.locator("img"))).right <
      (await bounds(first.locator(".jsy-story__copy"))).left,
  );
  const destinations = await stories.evaluateAll((items) =>
    items.map((item) => {
      const link = item.querySelector("h3 a");
      return link.pathname + link.hash;
    }),
  );
  assert.deepEqual(destinations, [
    "/essay.html",
    "/article.html",
    "/technical.html",
    "/gallery.html#lessons",
    "/gallery.html#prints",
  ]);

  await page.keyboard.press("Enter");
  await page.waitForURL("**/essay.html*");
  assert.equal(await page.locator("h1").textContent(), title);
  assert.equal(await page.locator(".jsy-cover time").getAttribute("datetime"), date);
  assert.equal(await page.locator("main > article img[alt]:not([alt=''])").count(), 3);
  assert.equal(await page.locator(".jsy-masthead__links [aria-current]").textContent(), "Journal");
  const related = page.locator(".jsy-article-list--grid .jsy-story");
  assert.equal(await related.count(), 2);
  assert.ok((await bounds(related.first())).right < (await bounds(related.last())).left);
  await page.setViewportSize({ width: 360, height: 740 });
  assert.ok((await bounds(related.first())).bottom < (await bounds(related.last())).top);
  assert.equal(await related.locator('a[href*="essay.html"]').count(), 0);
  await page.getByRole("link", { name: /All stories in this issue/ }).click();
  await page.waitForURL("**/journal.html*#stories");
  await cover(page, false);
  assert.ok(
    (await bounds(first.locator("img"))).bottom <
      (await bounds(first.locator(".jsy-story__copy"))).top,
  );
  await stories.nth(2).locator("a").click();
  await page.waitForURL("**/technical.html*");
  await related.getByRole("link", { name: "Watch the tide change" }).click();
  await page.waitForURL("**/gallery.html*#lessons");
  await page.locator("#lessons:target").waitFor();
  await page.setViewportSize(wide);
}
