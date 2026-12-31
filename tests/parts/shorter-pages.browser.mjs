import assert from "node:assert/strict";
import { completeOnly } from "../complete.mjs";
import { drawn } from "../still.mjs";

const rows = '<div id="long" style="block-size: 3000px"></div><p>Pier</p>';
const pages = {
  menu: [
    ".jsy-shell__sidebar",
    `<div class="jsy-shell jsy-shell--page"><header class="jsy-shell__header"><strong>Harbour</strong></header><div class="jsy-shell__body"><div class="jsy-shell__sidebar"><nav class="jsy-navigation" aria-label="Views"><a class="jsy-navigation__item" href="#a">Piers</a></nav></div><main class="jsy-shell__content"><div style="block-size: 400px"></div>${rows}</main></div></div>`,
  ],
  "side panel": [
    ".jsy-side-panel",
    `<div class="jsy-panel-layout"><div class="jsy-panel-layout__panes"><section class="jsy-panel-layout__list" aria-label="Piers"><div style="block-size: 400px"></div>${rows}</section><aside class="jsy-side-panel" aria-label="Details"><div class="jsy-side-panel__body"><p>Pier</p></div></aside></div></div>`,
  ],
};

/** What stands beside the content is as high as it, stays in view, and gives the room back when the content gets shorter. */
export default async function (page, origin, scripts = true) {
  // The styles alone decide this, and only a script makes a page shorter.
  if (!scripts) return;
  await completeOnly(page, origin, "example-table-selection.html");
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const [name, [part, markup]] of Object.entries(pages)) {
    await page.evaluate((html) => {
      document.body.className = "jsy";
      document.body.style.margin = "0";
      document.body.innerHTML = html;
    }, markup);
    await drawn(page);
    const heights = () =>
      page.evaluate((part) => {
        const beside = document.querySelector(part);
        const high = (el) => Math.round(el.getBoundingClientRect().height);
        return [
          high(document.body.firstElementChild),
          high(beside),
          high(beside.parentElement),
          Math.round(beside.getBoundingClientRect().top),
        ];
      }, part);
    await page.evaluate(() => scrollTo({ top: 1200, behavior: "instant" }));
    const [, long, , top] = await heights();
    assert.equal(long, 900, `Beside a long page the ${name} is as high as the window`);
    assert.equal(top, 0, `The ${name} stays in view`);
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await page.evaluate(() => document.querySelector("#long").remove());
    await drawn(page);
    const [now, high, row] = await heights();
    // The same page, laid out as if it had never been longer.
    await page.evaluate(() => {
      const root = document.body.firstElementChild;
      root.replaceWith(root.cloneNode(true));
    });
    await drawn(page);
    const [anew] = await heights();
    assert.equal(now, anew, `The ${name} keeps the page ${now} pixels high instead of ${anew}`);
    assert.equal(high, row, `The ${name} is ${high} pixels high beside ${row}`);
  }
}
