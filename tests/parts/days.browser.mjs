import assert from "node:assert/strict";
import { focused } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/days.html`);
  const strip = page.locator("#sample .jsy-days");
  const days = strip.locator("li");
  const text = (day) => day.locator(".jsy-days__text");
  const seen = (day) => text(day).evaluate((el) => getComputedStyle(el).clipPath === "none");
  const rows = () =>
    days.evaluateAll((all) => new Set(all.map((el) => Math.round(el.offsetTop))).size);
  assert.equal(await days.count(), 30);
  assert.equal(await rows(), 1);
  // The state changes the height, so it does not need the colour.
  const height = (tone) =>
    strip
      .locator(`[data-jsy-tone="${tone}"]`)
      .first()
      .evaluate((el) => Number.parseFloat(getComputedStyle(el, "::before").height));
  const [good, late, failed] = [
    await height("positive"),
    await height("warning"),
    await height("negative"),
  ];
  assert.ok(good < late && late < failed);
  assert.ok(await seen(days.last()), "The last day shows its words first");
  const twelfth = strip.locator('li:has([datetime="2026-05-12"])');
  await twelfth.hover();
  assert.ok(await seen(twelfth));
  assert.ok(!(await seen(days.last())));
  assert.match(await text(twelfth).textContent(), /12 May Not copied/);
  await page.mouse.move(0, 0);

  if (scripts) {
    assert.equal(await strip.locator('[tabindex="0"]').count(), 1);
    await days.last().focus();
    for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowLeft");
    await focused(twelfth);
    assert.ok(await seen(twelfth));
    await page.keyboard.press("Home");
    await focused(days.first());
    await page.keyboard.press("ArrowLeft");
    await focused(days.first());
    await page.keyboard.press("Tab");
    assert.equal(await strip.locator(":focus").count(), 0, "One stop for the whole strip");
  }
  await page.locator("#sample summary").click();
  assert.ok(await page.locator("#sample").getByText("All other nights").isVisible());

  for (const [width, size] of [
    [390, "100"],
    [320, "200"],
  ]) {
    await page.setViewportSize({ width, height: 800 });
    if (scripts) await page.goto(`${origin}/days.html?scale=${size}`);
    assert.equal(await rows(), 2, `Two rows at ${width}`);
    const sizes = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    assert.ok(sizes[0] <= sizes[1]);
    // The words stay inside the place that the strip keeps for them.
    const [box, words] = [await strip.boundingBox(), await text(days.last()).boundingBox()];
    assert.ok(words.y + words.height <= box.y + box.height + 1);
  }
  await page.emulateMedia({ forcedColors: "active" });
  const fill = (tone) =>
    strip
      .locator(`[data-jsy-tone="${tone}"]`)
      .first()
      .evaluate((el) => getComputedStyle(el, "::before").backgroundImage);
  assert.notEqual(await fill("positive"), await fill("warning"));
}
