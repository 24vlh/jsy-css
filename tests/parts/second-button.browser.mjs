import assert from "node:assert/strict";
import { completeOnly } from "../complete.mjs";
import { look, ownSample, show, sign } from "../paint.mjs";

// The button beside the main one. In light it is white with a pale line, in dark a soft field without a line.
const kinds = `<div class="jsy-cluster"><button type="button" class="jsy-button" data-kind="words">Details</button>
  <a class="jsy-button" data-kind="a link" href="#place">Details</a>
  <button type="button" class="jsy-button jsy-button--icon" data-kind="a sign alone" aria-label="Watch">${sign}</button>
  <span class="jsy-quantity"><button type="button" class="jsy-quantity__step" data-kind="one less">−</button>
  <input class="jsy-quantity__value" type="number" value="2" aria-label="Copies"></span></div>`;

const box = (style, more = "") =>
  `<section ${more} style="padding:24px;${style}">${kinds}</section>`;
// What it can stand on. The second value names the light or dark that the place has of its own, or says that
// the place gives its buttons a soft ground. The step of a quantity takes part in no such choice.
const grounds = {
  "the page": [kinds],
  "the ground of an app": [box("background:var(--jsy-color-surface-soft)")],
  "a coloured section": [
    box("background:var(--jsy-color-action-soft)", 'class="jsy" data-jsy-theme="teal"'),
  ],
  "a section with its own text colour": [
    box("--jsy-color-text:light-dark(#7b1fa2, #f0dcf7);color:var(--jsy-color-text)"),
  ],
  ...Object.fromEntries(
    ["success", "warning", "error"].map((tone) => [
      `a ${tone} message`,
      [
        `<div class="jsy-notice jsy-notice--${tone}"><div class="jsy-notice__content">${kinds}</div></div>`,
        "soft",
      ],
    ]),
  ),
  "a dark place": [
    box("background:var(--jsy-color-canvas)", 'class="jsy" data-jsy-appearance="dark"'),
    "dark",
  ],
  "a light place": [
    box("background:var(--jsy-color-canvas)", 'class="jsy" data-jsy-appearance="light"'),
    "light",
  ],
};

/** Somebody finds it by its line where it has one, and otherwise by its field. */
function recognised({ field, line, lined, words }, where) {
  if (lined) assert.ok(line >= 1.9, `${where}: the line has ${line.toFixed(2)} to 1`);
  else assert.ok(field >= 1.3, `${where}: no line, and the field has ${field.toFixed(2)} to 1`);
  assert.ok(words >= 4.5, `${where}: the words have ${words.toFixed(2)} to 1`);
}

async function standsOutEverywhere(page) {
  for (const appearance of ["light", "dark"])
    for (const [ground, [inner, own]] of Object.entries(grounds)) {
      await show(page, appearance, inner);
      for (const part of await page.locator("[data-kind]").all()) {
        const where = `${appearance}, on ${ground}, ${await part.getAttribute("data-kind")}`;
        const rest = await look(part);
        recognised(rest, where);
        const step = (await part.getAttribute("data-kind")) === "one less";
        const lined = (own === "soft" && step ? appearance : (own ?? appearance)) === "light";
        assert.equal(rest.lined, lined, `${where}: a line is for light`);
        await part.hover();
        const under = await look(part);
        recognised(under, `${where}, under the pointer`);
        assert.notEqual(under.paint, rest.paint, `${where}: the pointer changes nothing`);
        await page.mouse.down();
        const pressed = await look(part);
        await page.mouse.up();
        recognised(pressed, `${where}, pressed`);
        assert.notEqual(pressed.paint, under.paint, `${where}: a press changes nothing`);
        assert.deepEqual([under.size, pressed.size], [rest.size, rest.size], `${where}: its size`);
      }
    }
}

/** The line takes no room, and one that is off has none. */
async function keepsItsSize(page) {
  const inner = `<div class="jsy-cluster"><button type="button" class="jsy-button">Details</button>
    <button type="button" class="jsy-button jsy-button--quiet">Details</button>
    <button type="button" class="jsy-button" disabled>Details</button></div>`;
  for (const appearance of ["light", "dark", "contrast"]) {
    await show(page, appearance, inner);
    const parts = await page.locator("#place .jsy-button").all();
    const [second, quiet, off] = await Promise.all(parts.map(look));
    assert.deepEqual([quiet.size, off.size], [second.size, second.size], `${appearance}: the size`);
    if (appearance !== "contrast") assert.equal(off.lined, false, `${appearance}: off with a line`);
  }
}

/** One line stands between two joined buttons, also when one of them is off. */
async function sharesOneLine(page) {
  for (const [state, wanted] of [
    ["", { lined: true, end: false }],
    ["disabled", { lined: false, end: false }],
  ]) {
    await show(
      page,
      "light",
      `<div class="jsy-split-button"><button type="button" class="jsy-button" ${state}>Save</button>
      <button type="button" class="jsy-button jsy-button--icon" aria-label="More">${sign}</button></div>`,
    );
    const parts = await page.locator(".jsy-split-button > .jsy-button").all();
    const [{ lined, end }, second] = await Promise.all(parts.map(look));
    assert.deepEqual({ lined, end }, wanted, `joined, the first one ${state || "on"}`);
    assert.ok(second.start, `joined, the first one ${state || "on"}: no line between the two`);
  }
}

/** A question of the filter bar shows its answer, so it looks like the choice beside it. */
async function questionsLookLikeChoices(page) {
  for (const appearance of ["light", "dark", "contrast"]) {
    await show(
      page,
      appearance,
      `<form class="jsy-filter-bar"><div class="jsy-filter-bar__row">
      <div class="jsy-filter-bar__group"><button type="button" class="jsy-button">Area</button></div>
      <select class="jsy-select jsy-select--fit" aria-label="Order"><option>Newest first</option></select></div></form>`,
    );
    const question = page.locator(".jsy-filter-bar__group > .jsy-button");
    const choice = page.locator("#place select");
    assert.equal((await look(question)).paint, (await look(choice)).paint, `${appearance}: filter`);
  }
}

/** A browser leaves the field of a button out on paper, so there the line alone says what it is. */
async function printsItsLine(page) {
  await page.emulateMedia({ media: "print" });
  for (const appearance of ["light", "dark", "contrast"]) {
    await show(page, appearance, kinds);
    for (const part of await page.locator("[data-kind]").all()) {
      const { lined, line } = await look(part);
      assert.ok(lined && line >= 1.9, `${appearance}, on paper: the line has ${line.toFixed(2)}`);
    }
  }
  await page.emulateMedia({ media: "screen" });
}

/** One after the other. A trial can run each for itself, so the first fault does not hide the next. */
export const stages = [
  standsOutEverywhere,
  keepsItsSize,
  sharesOneLine,
  questionsLookLikeChoices,
  printsItsLine,
];

export default async function verifySecondButton(page, origin, scripts, chosen = stages) {
  if (!scripts) return;
  await page.emulateMedia({ reducedMotion: "reduce" });
  await completeOnly(page, origin, "example-buttons.html");
  await ownSample(page);
  for (const stage of chosen) await stage(page);
}
