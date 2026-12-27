import assert from "node:assert/strict";
import { until } from "../still.mjs";

export default async function (page, origin, scripts) {
  if (scripts) await page.clock.install({ time: 0 });
  await page.goto(`${origin}/tooltips.html`);
  const trigger = page.locator('#sample [aria-describedby="curve-hint"]');
  const next = page.locator('#sample [aria-describedby="station-hint"]');
  const hint = page.locator("#curve-hint");
  if (!scripts) {
    assert.ok(await hint.isVisible());
    return;
  }
  // The clock stands still and moves only by the named time, so a slow computer changes nothing.
  await page.clock.pauseAt(60_000);
  const after = (milliseconds) => page.clock.runFor(milliseconds);
  await trigger.scrollIntoViewIfNeeded();
  // A pointer that passes by opens nothing.
  await trigger.hover();
  await after(300);
  await hint.waitFor({ state: "hidden" });
  await page.mouse.move(2, 2);
  await after(500);
  await hint.waitFor({ state: "hidden" });
  await trigger.hover();
  await after(450);
  await hint.waitFor();
  const box = await hint.boundingBox();
  const button = await trigger.boundingBox();
  const middle = (item) => item.x + item.width / 2;
  assert.ok(box.y + box.height <= button.y && button.y - box.y - box.height < 12, "Close above");
  assert.ok(Math.abs(middle(box) - middle(button)) < 60);
  // From one hint to the next there is no wait.
  await next.hover();
  await after(10);
  assert.ok(await page.locator("#station-hint:popover-open").isVisible());
  // Without room above it opens below.
  await page.mouse.move(2, 2);
  await after(200);
  await page.locator("#station-hint").waitFor({ state: "hidden" });
  await trigger.evaluate((el) => scrollBy(0, el.getBoundingClientRect().top - 130));
  await page.setViewportSize({ width: 360, height: 740 });
  await trigger.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await hint.waitFor();
  const narrow = await hint.boundingBox();
  assert.ok(narrow.x >= 0 && narrow.x + narrow.width <= 360);
  await page.clock.resume();

  // A hint leaves together with its button, also when only a part of the page scrolls.
  const onTop = () =>
    hint.evaluate((el) => {
      const { x, y, width, height } = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    });
  const shows = (wanted, words) => until(onTop, wanted, words);
  const scroll = (top) =>
    trigger.evaluate((el, value) => {
      el.closest("[data-scroller]").scrollTop = value;
    }, top);
  await trigger.evaluate((el) => {
    const scroller = el.parentElement;
    scroller.dataset.scroller = "";
    scroller.style.cssText = "display: block; block-size: 8rem; overflow: auto; padding-top: 4rem";
    scroller.insertAdjacentHTML("beforeend", '<div style="block-size: 60rem"></div>');
    scroller.scrollIntoView({ block: "center", behavior: "instant" });
  });
  assert.ok(await page.locator("#curve-hint:popover-open").isVisible());
  await shows(true, "The hint stands at its button");
  await scroll(500);
  await shows(false, "The hint stays behind without its button");
  await scroll(0);
  await shows(true, "The hint comes back with its button");
}
