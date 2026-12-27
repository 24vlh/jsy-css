import assert from "node:assert/strict";
import { topics } from "../scripts/catalogue.mjs";
import { fonts } from "./still.mjs";

export async function verifyCatalogue(page, origin, scripts) {
  const size = page.viewportSize();
  const wide = { width: 1280, height: 780 };
  await page.setViewportSize(wide);
  const nav = page.locator(".sidebar");
  const section = (key) => nav.locator(`[data-section="topic-${key}"]`);
  const link = (id) => nav.locator(`a[href^="./${id}.html"]`);
  const current = page.locator(".sidebar [aria-current]");
  const location = page.locator(".guide-location");
  const search = page.locator("#guide-search");
  const query = scripts ? "?theme=teal" : "";
  async function checkPointerDestination() {
    await fonts(page);
    assert.equal(await page.locator(":focus-visible").count(), 0, page.url());
    assert.equal(await page.locator("#guide-topic-title:focus").count(), 0);
  }
  const urls = page.context().pages().length;
  await page.goto(`${origin}/figures.html${query}`);
  const scrollPosition = async () => {
    await fonts(page);
    return nav.evaluate((el) => el.scrollTop);
  };
  await fonts(page);
  await section("app-examples").locator("summary").click();
  await link("panel").evaluate((el) => el.scrollIntoView({ block: "center" }));
  const top = await scrollPosition();
  const verifyPosition = async () => {
    const restored = await scrollPosition();
    assert.ok(Math.abs(restored - top) < 2, `Expected sidebar at ${top}, got ${restored}`);
  };
  await link("panel").press("Enter");
  await page.waitForURL(`${origin}/panel.html${query}`);
  assert.equal(await current.innerText(), "Control panel");
  assert.ok(await page.locator(".guide-pane #sample .jsy-shell").isVisible());
  if (scripts) {
    await page.locator("#guide-topic-title:focus-visible").waitFor();
    assert.ok(await section("cards-and-media").evaluate((el) => el.open));
    await verifyPosition();
    const dialog = page.getByRole("dialog", { name: "Reading guide" });
    await page.getByRole("button", { name: "Reading guide" }).click();
    await dialog.waitFor();
    await page.keyboard.press("Control+k");
    assert.ok(await search.isHidden());
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await page.keyboard.press("Control+k");
    await search.waitFor();
    const paths = await search
      .locator("nav a")
      .evaluateAll((anchors) => anchors.map((a) => a.getAttribute("href")));
    assert.deepEqual(
      paths,
      topics.map(({ id }) => `./${id}.html${query}`),
    );
    await search.getByRole("searchbox").fill("Product comparison");
    assert.equal(
      await search.locator("nav a").first().getAttribute("href"),
      `./equipment.html${query}`,
    );
    await page.keyboard.press("Escape");
    await page.goBack();
    assert.equal(page.url(), `${origin}/figures.html${query}`);
    assert.ok(await section("app-examples").evaluate((el) => el.open));
    await verifyPosition();
    await page.goForward();
    assert.equal(page.url(), `${origin}/panel.html${query}`);
    assert.ok(await section("cards-and-media").evaluate((el) => el.open));
    await verifyPosition();
  }

  await location.locator("summary").click();
  await location.getByRole("link", { name: "Report desk", exact: true }).click();
  await page.waitForURL(`${origin}/desk.html${query}`);
  await location.getByRole("link", { name: /^Previous/ }).click();
  await page.waitForURL(`${origin}/rounds.html${query}`);
  await page.goto(`${origin}/article.html${query}#intervals`);
  await location.locator(".guide-standalone").click();
  await page.waitForURL(`${origin}/example-article.html${query}${scripts ? "#intervals" : ""}`);
  assert.equal(await page.locator(".masthead,.sidebar").count(), 0);
  await page.getByRole("link", { name: "missing reading" }).click();
  await page.waitForURL(`${origin}/example-technical.html${query}#inspect`);
  await page.locator("#inspect:target").waitFor();
  await page.goBack();
  await page.goBack();
  await page.locator(".guide-pane #intervals:target").waitFor();
  if (scripts) {
    await page.goto(`${origin}/figures.html${query}`);
    await link("images").click();
    await page.waitForURL(`${origin}/images.html${query}`);
    await checkPointerDestination();
    if (!(await section("app-examples").evaluate((el) => el.open)))
      await section("app-examples").locator("summary").click();
    await link("panel").click();
    await page.waitForURL(`${origin}/panel.html${query}`);
    await checkPointerDestination();
    await page.keyboard.press("Tab");
    assert.ok(await page.locator(".jsy-sr-only:focus-visible").isVisible());
  }
  await page.setViewportSize({ width: 375, height: 740 });
  const browse = page.locator(".guide-browse");
  if (scripts) {
    await browse.press("Enter");
    await nav.locator("a:focus").waitFor();
    await page.keyboard.press("Escape");
    assert.ok(await nav.isHidden());
    assert.ok(await browse.evaluate((el) => el.matches(":focus")));
    await browse.click();
  }
  await nav.locator(".guide-all").click();
  await page.waitForURL(`${origin}/index.html${query}#catalogue`);
  if (scripts) {
    await checkPointerDestination();
    assert.ok(await page.locator("#catalogue:target").isVisible());
  }
  await page.locator('.guide-directory a[href^="./choices.html"]').click();
  await page.waitForURL(`${origin}/choices.html${query}`);
  if (scripts) await checkPointerDestination();
  assert.equal(page.context().pages().length, urls);
  await page.setViewportSize(size);
}
