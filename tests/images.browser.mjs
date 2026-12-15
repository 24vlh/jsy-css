import assert from "node:assert/strict";

async function figures(page, origin) {
  await page.goto(`${origin}/figures.html`);
  const images = page.locator("#sample .jsy-media img");
  const sizes = () =>
    images.evaluateAll((items) =>
      items.map((image) => {
        const { width, height } = image.getBoundingClientRect();
        return [width / height, getComputedStyle(image).objectFit];
      }),
    );
  const [whole, fit, crop] = await sizes();
  assert.ok(Math.abs(whole[0] - 1800 / 830) < 0.01);
  assert.ok([fit, crop].every(([ratio]) => Math.abs(ratio - 4 / 3) < 0.01));
  assert.equal(fit[1], "contain");
  assert.equal(crop[1], "cover");
  await images.nth(2).evaluate((image) => {
    const frame = image.parentElement;
    frame.style.setProperty("--jsy-media-ratio", "3 / 4");
    const picture = document.createElement("picture");
    frame.append(picture);
    picture.append(image);
  });
  const [ratio, mode] = (await sizes())[2];
  assert.ok(Math.abs(ratio - 0.75) < 0.01);
  assert.equal(mode, "cover");
}

async function current(viewer, text) {
  assert.equal(await viewer.locator("output").textContent(), text);
  const title = await viewer.locator("figcaption strong").textContent();
  assert.ok(text.endsWith(title));
  await viewer.locator("[data-detail]:not([aria-disabled])").waitFor();
  assert.ok(await viewer.locator("img").evaluate((image) => image.naturalWidth && image.alt));
}

export async function verifyImages(page, origin, enhanced) {
  await page.setViewportSize({ width: 1380, height: 900 });
  await figures(page, origin);
  await page.goto(`${origin}/images.html`);
  const links = page.locator(".jsy-gallery a");
  const viewer = page.getByRole("dialog", { name: "Coastal studies" });
  const opener = links.nth(1);
  assert.equal(await links.count(), 6);
  assert.ok(
    await links.evaluateAll((items) =>
      items.every((link) => {
        const image = link.querySelector("img");
        return image.naturalWidth && image.alt && link.href === image.src;
      }),
    ),
  );
  await opener.press("Enter");
  if (!enhanced) {
    await page.waitForURL("**/images/harbour-entrance.svg");
    assert.equal(await page.evaluate(() => document.contentType), "image/svg+xml");
    return;
  }
  await current(viewer, "2 of 6, Harbour entrance");
  assert.equal(
    await viewer.locator("img").getAttribute("alt"),
    await opener.locator("img").getAttribute("alt"),
  );
  assert.ok(await viewer.locator("[data-close]:focus").count());
  await page.keyboard.press("ArrowRight");
  await current(viewer, "3 of 6, South quay");
  await page.keyboard.press("End");
  await viewer.getByRole("button", { name: "Next image" }).press("Enter");
  await current(viewer, "6 of 6, East channel");
  assert.equal(await viewer.locator("[data-next]:focus").getAttribute("aria-disabled"), "true");
  await page.keyboard.press("Home");
  await current(viewer, "1 of 6, North basin");
  await viewer.locator("[data-next]").click();
  await viewer.locator("[data-previous]").click();
  await current(viewer, "1 of 6, North basin");
  await page.keyboard.press("Escape");
  assert.ok(await opener.evaluate((link) => link.matches(":focus")));

  await page.setViewportSize({ width: 390, height: 740 });
  await opener.click();
  await current(viewer, "2 of 6, Harbour entrance");
  await viewer.getByRole("button", { name: "Full detail" }).click();
  const stage = viewer.locator(".jsy-viewer__stage");
  const x = await stage.evaluate((el) => el.scrollLeft);
  assert.ok(x > 0 && (await stage.evaluate((el) => el.matches(":focus") && el.scrollTop > 0)));
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(
    (start) => document.querySelector(".jsy-viewer__stage").scrollLeft > start,
    x,
  );
  await current(viewer, "2 of 6, Harbour entrance");
  await viewer.getByRole("button", { name: "Fit image" }).click();
  assert.ok(await stage.evaluate((el) => el.scrollWidth === el.clientWidth && !el.scrollTop));
  await page.locator("#sample").evaluate((el) => {
    el.dir = "rtl";
  });
  await page.keyboard.press("ArrowLeft");
  await current(viewer, "3 of 6, South quay");
  await viewer.locator("[data-close]").click();
  await page.locator(".jsy-gallery a:focus").waitFor();
  assert.ok(await opener.evaluate((el) => el.matches(":focus")));

  // An unavailable enlargement keeps its own caption and can be retried.
  const path = await opener.getAttribute("href");
  await opener.evaluate((link) => {
    link.href = "data:image/svg+xml,invalid";
  });
  await opener.click();
  const retry = viewer.getByRole("button", { name: "Retry image" });
  await retry.waitFor();
  assert.equal(await viewer.locator("strong").textContent(), "Harbour entrance");
  await opener.evaluate((link, href) => {
    link.href = href;
  }, path);
  await retry.click();
  await current(viewer, "2 of 6, Harbour entrance");
  await page.keyboard.press("Escape");

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${origin}/article.html#compare`);
  await opener.click();
  await current(viewer, "2 of 2, Harbour entrance");
  await page.keyboard.press("Escape");
  await page.goto(`${origin}/gallery.html#prints`);
  const width = await page.locator(".jsy-gallery").evaluate((el) => el.clientWidth);
  assert.equal(await links.first().evaluate((el) => el.clientWidth), width);
  await links.last().click();
  await current(viewer, "6 of 6, East channel");
  await page.keyboard.press("Escape");
}
