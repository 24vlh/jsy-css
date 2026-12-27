import assert from "node:assert/strict";
import { drawn } from "../still.mjs";

const top = (locator) => locator.evaluate((el) => el.getBoundingClientRect().top);
const low = (locator) => locator.evaluate((el) => el.getBoundingClientRect().bottom);

export default async function (page, origin, scripts = true) {
  await page.goto(`${origin}/notifications.html`);
  const root = page.locator("#bars .jsy-manual__stage");
  const bar = root.locator(".jsy-toolbar--sticky-end");
  const region = root.locator(".jsy-toast-region");
  const message = region.locator(".jsy-notice");
  // The form is longer than the window, so its bar sticks to the lower edge.
  await root.locator("form").evaluate((el) => {
    el.style.minBlockSize = "200vh";
    el.style.alignContent = "space-between";
  });
  // The message arrives and the script measures.
  const settle = () => drawn(page);
  const show = async () => {
    await message.evaluate((el) => {
      el.hidden = false;
    });
    await root.locator("form").evaluate((el) => {
      scrollBy(0, el.getBoundingClientRect().top - 80);
    });
    await settle();
  };
  await show();
  // At the edge. A bar that scrolled away lies below it and covers nothing.
  const away = (await low(bar)) - (await page.evaluate(() => innerHeight));
  assert.ok(Math.abs(away) <= 1, `The bar stays at the edge of the window, ${away} pixels away`);
  assert.ok((await low(message)) <= (await top(bar)), "The message stands above the bar");

  if (!scripts) return;

  // The bar takes more lines in a narrow window and with large text.
  for (const [width, scale] of [
    [390, 100],
    [390, 200],
  ]) {
    await page.setViewportSize({ width, height: 900 });
    await page.locator("body").evaluate((el, size) => {
      for (const part of [el, ...el.querySelectorAll("#bars .jsy")]) part.dataset.jsyScale = size;
    }, scale);
    await show();
    const from = (await low(bar)) - (await page.evaluate(() => innerHeight));
    assert.ok(Math.abs(from) <= 1, `At the edge at ${width}, ${scale} %: ${from} pixels away`);
    assert.ok((await low(message)) <= (await top(bar)), `Above the bar at ${width}, ${scale} %`);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  // The tallest of several bars counts, and none when the last one leaves.
  const height = () =>
    page.evaluate(() => document.documentElement.style.getPropertyValue("--jsy-bars-height"));
  await bar.evaluate((el) => {
    el.hidden = true;
  });
  await settle();
  assert.equal(await height(), "0px");
  const edge = await page.evaluate(() => innerHeight);
  assert.ok(edge - (await low(message)) < 24, "Without a bar it stands at the edge");
  await bar.evaluate((el) => {
    el.hidden = false;
  });
  await settle();
  assert.ok(Number.parseFloat(await height()) > 40);
  // A press on Save reaches Save.
  const save = bar.getByRole("button", { name: "Save changes" });
  assert.ok(
    await save.evaluate((el) => {
      const { x, y, width, height: tall } = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(x + width / 2, y + tall / 2));
    }),
  );

  // Without a measured height each kind of bar counts with its usual one. The script of the
  // example measures again after every change, so its answer stays out.
  await page.addStyleTag({ url: `${origin}/all.css` });
  await page.addStyleTag({ content: "html { --jsy-bars-height: initial !important; }" });
  const room = () => region.evaluate((el) => Number.parseFloat(getComputedStyle(el).bottom));
  assert.ok((await room()) >= 80, `Room for a toolbar: ${await room()}`);
  for (const [name, least] of [
    ["jsy-selection__bar", 80],
    ["jsy-consent", 180],
  ]) {
    await bar.evaluate((el, kind) => {
      el.className = kind;
    }, name);
    const other = page.locator(`#bars .${name}`);
    assert.equal(await other.count(), 1);
    assert.ok((await room()) >= least, `Room for ${name}: ${await room()}`);
    await other.evaluate((el) => {
      el.className = "jsy-toolbar jsy-toolbar--sticky-end";
    });
  }
  await bar.evaluate((el) => {
    el.hidden = true;
  });
  assert.ok((await room()) < 24, "Without a bar it stands at the edge");
}
