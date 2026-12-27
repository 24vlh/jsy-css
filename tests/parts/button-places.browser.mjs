import assert from "node:assert/strict";
import { completeOnly } from "../complete.mjs";
import { anywhere, button, every, hasItsStates, looks, place } from "../grounds.mjs";
import { look, ownSample, show, sign } from "../paint.mjs";

/** Every coloured ground of the library, and the shade of a scene on the two hardest pictures. */
const colours = {
  "the page": "background:var(--jsy-color-canvas)",
  "the ground of an app": "background:var(--jsy-color-surface-soft)",
  ...Object.fromEntries(
    ["info", "positive", "warning", "negative"].map((name) => [
      `the colour ${name}`,
      `background:var(--jsy-color-${name}-soft)`,
    ]),
  ),
  ...Object.fromEntries(
    ["rust", "blue", "green", "teal", "indigo", "violet", "slate"].map((name) => [
      `the colour ${name}`,
      `background:color-mix(in srgb, var(--jsy-theme-action) 16%, var(--jsy-color-canvas))|${name}`,
    ]),
  ),
};
const shades = {
  dark: "color-scheme:dark;background:rgb(0 0 0 / 74%)",
  light: "color-scheme:light;background:rgb(255 255 255 / 84%)",
};

async function standsOnColours(page) {
  for (const appearance of looks)
    for (const ground of every) {
      for (const [name, value] of Object.entries(colours)) {
        const [style, theme] = value.split("|");
        const inner = place(ground, style, button());
        const themed = theme ? `<div class="jsy" data-jsy-theme="${theme}">${inner}</div>` : inner;
        await show(page, appearance, themed);
        await hasItsStates(page, `${ground}, ${appearance}, on ${name}`);
      }
      for (const [picture, below] of [
        ["white", "white"],
        ["black", "black"],
      ]) {
        const inner = `<div style="background:${below}">${place(ground, `${shades[appearance]};color:var(--jsy-color-text)`, button())}</div>`;
        await show(page, "light", inner);
        await hasItsStates(page, `${ground}, on the ${appearance} shade of a ${picture} picture`);
      }
    }
}

/** One class on the place says the same as one on each button. Weight and colour stay what they are. */
async function worksOnThePlaceAndTheButton(page) {
  const weights = ["", "--primary", "--primary jsy-button--neutral", "--quiet", "--negative"];
  const row = (more = "") =>
    weights
      .map((kind) => button("Go on", "", `${kind ? `jsy-button${kind}` : ""} ${more}`))
      .join(" ");
  const paints = async (inner) => {
    await show(page, "light", inner);
    return Promise.all(
      (await page.locator("#place .jsy-button").all()).map(
        async (part) => (await look(part)).paint,
      ),
    );
  };
  const plain = await paints(row());
  const sets = [];
  for (const ground of every) {
    const around = await paints(place(ground, "", row()));
    assert.deepEqual(
      await paints(row(`jsy-buttons-${ground}`)),
      around,
      `${ground}: on the button`,
    );
    assert.deepEqual(around.slice(1), plain.slice(1), `${ground}: another weight changed`);
    sets.push(around[0]);
  }
  await show(page, "dark", every.map((ground) => place(ground, "", button())).join(""));
  const dark = await Promise.all(
    (await page.locator("#place .jsy-button").all()).map(async (part) => (await look(part)).paint),
  );
  // A rim belongs to a field, so a button without one has none, whatever lies around it.
  for (const ground of anywhere) {
    const bare = ["", " jsy-button--negative"].map((more) =>
      button("Go on", "", `jsy-button--quiet${more}`),
    );
    await show(page, "light", place(ground, "", bare.join(" ")));
    for (const part of await page.locator("#place .jsy-button").all())
      assert.doesNotMatch(
        await part.evaluate((el) => getComputedStyle(el).boxShadow),
        /[1-9]\d*px/,
        `${ground}: a rim around a quiet button`,
      );
  }
  assert.equal(new Set(dark).size, every.length, "two choices look the same in dark");
  assert.equal(new Set(sets).size, every.length, "two choices look the same in light");
}

/** A part that puts a button on a colour takes a soft ground by itself, and somebody can choose another. */
async function partsChooseForThemselves(page) {
  const parts = {
    "a scene": (more) =>
      `<section class="jsy-scene jsy-scene--light ${more}"><div class="jsy-scene__content">${button()}</div></section>`,
    "a coloured invitation": (more) =>
      `<section class="jsy-invitation jsy-invitation--accent ${more}">${button()}</section>`,
    "a message": (more) => `<div class="jsy-notice ${more}">${button()}</div>`,
  };
  const paint = async (inner) => {
    await show(page, "light", inner);
    return (await look(page.locator("#place .jsy-button"))).paint;
  };
  const ordinary = await paint(button());
  const wanted = {};
  for (const ground of every) wanted[ground] = await paint(place(ground, "", button()));
  for (const [name, part] of Object.entries(parts)) {
    assert.equal(await paint(part("")), wanted.soft, `${name}: it takes no soft ground`);
    for (const ground of every)
      assert.equal(
        await paint(part(`jsy-buttons-${ground}`)),
        wanted[ground],
        `${name}, ${ground}`,
      );
  }
  const plate = `<section class="jsy-scene jsy-scene--plate"><div class="jsy-scene__content">${button()}</div></section>`;
  assert.equal(await paint(plate), ordinary, "a sheet on a picture is a page of its own");
  // What opens from there lies above the place.
  for (const inner of [
    `<div class="jsy-popover" popover="manual">${button()}</div>`,
    `<dialog class="jsy-dialog">${button()}</dialog>`,
  ]) {
    await show(page, "light", place("line", "", inner));
    await page.evaluate(() => {
      document.querySelector("#place [popover]")?.showPopover();
      document.querySelector("#place dialog")?.showModal();
    });
    assert.equal(
      await page.locator("#place .jsy-button").evaluate(async (el) => {
        await Promise.all(document.getAnimations().map((move) => move.finished));
        const { backgroundColor, borderTopColor, fontWeight } = getComputedStyle(el);
        return [backgroundColor, borderTopColor, fontWeight].join(", ");
      }),
      ordinary,
      `${inner.slice(1, 7)}: it did not begin anew`,
    );
  }
}

/** One line stands between two joined buttons. */
async function sharesOneLine(page) {
  for (const appearance of looks)
    for (const ground of every) {
      const pair = `<div class="jsy-split-button">${button("Save")}${button(sign, 'aria-label="More"', "jsy-button--icon")}</div>`;
      await show(page, appearance, place(ground, "background:var(--jsy-color-canvas)", pair));
      const [first, second] = await Promise.all(
        (await page.locator("#place .jsy-button").all()).map(look),
      );
      assert.deepEqual(
        [first.end, second.start],
        [false, true],
        `${ground}, ${appearance}: joined`,
      );
    }
}

/** One after the other. A trial can run each for itself, so the first fault does not hide the next. */
export const stages = [
  standsOnColours,
  worksOnThePlaceAndTheButton,
  partsChooseForThemselves,
  sharesOneLine,
];

// What lies behind the words of a button on a colour, and who chooses it: a class on the button, one on the
// place around it, or a part of the library by itself.
export default async function verifyButtonPlaces(page, origin, scripts, chosen = stages) {
  if (!scripts) return;
  await page.emulateMedia({ reducedMotion: "reduce" });
  await completeOnly(page, origin, "example-buttons.html");
  await ownSample(page);
  for (const stage of chosen) await stage(page);
}
