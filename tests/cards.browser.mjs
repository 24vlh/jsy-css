import assert from "node:assert/strict";
import { drawn, focused, fonts, until } from "./still.mjs";

async function cards(page, origin) {
  await page.goto(`${origin}/cards.html`);
  await fonts(page);
  const items = page.locator("#sample .jsy-card");
  assert.equal(await items.count(), 3);
  const edges = await items
    .locator(".jsy-card__actions")
    .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().bottom));
  assert.ok(Math.max(...edges) - Math.min(...edges) < 1);
  const about = items.getByRole("button", { name: "About" });
  await about.press("Enter");
  await items.locator("#report-note").waitFor();
  await page.keyboard.press("Escape");
  await items.locator("#report-note").waitFor({ state: "hidden" });
  await items.getByRole("link", { name: "Read the guide" }).click();
  assert.equal(new URL(page.url()).pathname, "/article.html");
  await page.locator(".jsy-carousel__track a").nth(2).click();
  assert.equal(await page.locator(":target").getAttribute("id"), "plot-3");
  assert.equal(await page.locator(":target strong").textContent(), "South quay");
}

async function directory(page, origin, enhanced) {
  await page.goto(`${origin}/directory.html`);
  const root = page.locator("[data-directory]");
  const input = root.locator('input[type="search"]');
  const list = root.locator(".jsy-directory__list");
  const names = () => list.locator(".jsy-card__title:visible").allTextContents();
  const original = await names();
  assert.equal(original.length, 6);
  assert.equal(await root.locator("form").isVisible(), enhanced);
  assert.equal(await root.locator("[data-display]").isVisible(), enhanced);
  if (!enhanced) {
    await root.getByRole("link", { name: "View chart for Western inlet" }).click();
    assert.equal(await page.locator(":target").getAttribute("id"), "plot-5");
    return;
  }
  await root.locator("[data-category-filter]").selectOption("Twin peaks");
  await root.locator("[data-order]").selectOption("az");
  const sorted = ["Harbour entrance", "North basin", "Western inlet"];
  assert.deepEqual(await names(), sorted);
  await root.locator('[data-layout="rows"]').click();
  assert.deepEqual(await names(), sorted);
  assert.equal(await root.locator("[aria-pressed=true]").getAttribute("data-layout"), "rows");
  const card = list.locator(".jsy-card:visible").first();
  const sideBySide = () =>
    card.evaluate((el) => {
      const [image, body] = el.children;
      return image.getBoundingClientRect().right <= body.getBoundingClientRect().left;
    });
  assert.ok(await sideBySide());
  await input.fill("   FLAT    interval ");
  await input.press("Enter");
  assert.deepEqual(await names(), ["Western inlet"]);
  assert.equal(await root.locator("output").textContent(), "1 of 6 shown");
  await input.fill("pier");
  assert.ok(await root.locator("[data-no-match]").isVisible());
  assert.ok(await list.isHidden());
  await root.getByRole("button", { name: "Clear filters" }).click();
  await list.waitFor();
  assert.deepEqual(await names(), original);
  assert.equal(await root.locator("[aria-pressed=true]").getAttribute("data-layout"), "rows");
  await page.setViewportSize({ width: 375, height: 790 });
  assert.equal(await sideBySide(), false);
  await root.locator('[data-layout="grid"]').click();
  await root.locator("[data-order]").selectOption("za");
  assert.equal((await names())[0], "Western inlet");
  await input.fill("temporary search");
  await page.locator('[commandfor="example-source"]').click();
  await page.locator(".source summary").click();
  const source = await page.locator(".source code").textContent();
  assert.doesNotMatch(source, /temporary search|jsy-card--horizontal/);
  assert.ok(source.indexOf("North basin") < source.indexOf("Western inlet"));

  await page.goto(`${origin}/gallery.html#plot-2`);
  await input.fill("harbour");
  assert.deepEqual(await names(), ["Harbour entrance"]);
  await page.evaluate(() => {
    location.hash = "plot-4";
  });
  await page.locator("#plot-4:focus").waitFor();
  assert.equal(await input.inputValue(), "");
  assert.deepEqual(await names(), original);
}

