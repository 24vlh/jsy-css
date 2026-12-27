import assert from "node:assert/strict";
import { plays } from "../browser.mjs";
import { focused, fonts, later, until, watch } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.setViewportSize({ width: 1280, height: 900 });
  const films = [];
  const listen = (request) => {
    if (request.url().endsWith(".webm")) films.push(request.url());
  };
  page.on("request", listen);
  await page.mouse.move(0, 0);
  await page.goto(`${origin}/example-previews.html`);
  await fonts(page);
  const cards = page.locator("#sample .jsy-preview");
  const state = (i) => cards.nth(i).getAttribute("data-jsy-state");
  const shown = (i) =>
    until(() =>
      page.evaluate(
        (index) =>
          document.querySelectorAll("#sample .jsy-preview")[index].dataset.jsyState === "shown",
        i,
      ),
    );
  assert.equal(await page.locator("#sample button:visible").count(), 0);
  await cards.nth(0).hover();
  if (!scripts) {
    assert.deepEqual(films, []);
    page.off("request", listen);
    return;
  }
  await shown(0);
  assert.equal(new Set(films).size, 1, "Only the card under the pointer loads its film");
  // The next card takes over. Its second picture needs no film.
  await cards.nth(2).hover();
  await shown(2);
  assert.equal(await state(0), null);
  assert.ok(
    await cards
      .nth(0)
      .locator("video")
      .evaluate((el) => el.paused),
  );
  await page.mouse.move(0, 0);
  await until(() => page.evaluate(() => !document.querySelector('[data-jsy-state="shown"]')));

  // The keyboard gets the same preview, and Escape stops it.
  await page.keyboard.press("Tab");
  await shown(0);
  await page.keyboard.press("Escape");
  assert.equal(await state(0), null);
  await focused(cards.nth(0).getByRole("link"));

  // The link covers the card.
  const box = await cards.nth(1).locator("img").boundingBox();
  const target = await page.evaluate(
    ([x, y]) => document.elementFromPoint(x, y).closest("a")?.getAttribute("href"),
    [box.x + box.width / 2, box.y + box.height / 2],
  );
  assert.match(target, /outer-pier/);

  // With reduced motion nothing starts by itself. The button does it.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`${origin}/example-previews.html`);
  await watch(page);
  await cards.nth(0).hover();
  await later(page, 5000);
  assert.equal(await state(0), null);
  const button = cards.nth(0).getByRole("button");
  await button.click();
  await shown(0);
  assert.equal(await button.getAttribute("aria-pressed"), "true");
  await button.click();
  assert.equal(await state(0), null);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  page.off("request", listen);
  if (!plays("previews, the button under a finger")) return;
  // A finger cannot rest on a card, so the button stands there from the start.
  const device = await page.context().newCDPSession(page);
  await device.send("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    deviceScaleFactor: 1,
    mobile: true,
  });
  await device.send("Emulation.setTouchEmulationEnabled", { enabled: true });
  await page.goto(`${origin}/example-previews.html`);
  assert.ok(await page.evaluate(() => matchMedia("(hover: none)").matches));
  const touch = cards.nth(0).getByRole("button");
  const { width, height } = await touch.boundingBox();
  assert.ok(width >= 44 && height >= 44);
  await touch.press("Enter");
  await shown(0);
  await touch.press("Enter");
  assert.equal(await state(0), null);
  await device.send("Emulation.setTouchEmulationEnabled", { enabled: false });
  await device.send("Emulation.clearDeviceMetricsOverride");
  await device.detach();
}
