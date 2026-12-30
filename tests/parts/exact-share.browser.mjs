import assert from "node:assert/strict";
import { isWebKit } from "../browser.mjs";
import { focused, hidden, until } from "../still.mjs";

// The width of a list as a number, for an application where the exact share matters. Slider, line and number
// always say the same, and each layout has its own.

const box = (part) => part.evaluate((el) => el.getBoundingClientRect().toJSON());

/** What the reader sees and what a screen reader hears of one layout. */
const says = (layout) =>
  layout.evaluate((el) => {
    const [slider, divider] = [
      el.querySelector("input[type=range]"),
      el.querySelector('[role="separator"]'),
    ];
    const [list, panes] = [el.querySelector(".jsy-panel-layout__list"), divider.parentElement];
    const seen =
      Math.round(
        (1000 * list.getBoundingClientRect().width) / panes.getBoundingClientRect().width,
      ) / 10;
    return {
      seen,
      slider: slider.valueAsNumber,
      number: el.querySelector("[data-share]").textContent,
      divider: Number(divider.getAttribute("aria-valuenow")),
      heard: [slider, divider].map((one) => one.getAttribute("aria-valuetext")).join(),
    };
  });
const all = (width) => ({
  seen: width,
  slider: width,
  number: `${width}%`,
  divider: width,
  heard: `${width} percent,${width} percent`,
});

export default async function (page, origin, scripts) {
  await page.setViewportSize({ width: 1440, height: 900 });
  const url = `${origin}/list-details.html`;
  await page.goto(url);
  const layout = page.locator(".jsy-panel-layout", {
    has: page.locator(".jsy-panel-layout__share"),
  });
  const share = layout.locator(".jsy-panel-layout__share");
  if (!scripts) {
    // A slider that moves nothing is not there.
    await hidden(share);
    return;
  }
  await share.waitFor();
  await until(() => says(layout), all(36), "The usual width");
  const slider = layout.getByRole("slider", { name: "Width of the list" });
  assert.deepEqual(await slider.evaluate((el) => [el.min, el.max]), ["28", "60"]);

  // One step at a time, to the exact share. The slider stays where it is while the list grows.
  const place = await box(slider);
  await slider.focus();
  for (const [key, width] of [
    ["ArrowRight", 37],
    ["ArrowRight", 38],
    ["ArrowLeft", 37],
    ["Home", 28],
    ["End", 60],
    ["ArrowLeft", 59],
  ]) {
    await page.keyboard.press(key);
    await until(() => says(layout), all(width), key);
  }
  assert.equal((await box(slider)).x, place.x, "The slider moves away from the pointer");
  // The line moves both, and by its own steps.
  const divider = layout.locator('[role="separator"]');
  await divider.press("ArrowLeft");
  await until(() => says(layout), all(57), "The line moves the slider");
  // A pointer that drags the slider moves the list with it, before it lets go.
  const { x, y, width, height } = await box(slider);
  await page.mouse.move(x + width * 0.9, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + width / 2, y + height / 2, { steps: 4 });
  const now = await until(
    () => says(layout),
    ({ slider }) => slider > 40 && slider < 48,
    "The slider follows no pointer",
  );
  assert.deepEqual(now, all(now.slider));
  await page.mouse.up();
  // The other layout on the page has kept its own width.
  assert.equal(
    await page
      .locator('[role="separator"][aria-controls="environment-list"]')
      .getAttribute("aria-valuenow"),
    "36",
  );

  // The choice is there again after the page was closed, and one press takes it back.
  await page.goto(url);
  await share.waitFor();
  await until(() => says(layout), all(now.slider), "The choice is gone");
  await share.getByRole("button", { name: "Usual width" }).click();
  await until(() => says(layout), all(36), "The usual width comes back");

  // Read from right to left the slider turns with the page.
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  // Safari turns the slider for the pointer and not for the arrow keys.
  await slider.press(isWebKit ? "ArrowRight" : "ArrowLeft");
  await until(() => says(layout), all(37), "From right to left");
  await page.evaluate(() => {
    document.documentElement.dir = "ltr";
  });

  // Where the details follow the list there is nothing to divide, and the focus goes to the list.
  await page.goto(`${origin}/example-inspection.html`);
  await page.locator("#run").click();
  await share.waitFor();
  assert.equal(await slider.evaluate((el) => el.max), "54");
  await slider.press("End");
  await until(() => says(layout), all(54), "The largest share of this one");
  await page.setViewportSize({ width: 500, height: 900 });
  await share.waitFor({ state: "hidden" });
  await focused(layout.locator('.jsy-panel-layout__list [aria-current="true"]'));
}
