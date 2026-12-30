import assert from "node:assert/strict";
import { fits, still, until } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/charts.html`);
  const lines = page.locator("#sample .jsy-chart").first();
  const columns = page.locator("#sample .jsy-chart").last();
  assert.equal(await lines.locator(".jsy-trend__line").count(), 4);
  // Every label of the scale stands beside its own line, and the last line is zero.
  const scale = await columns
    .locator(".jsy-chart__scale > span")
    .evaluateAll((labels) => labels.map((label) => label.getBoundingClientRect().top));
  const bar = columns.locator(".jsy-chart__bar").first();
  const { height, bottom } = await bar.evaluate((el) => {
    const { height, bottom } = el.getBoundingClientRect();
    return { height, bottom };
  });
  assert.ok(Math.abs(scale.at(-1) - bottom) < 1.5, "Bars stand on zero");
  // 52 of 160.
  assert.ok(Math.abs(height - ((scale.at(-1) - scale[0]) * 52) / 160) < 1);
  await lines.locator("summary").click();
  assert.equal(await lines.locator("tbody tr").count(), 12);
  assert.ok(await lines.getByRole("cell", { name: "Not counted" }).first().isVisible());
  const reader = lines.locator("input");
  const card = lines.locator(".jsy-chart__reading");
  const shown = () => card.evaluate((el) => getComputedStyle(el).opacity);
  if (!scripts) {
    await reader.waitFor({ state: "hidden" });
    return;
  }

  await lines.locator("summary").click();
  assert.equal(await shown(), "0");
  await reader.focus();
  await reader.press("ArrowLeft");
  assert.equal(
    await reader.getAttribute("aria-valuetext"),
    "November. North basin 110, Harbour entrance 176, South quay 70, Outer pier 27",
  );
  assert.match(await card.textContent(), /November\s+North basin 110/);
  await until(shown, "1");
  await reader.press("Home");
  for (let i = 0; i < 5; i++) await reader.press("ArrowRight");
  assert.match(await reader.getAttribute("aria-valuetext"), /^June.*Outer pier Not counted$/);
  await lines.locator(".jsy-chart__point").last().waitFor({ state: "hidden" });
  await reader.press("Escape");
  await until(shown, "0");

  // The pointer reads the nearest period. The card never leaves the picture.
  await columns.scrollIntoViewIfNeeded();
  const area = await columns.locator(".jsy-chart__columns").boundingBox();
  for (const [share, month] of [
    [0.01, "March"],
    [0.45, "June"],
    [0.55, "July"],
    [0.99, "October"],
  ]) {
    await page.mouse.move(area.x + area.width * share, area.y + area.height / 2);
    assert.match(await columns.locator(".jsy-chart__reading").textContent(), new RegExp(month));
    await still(columns);
    const box = await columns.locator(".jsy-chart__reading").boundingBox();
    assert.ok(box.x >= area.x - 1 && box.x + box.width <= area.x + area.width + 1, month);
  }
  assert.equal(await columns.locator("[data-jsy-current]").count(), 1);
  await page.mouse.move(0, 0);
  assert.equal(await columns.locator("[data-jsy-current]").count(), 0);

  // A name finds its line.
  await lines.locator(".jsy-legend > li").nth(1).hover();
  // The others fade. A busy browser may start that after the pointer has arrived, so ask for the end itself.
  await until(
    () =>
      lines
        .locator(".jsy-trend__line")
        .evaluateAll((all) => all.map((line) => getComputedStyle(line).opacity)),
    ["0.2", "1", "0.2", "0.2"],
    "The name does not find its line",
  );

  await page.emulateMedia({ forcedColors: "active" });
  const looks = await columns
    .locator(".jsy-chart__columns > :first-child > *")
    .evaluateAll((all) => all.map((el) => getComputedStyle(el).backgroundImage));
  assert.equal(new Set(looks).size, 3, "A pattern for each series");
  await page.emulateMedia({ forcedColors: "none" });

  for (const [width, text] of [
    [360, "100"],
    [320, "200"],
  ]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(`${origin}/charts.html?scale=${text}`);
    await fits(page, `${width} at ${text}`);
    assert.ok(await card.isVisible());
    const picture = await lines.locator(".jsy-chart__lines").boundingBox();
    const words = await card.boundingBox();
    const heights = await card
      .locator(".jsy-legend__value")
      .evaluateAll((all) =>
        all.map((el) => el.offsetHeight / Number.parseFloat(getComputedStyle(el).lineHeight)),
      );
    assert.ok(
      heights.every((lines) => lines < 1.5),
      "A number stays on one line",
    );
    // Two labels that touch would read as one word.
    const labels = await lines.locator(".jsy-chart__labels > span").evaluateAll((all) =>
      all
        .filter((el) => getComputedStyle(el).visibility === "visible")
        .map((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          const { left, right } = range.getBoundingClientRect();
          return [left, right];
        }),
    );
    assert.ok(labels.length > 1);
    assert.ok(labels.every(([left], i) => !i || left > labels[i - 1][1] + 4));
    assert.ok(words.y >= picture.y + picture.height, "The values stand below the picture");
  }
}
