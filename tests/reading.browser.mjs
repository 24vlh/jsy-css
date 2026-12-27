import assert from "node:assert/strict";
import { fits, fonts } from "./still.mjs";

export async function verifyReading(page, origin, scripts) {
  const panel = page.locator(".jsy-document__index");
  const contents = panel.locator("details.jsy-contents");
  const article = page.locator(".jsy-document__body");
  const settings = panel.locator("[data-reading-settings]");
  const sequence = (dir) => page.locator(`.jsy-sequence a[rel="${dir}"]`);
  const marked = (hash) =>
    contents.locator(`[href="${hash}"][aria-current="location"]`).waitFor({ state: "attached" });
  const style = (element, key) => element.evaluate((el, k) => getComputedStyle(el)[k], key);
  const open = (details) => details.evaluate((el) => el.open);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${origin}/article.html?theme=blue`);
  assert.equal(await style(panel, "position"), "sticky");
  assert.equal(await open(contents), scripts);
  assert.equal(await settings.isVisible(), scripts);
  if (scripts) {
    await marked("#read");
    assert.equal(await open(settings), false);
    await settings.locator("summary").click();
    const length = settings.locator("#line-length");
    // The width of a character depends on the loaded typeface.
    await fonts(page);
    const width = (await article.boundingBox()).width;
    await length.selectOption("52ch");
    assert.ok((await article.boundingBox()).width < width);
    await length.selectOption("76ch");
    assert.ok((await article.boundingBox()).width > width);
    await page.setViewportSize({ width: 1440, height: 800 });
    const maximum = Number.parseFloat(await style(article, "maxInlineSize"));
    assert.ok(Math.abs((await article.boundingBox()).width - maximum) < 1);
    await page.setViewportSize({ width: 1280, height: 800 });
    await settings.locator("#text-size").selectOption("150");
    assert.equal(await style(article, "fontSize"), "24px");
    assert.equal(await style(panel, "fontSize"), "16px");
    await settings.locator("summary").click();
  } else {
    await contents.locator("summary").click();
  }
  await contents.locator('a[href="#intervals"]').press("Enter");
  await page.locator("#intervals:target:focus").waitFor();
  await page.keyboard.press("Tab");
  assert.equal(await page.locator(":focus").getAttribute("href"), "#intervals");
  if (scripts) {
    await marked("#intervals");
    await page.locator("#compare").evaluate((el) => el.scrollIntoView());
    await marked("#compare");
    assert.equal(new URL(page.url()).hash, "#intervals");
  }
  await page.getByRole("link", { name: "Back to contents" }).click();
  await page.locator("#contents:focus").waitFor();
  await sequence("next").click();
  assert.equal(new URL(page.url()).pathname, "/technical.html");
  if (scripts) assert.equal(new URL(page.url()).search, "?theme=blue");
  assert.equal(await style(article, "fontSize"), "16px");

  const trend = page.locator(".jsy-trend");
  await trend.locator("summary").click();
  const rows = trend.locator("tbody tr");
  assert.equal(await rows.count(), 13);
  assert.deepEqual(await rows.nth(5).locator("th, td").allTextContents(), ["09:20", "Missing"]);
  if (scripts) {
    await trend.getByRole("button", { name: "Show peak" }).click();
    const slider = trend.getByRole("slider");
    assert.equal(await slider.getAttribute("aria-valuetext"), "09:50 · 2.5 m");
    for (let i = 0; i < 3; i++) await slider.press("ArrowLeft");
    assert.equal(await slider.getAttribute("aria-valuetext"), "09:20 · Missing");
  }
  await trend.locator("summary").click();

  await page.setViewportSize({ width: 360, height: 720 });
  assert.equal(await style(panel, "position"), "static");
  await contents.locator("nav").waitFor({ state: "hidden" });
  await contents.locator("summary").click();
  await contents.locator('a[href="#segments"]').click();
  await page.locator("#segments:target").waitFor();
  const snippet = page.locator("figure.jsy-code").first();
  const source = snippet.locator("pre");
  const text = await source.textContent();
  assert.match(text, /1\.5, null, 1\.8/);
  assert.equal(await style(source, "whiteSpace"), "pre-wrap");
  assert.equal(await snippet.locator(".jsy-code__tools").isVisible(), scripts);
  if (scripts) {
    await marked("#segments");
    const wrap = snippet.locator("[data-wrap]");
    await wrap.press("Enter");
    assert.equal(await wrap.getAttribute("aria-pressed"), "false");
    assert.ok(await source.evaluate((el) => el.scrollWidth > el.clientWidth));
    await fits(page);
    await snippet.locator("[data-copy]").click();
    await snippet.getByText("Copied", { exact: true }).waitFor();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), text);
    await wrap.click();
    assert.equal(await source.textContent(), text);
    assert.equal(await style(source, "whiteSpace"), "pre-wrap");
    assert.equal(await page.locator("figure.jsy-code").last().locator("output").textContent(), "");
  }
  await sequence("next").click();
  assert.equal(new URL(page.url()).pathname, "/gallery.html");
  await sequence("prev").click();
  assert.equal(new URL(page.url()).pathname, "/technical.html");
  await sequence("prev").click();
  assert.equal(new URL(page.url()).pathname, "/article.html");
  // Firefox never answers when the window changes its size while the page still loads.
  await page.waitForLoadState();
  await page.setViewportSize({ width: 1280, height: 800 });
}
