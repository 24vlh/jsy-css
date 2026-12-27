import assert from "node:assert/strict";
import { fonts } from "./still.mjs";

async function markers(page) {
  const links = page.locator(".coast-map a:visible");
  const boxes = await links.evaluateAll((items) =>
    items.map((item) => {
      const { left, right, top, bottom, width, height } = item.getBoundingClientRect();
      return { left, right, top, bottom, width, height };
    }),
  );
  assert.equal(boxes.length, 6);
  for (const [index, a] of boxes.entries()) {
    assert.ok(a.width >= 44 && a.height >= 44);
    for (const b of boxes.slice(index + 1)) {
      assert.ok(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);
    }
  }
}

export async function verifyJourneys(page, origin, scripts) {
  const wide = { width: 1280, height: 800 };
  await page.setViewportSize(wide);
  await page.goto(`${origin}/coast.html?theme=teal`);
  if (scripts) {
    await page.getByLabel("Order by").selectOption("za");
    await page.getByLabel("Area").selectOption("Waterways");
  }
  const card = page.locator("main > div > .jsy-card");
  assert.deepEqual(await card.locator("dd").allTextContents(), ["North basin", "East channel"]);
  await card.locator("h2 a").press("Enter");
  await page.waitForURL("**/route.html*");
  if (scripts) assert.equal(new URL(page.url()).search, "?theme=teal");
  await fonts(page);
  await markers(page);
  const items = page.locator(".jsy-itinerary > li");
  const history = page.locator(".jsy-visits a");
  const diagram = page.locator(".coast-map");
  const path = await items.locator("a").evaluateAll((links) => links.map((a) => a.pathname));
  assert.equal(new Set(path).size, 6);
  assert.equal(path[0], "/north-basin.html");
  assert.equal(path.at(-1), "/east-channel.html");
  const dates = await history.locator("time").evaluateAll((times) => times.map((t) => t.dateTime));
  assert.equal(new Set(dates).size, 6);
  assert.deepEqual(dates, dates.toSorted());
  const titles = await history.locator("strong").allTextContents();
  for (const [i, file] of path.entries()) {
    const slug = file.slice(1, -5);
    const item = items.nth(i);
    const pin = diagram.locator("a").nth(i);
    const station = await item.locator("a").textContent();
    assert.equal(await pin.getAttribute("aria-label"), `Stop ${i + 1}, ${station}`);
    assert.equal(await item.locator(".jsy-itinerary__number").textContent(), String(i + 1));
    assert.equal(await item.locator("time").textContent(), dates[i].slice(-5));
    assert.equal(await history.nth(i).evaluate((a) => a.hash), `#visit-${slug}`);
    await pin.press("Enter");
    await page.locator(`#stop-${slug}:target:focus`).waitFor();
    await page.keyboard.press("Tab");
    assert.equal(await item.locator("a:focus").textContent(), station);
  }
  await page.emulateMedia({ forcedColors: "active" });
  const labels = page.locator(".coast-map a, main .jsy-button, :target > .jsy-itinerary__number");
  assert.equal(await labels.count(), 8);
  assert.ok(
    await labels.evaluateAll((elements) => {
      const canvas = getComputedStyle(document.body).backgroundColor;
      return elements.every((el) => getComputedStyle(el).color !== canvas);
    }),
  );
  await page.emulateMedia({ forcedColors: "none" });
  // Test container width independently of the browser and the width of the itinerary.
  await diagram.evaluate((el) => (el.style.width = "17rem"));
  await markers(page);
  await diagram.evaluate((el) => (el.style.width = "15rem"));
  assert.equal(await diagram.locator("nav").isVisible(), false);
  assert.equal(await diagram.locator(".coast-numbers text:visible").count(), 6);
  assert.equal(await items.locator("a:visible").count(), 6);
  await diagram.evaluate((el) => el.style.removeProperty("width"));

  await page.locator('a[href="#visits"]').press("Enter");
  await page.locator("#visits:target:focus").waitFor();
  await history.nth(3).press("Enter");
  await page.waitForURL("**/logbook.html*#visit-outer-pier");
  const entry = page.locator("#visit-outer-pier:target");
  await entry.waitFor();
  const articles = page.locator("main article");
  assert.deepEqual(await articles.locator("h2").allTextContents(), titles);
  assert.deepEqual(
    await articles.locator("time").evaluateAll((times) => times.map((t) => t.dateTime)),
    dates,
  );
  assert.deepEqual(
    await articles
      .locator("figcaption a:first-child")
      .evaluateAll((links) => links.map((a) => a.pathname)),
    path,
  );
  assert.equal(await articles.locator('img[alt]:not([alt=""])').count(), 6);
  await entry.getByRole("link", { name: /Watch the tide/ }).press("Enter");
  await page.waitForURL("**/outer-pier.html*#film-outer-pier");
  await page.locator("video:target").waitFor();
  await page.setViewportSize({ width: 360, height: 740 });
  await page.getByRole("link", { name: "Stop 4 on the route" }).press("Enter");
  await page.waitForURL("**/route.html*#stop-outer-pier");
  await page.locator("#stop-outer-pier:target").waitFor();
  await markers(page);
  const date = await history.first().locator("time").boundingBox();
  const text = await history.first().locator("strong").boundingBox();
  assert.ok(date.y + date.height <= text.y);
  await items.nth(4).locator("a").press("Enter");
  await page.waitForURL("**/western-inlet.html*");
  await page.getByRole("link", { name: /Read the visit/ }).press("Enter");
  await page.waitForURL("**/logbook.html*#visit-western-inlet");
  await page.locator("article:target a[href*='essay.html']").press("Enter");
  await page.waitForURL("**/essay.html*");
  await page.setViewportSize(wide);
}