async function tabThrough(page, track, dir) {
  await track.evaluate((el, direction) => {
    el.closest(".jsy-carousel").dir = direction;
    el.scrollLeft = 0;
  }, dir);
  await track.focus();
  for (let i = 0; i < 11; i++) {
    await page.keyboard.press(i < 6 ? "Tab" : "Shift+Tab");
    await drawn(page);
    const index = i < 6 ? i : 10 - i;
    const visible = await track.evaluate((el, n) => {
      const link = el.children[n].querySelector("a");
      const box = link.getBoundingClientRect();
      const bounds = el.getBoundingClientRect();
      return (
        link === document.activeElement &&
        box.left >= bounds.left + 5 &&
        box.right <= bounds.right - 5
      );
    }, index);
    assert.ok(visible, `Clipped or misplaced focus on link ${index + 1} (${dir})`);
  }
}

async function carousel(page, origin, enhanced) {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto(`${origin}/example-carousel.html`);
  await fonts(page);
  const track = page.locator("#station-track");
  const controls = page.locator(".jsy-carousel__controls");
  assert.equal(await controls.isVisible(), enhanced);
  await tabThrough(page, track, "ltr");
  await tabThrough(page, track, "rtl");
  if (!enhanced) return;
  const previous = controls.locator("[data-previous]");
  const next = controls.locator("[data-next]");
  const at = async (text) =>
    until(() =>
      page.evaluate(
        (value) => document.querySelector(".jsy-carousel__controls output").textContent === value,
        text,
      ),
    );
  await track.press("Home");
  await at("1 of 6");
  assert.equal(await previous.getAttribute("aria-disabled"), "true");
  await track.press("ArrowLeft");
  await at("2 of 6");
  await track.press("ArrowRight");
  await at("1 of 6");
  await next.click();
  await at("2 of 6");
  await previous.click();
  await at("1 of 6");
  await track.press("End");
  await at("6 of 6");
  assert.equal(await next.getAttribute("aria-disabled"), "true");
  await next.press("Enter");
  await at("6 of 6");
  await track.press("Home");
  await at("1 of 6");

  await page.setViewportSize({ width: 1420, height: 940 });
  for (const [width, columns] of [
    [607, 1],
    [608, 2],
    [927, 2],
    [928, 3],
    [1247, 3],
    [1248, 4],
  ]) {
    const used = await track.evaluate((el, size) => {
      el.closest(".jsy-carousel").style.inlineSize = `${size}px`;
      const style = getComputedStyle(el);
      const gap = parseFloat(style.columnGap);
      const room = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
      return (
        (el.clientWidth - room + gap) / (el.firstElementChild.getBoundingClientRect().width + gap)
      );
    }, width);
    assert.ok(Math.abs(used - columns) < 0.01, `Wrong card count at ${width}px`);
  }
  await tabThrough(page, track, "ltr");
  await track.press("Home");
  await at("1–4 of 6");
  await track.evaluate((el) => el.style.setProperty("--jsy-carousel-limit", "2"));
  await at("1–2 of 6");
  await track.press("ArrowRight");
  await at("2–3 of 6");
  await next.focus();
  await track.evaluate((el) => {
    for (const child of [...el.children].slice(2)) child.hidden = true;
  });
  await controls.waitFor({ state: "hidden" });
  await focused(track);
  await track.evaluate((el) => {
    for (const child of el.children) child.hidden = false;
  });
  await controls.waitFor();
}

async function desktop(page, origin, enhanced) {
  await page.goto(`${origin}/desktop.html#tools`);
  const tools = page.locator("#tools");
  if (enhanced) {
    await tools.getByLabel("Task").selectOption("Monitor");
    assert.equal(await tools.locator("li:visible").count(), 2);
    await tools.getByLabel("Find tools").fill("disk");
    assert.equal(await tools.locator("li:visible").count(), 1);
  }
  await tools.getByRole("link", { name: "Open storage" }).click();
  await page.locator("#storage").waitFor();
  assert.equal(new URL(page.url()).hash, "#storage");
  if (enhanced) {
    await page.goBack();
    await tools.waitFor();
    assert.equal(await tools.getByLabel("Find tools").inputValue(), "disk");
    assert.equal(await tools.locator("li:visible").count(), 1);
  }
}

export async function verifyCards(page, origin, enhanced) {
  await page.setViewportSize({ width: 1440, height: 930 });
  await cards(page, origin);
  await directory(page, origin, enhanced);
  await carousel(page, origin, enhanced);
  await desktop(page, origin, enhanced);
  await page.setViewportSize({ width: 1280, height: 900 });
}
