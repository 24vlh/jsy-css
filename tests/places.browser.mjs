import assert from "node:assert/strict";
import { stations } from "../scripts/stations.mjs";
import { fonts } from "./still.mjs";

async function layout(page, split) {
  // The guide can collapse its sidebar on resize, moving the entire place.
  // Measure both boxes and the scroll width in the same layout.
  const { horizontalGap, verticalGap, width } = await page
    .locator(".jsy-place")
    .evaluate((place) => {
      const media = place.querySelector(".jsy-place__media").getBoundingClientRect();
      const body = place.querySelector(".jsy-place__body").getBoundingClientRect();
      return {
        horizontalGap: body.left - media.right,
        verticalGap: body.top - media.bottom,
        width: document.documentElement.scrollWidth,
      };
    });
  const gap = split ? horizontalGap : verticalGap;
  assert.ok(gap > 0, `Expected a positive ${split ? "horizontal" : "vertical"} gap, got ${gap}px`);
  assert.equal(width, page.viewportSize().width);
}

export async function verifyPlaces(page, origin, scripts) {
  const wide = { width: 1280, height: 800 };
  await page.setViewportSize(wide);
  await page.goto(`${origin}/site.html?theme=green`);
  await page.locator(".jsy-masthead summary").getByText("Stations").press("Enter");
  await page.locator(".jsy-masthead").getByRole("link", { name: "All places" }).press("Enter");
  await page.waitForURL("**/coast.html*");
  await fonts(page);
  const header = page.locator(".jsy-masthead");
  await header.evaluate((el) => (el.style.inlineSize = "64em"));
  const identity = await header.locator(".jsy-identity").boundingBox();
  const primary = await header.locator(".jsy-masthead__links").boundingBox();
  assert.ok(identity.x + identity.width < primary.x && primary.y < identity.y + identity.height);
  await header.evaluate((el) => el.style.removeProperty("inline-size"));
  const directory = page.locator(".jsy-directory");
  const titles = directory.locator("h2 a:visible");
  const names = stations.map(({ name }) => name);
  assert.deepEqual(await titles.allTextContents(), names);
  assert.equal(await directory.locator("form").isVisible(), scripts);
  if (scripts) {
    await directory.getByLabel("Area").selectOption("Waterfront");
    await directory.getByLabel("Order by").selectOption("za");
    assert.deepEqual(await titles.allTextContents(), ["South quay", "Harbour entrance"]);
    await directory.getByRole("button", { name: "List" }).press("Enter");
    await directory.getByRole("searchbox").fill("  CRANE ");
    assert.deepEqual(await titles.allTextContents(), ["Harbour entrance"]);
    assert.equal(await directory.locator("output").textContent(), "1 of 6 shown");
    await directory.getByRole("searchbox").fill("lighthouse");
    assert.ok(await directory.locator("[data-no-match]").isVisible());
    await directory.getByRole("button", { name: "Clear filters" }).press("Enter");
    await directory.locator(".jsy-directory__list--rows").waitFor();
    assert.deepEqual(await titles.allTextContents(), names);
  }

  const paths = await titles.evaluateAll((links) => links.map((link) => link.pathname));
  assert.equal(new Set(paths).size, names.length);
  await titles.first().press("Enter");
  const sequence = page.locator(".jsy-sequence");
  const overview = page.locator(".jsy-overview");
  const films = ["north-basin", "south-quay", "outer-pier"];
  for (const [i, { name, time, height }] of stations.entries()) {
    await page.waitForURL((url) => url.pathname === paths[i]);
    if (scripts) assert.equal(new URL(page.url()).search, "?theme=green");
    await fonts(page);
    assert.equal(await page.locator("h1").textContent(), name);
    assert.equal(await page.locator(".jsy-breadcrumbs [aria-current]").textContent(), name);
    assert.equal(
      await page.locator('.jsy-masthead [aria-current="page"]').evaluate((a) => a.pathname),
      paths[i],
    );
    assert.equal(await overview.locator("a").count(), 5);
    assert.equal(
      await overview.locator('[aria-current="page"] .jsy-overview__label').innerText(),
      `${name}\nCurrent station`,
    );
    assert.deepEqual((await page.locator(".jsy-facts dd").allTextContents()).slice(2), [
      time,
      `${height} m`,
    ]);
    const slug = paths[i].slice(1, -5);
    const image = page.locator(".jsy-place img");
    assert.equal(await image.getAttribute("src"), `./images/${slug}.svg`);
    assert.ok(await image.evaluate((img) => img.complete && img.naturalWidth && img.alt));
    assert.equal(
      await page.getByRole("link", { name: "Open full print" }).evaluate((a) => a.pathname),
      `/images/${slug}.svg`,
    );
    assert.equal(
      await page.getByRole("link", { name: "Compare charts" }).evaluate((a) => a.hash),
      `#plot-${i + 1}`,
    );
    if (films.includes(slug)) {
      assert.equal(await page.locator("video").getAttribute("id"), `film-${slug}`);
      assert.equal(await page.locator('track[kind="captions"][default]').count(), 1);
      await page.locator(".jsy-video summary").press("Enter");
      assert.ok(await page.locator(".jsy-video__transcript").isVisible());
    } else {
      assert.equal(await page.locator("video").count(), 0);
      assert.equal(await page.locator("article a[href*='essay.html']").count(), 1);
      const hash = await page.locator("article a[href*='#film-']").evaluate((a) => a.hash);
      assert.ok(films.some((film) => hash === `#film-${film}`));
    }
    await layout(page, true);
    if (i === 0) {
      const place = page.locator(".jsy-place");
      await place.evaluate((el) => (el.style.inlineSize = "21rem"));
      await layout(page, false);
      await place.evaluate((el) => el.style.removeProperty("inline-size"));
      await place.locator('a[href="#tide"]').press("Enter");
      await page.locator("#tide:target:focus").waitFor();
    }
    const previous = sequence.locator('[rel="prev"]');
    if (i > 0) assert.equal(await previous.evaluate((a) => a.pathname), paths[i - 1]);
    else assert.equal(await previous.count(), 0);
    const next = sequence.locator('[rel="next"]');
    if (i < names.length - 1) await next.press("Enter");
    else assert.equal(await next.count(), 0);
  }

  await page.setViewportSize({ width: 360, height: 740 });
  await layout(page, false);
  await overview.getByRole("link", { name: /Western inlet/ }).press("Enter");
  await page.waitForURL("**/western-inlet.html*");
  await page.locator("article a[href*='#film-']").press("Enter");
  await page.waitForURL("**/gallery.html*#film-outer-pier");
  await page.locator("#film-outer-pier:target").waitFor();
  await page.locator("#plot-3 a").press("Enter");
  await page.waitForURL("**/south-quay.html*");
  await page.locator(".jsy-breadcrumbs a").last().press("Enter");
  await page.waitForURL("**/coast.html*");
  assert.equal(await titles.count(), names.length);
  await page.setViewportSize(wide);
}
