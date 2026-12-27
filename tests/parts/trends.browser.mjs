import assert from "node:assert/strict";
import { each, fits } from "../still.mjs";

// Runs in the page: how a small line sits in the box around it.
function measure(svg) {
  const box = svg.getBoundingClientRect();
  const around = getComputedStyle(svg.parentElement);
  const line = getComputedStyle(svg.querySelector(".jsy-trend__line"));
  return {
    width: Math.round(box.width),
    height: Math.round(box.height),
    room: Math.round(
      svg.parentElement.clientWidth -
        Number.parseFloat(around.paddingLeft) -
        Number.parseFloat(around.paddingRight),
    ),
    edge: Number.parseFloat(getComputedStyle(svg).paddingTop),
    stroke: line.strokeWidth,
    effect: line.vectorEffect,
    colour: line.stroke,
  };
}

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/trends.html`);
  const wide = page.locator(".jsy-sparkline--wide");
  const figure = page.locator("figure:has(> .jsy-sparkline--wide)");
  assert.match(await figure.textContent(), /1\.6 m\s+Lowest 0\.4 m at 03:00 · Highest 2\.7 m/);
  // Two readings are missing, so the line has two pieces.
  assert.equal(await wide.locator(".jsy-trend__line").count(), 2);
  for (const width of [1280, 820, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const seen = await wide.evaluate(measure);
    assert.equal(seen.width, seen.room, `As wide as its box at ${width}`);
    assert.equal(seen.height, 48);
    assert.deepEqual([seen.stroke, seen.effect], ["2px", "non-scaling-stroke"]);
    // The widest mark is the last dot. Half of it still lies inside the drawing.
    assert.ok(seen.edge >= 3.5);
  }
  assert.equal(await page.locator("#sample .jsy-sparkline .jsy-trend__end").count(), 1);
  if (!scripts) return;

  await page.goto(`${origin}/example-trends.html?scale=200`);
  await page.addStyleTag({ url: `${origin}/all.css` });
  await page.evaluate(() => {
    const line = `<svg class="jsy-sparkline jsy-sparkline--wide" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="jsy-trend__area" d="M0 100L50 0L100 60V100H0Z"/><path class="jsy-trend__line" d="M0 100L50 0L100 60"/></svg>`;
    document.getElementById("sample").innerHTML = `
      <div class="jsy-card"><div class="jsy-card__body"><span>Memory</span>${line}</div></div>
      <dl class="jsy-metric"><dt>Memory</dt><dd>2.1 GB</dd><dd>${line}</dd></dl>
      <ul class="jsy-file-list"><li class="jsy-cluster"><span>Memory</span>${line}</li></ul>
      <div class="jsy-card" style="--jsy-sparkline-height:5rem"><div class="jsy-card__body">${line}</div></div>`;
  });
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const seen = [];
    for (const svg of await each(wide)) seen.push(await svg.evaluate(measure));
    assert.equal(seen[0].width, seen[0].room, "card");
    assert.equal(seen[1].width, seen[1].room, "metric");
    assert.ok(seen[2].width > 100 && seen[2].width <= seen[2].room, "row");
    assert.equal(seen[3].height, 80);
    await fits(page, `Nothing sticks out at ${width}`);
  }
  await page.emulateMedia({ forcedColors: "active" });
  const forced = await wide.first().evaluate(measure);
  const text = await page.locator("#sample").evaluate((el) => getComputedStyle(el).color);
  assert.equal(forced.colour, text);
}
