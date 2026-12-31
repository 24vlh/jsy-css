import assert from "node:assert/strict";
import { completeOnly } from "../complete.mjs";
import { outwards, picture } from "../ring.mjs";
import { drawn, focused, until } from "../still.mjs";

// A part that the browser draws only near the window clips what leaves it. The focus of a control that fills
// the part lies outside of it on every side, and somebody without a pointer still has to see it.
const control =
  '<button type="button" class="jsy-button" data-edge style="inline-size:100%">Go through</button>';
const many = (count, one) => Array.from({ length: count }, (_, i) => one(i)).join("");
const parts = {
  "a late section": `<section class="jsy-defer">${control}</section>`,
  "a line of a long log": `<div class="jsy-log" style="--jsy-log-height:12em">${many(
    110,
    (i) =>
      `<div class="jsy-log__entry" style="display:block">${i === 4 ? control : `Line ${i}`}</div>`,
  )}</div>`,
  "a comment in a long list": `<section class="jsy-comments"><ol class="jsy-comments__list">${many(
    22,
    (i) => `<li>${i === 1 ? control : `Comment ${i}`}</li>`,
  )}</ol></section>`,
  "a picture in a strip": `<ul class="jsy-strip" style="--jsy-strip-item:12rem">${many(
    6,
    (i) => `<li>${i === 1 ? control : "Picture"}</li>`,
  )}</ul>`,
  "a picture in a library": `<ul class="jsy-tiles"><li class="jsy-tile">${control}</li></ul>`,
  "a filled button in a library": `<ul class="jsy-tiles"><li class="jsy-tile">${control.replace("jsy-button", "jsy-button jsy-button--primary")}</li></ul>`,
  "a box in a library":
    '<ul class="jsy-tiles"><li class="jsy-tile"><a class="jsy-tile__open" href="#place"><span class="jsy-tile__frame"><span class="jsy-media"></span><span class="jsy-tile__name">Pier</span></span></a><label class="jsy-tile__select"><input type="checkbox" class="jsy-checkbox" aria-label="Choose Pier" data-edge></label></li></ul>',
};
const drawing = (el) => {
  const { contain, contentVisibility } = getComputedStyle(el.closest(".jsy-tile"));
  return `${contentVisibility}, ${contain}`;
};

export default async function verifyLateDrawing(page, origin, scripts) {
  if (!scripts) return;
  await page.emulateMedia({ reducedMotion: "reduce" });
  await completeOnly(page, origin, "example-buttons.html");
  const cut = [];
  for (const [name, inner] of Object.entries(parts)) {
    await page.evaluate((inner) => {
      const root = document.querySelector("#sample");
      root.innerHTML = `<a class="jsy-link" href="#place">Before</a><div id="place" style="padding:24px">${inner}</div>`;
    }, inner);
    const part = page.locator("[data-edge]");
    // The part has to be one that is drawn late, or this asks nothing.
    assert.equal(
      await part.evaluate((el) => {
        const late = el.closest(".jsy-defer, .jsy-log__entry, li");
        return getComputedStyle(late).contentVisibility;
      }),
      "auto",
      name,
    );
    await part.evaluate((el) => el.scrollIntoView({ block: "center", inline: "center" }));
    await drawn(page);
    const rest = await picture(page, part);
    // The link and the box of a tile. Safari lays out every tile of a list again when one of them is drawn in another way.
    const link = page.locator("#place .jsy-tile__open");
    const own = (await link.count()) > 0;
    const before = own && (await part.evaluate(drawing));
    if (own) {
      await link.evaluate((el) => el.focus({ focusVisible: true, preventScroll: true }));
      await until(() => link.evaluate((el) => el.matches(":focus-visible")));
      if ((await link.evaluate(drawing)) !== before)
        cut.push(`${name}: the focus of the link changes how the tile is drawn`);
    }
    await part.evaluate((el) => el.focus({ focusVisible: true, preventScroll: true }));
    await focused(part);
    await until(() => part.evaluate((el) => el.matches(":focus-visible")));
    await drawn(page);
    if (own && (await part.evaluate(drawing)) !== before)
      cut.push(`${name}: the focus of the box changes how the tile is drawn`);
    const sides = await outwards(page, await picture(page, part), rest);
    if (Object.values(sides).some((count) => count < 2))
      cut.push(`${name}: the focus can't be seen, ${JSON.stringify(sides)}`);
  }
  assert.equal(cut.length, 0, cut.join("\n"));
}
