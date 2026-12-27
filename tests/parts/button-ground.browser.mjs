import assert from "node:assert/strict";
import { completeOnly } from "../complete.mjs";
import { anywhere, button, every, hasItsStates, looks, place, recognised } from "../grounds.mjs";
import { look, ownSample, show } from "../paint.mjs";
import { outwards, picture, seen } from "../ring.mjs";
import { drawn, focused, until } from "../still.mjs";

/** White, black, and the greys on which the line or the ground of one of the two is hardest to see. */
const pictures = {
  white: "white",
  ...Object.fromEntries(["#cccccc", "#b5b5b5"].map((grey) => [grey, grey])),
  grey: "#808080",
  ...Object.fromEntries(["#6c6c6c", "#595959"].map((grey) => [grey, grey])),
  black: "black",
};
async function standsOnPictures(page) {
  for (const appearance of looks)
    for (const ground of anywhere)
      for (const [name, colour] of Object.entries(pictures)) {
        await show(page, appearance, place(ground, `background:${colour}`, button()));
        await hasItsStates(page, `${ground}, ${appearance}, on a ${name} picture`, true);
      }
}

/** On a picture nobody knows the next colour, so the focus shows a light and a dark ring. */
async function showsItsFocus(page) {
  for (const appearance of looks)
    for (const ground of anywhere)
      for (const [name, colour] of [
        ["white", "white"],
        ["black", "black"],
      ])
        for (const kind of ["", "jsy-button--primary", "jsy-button--negative"]) {
          await show(
            page,
            appearance,
            place(ground, `background:${colour}`, button("Go on", "", kind)),
          );
          const part = page.locator("#place .jsy-button");
          await drawn(page);
          const rest = await picture(page, part);
          await part.evaluate((el) => el.focus({ focusVisible: true, preventScroll: true }));
          await focused(part);
          await until(() => part.evaluate((el) => el.matches(":focus-visible")));
          await drawn(page);
          const where = `${ground}, ${appearance}, ${kind || "second"}, on a ${name} picture`;
          seen(await outwards(page, await picture(page, part), rest), where);
        }
}

/** Off, switched on and busy on the two hardest pictures. */
async function keepsItsOtherStates(page) {
  for (const appearance of looks)
    for (const ground of anywhere)
      for (const colour of ["white", "black"]) {
        const where = `${ground}, ${appearance}, on a ${colour} picture`;
        const inner = [
          button("Off", "disabled"),
          button("On", 'aria-pressed="true"'),
          button("Busy", 'aria-busy="true"'),
        ].join(" ");
        await show(page, appearance, place(ground, `background:${colour}`, inner));
        const [off, on, busy] = await Promise.all(
          (await page.locator("#place .jsy-button").all()).map(look),
        );
        assert.ok(off.words >= 3, `${where}, off: the words have ${off.words.toFixed(2)} to 1`);
        recognised(on, `${where}, on`);
        recognised(busy, `${where}, busy`);
      }
}

/** High contrast lets no picture through. Paper has no grounds, so a line says what the button is. */
async function followsTheSettings(page) {
  for (const ground of every) {
    await show(page, "contrast", place(ground, "background:black", button()));
    const part = page.locator("#place .jsy-button");
    const { line, lined, words } = await look(part);
    assert.ok(lined && line >= 7 && words >= 7, `${ground}, high contrast: ${line} and ${words}`);
  }
  await show(page, "contrast", place("glass", "background:white", button()));
  assert.ok((await look(page.locator("#place .jsy-button"))).solid, "glass, high contrast");
  await page.emulateMedia({ contrast: "more" });
  for (const appearance of looks) {
    await show(page, appearance, place("glass", "background:#808080", button()));
    assert.ok((await look(page.locator("#place .jsy-button"))).solid, `glass, ${appearance}, more`);
  }
  await page.emulateMedia({ contrast: "no-preference", media: "print" });
  for (const appearance of [...looks, "contrast"])
    for (const ground of every) {
      await show(page, appearance, place(ground, "", button()));
      const { line, lined } = await look(page.locator("#place .jsy-button"));
      const found = lined ? `its line has ${line.toFixed(2)} to 1` : "no line";
      assert.ok(lined && line >= 1.9, `${ground}, ${appearance}, on paper: ${found}`);
    }
  await page.emulateMedia({ media: "screen", forcedColors: "active" });
  await show(
    page,
    "light",
    `${button()}${every.map((ground) => place(ground, "", button())).join("")}`,
  );
  const paints = await Promise.all(
    (await page.locator("#place .jsy-button").all()).map(async (part) => (await look(part)).paint),
  );
  assert.equal(new Set(paints).size, 1, `forced colours: ${paints.join(" | ")}`);
  await page.emulateMedia({ forcedColors: "none" });
}

/** One after the other. A trial can run each for itself, so the first fault does not hide the next. */
export const stages = [standsOnPictures, showsItsFocus, keepsItsOtherStates, followsTheSettings];

// What lies behind the words of a button on a picture, in every setting and on paper. The coloured places and
// the parts that choose for themselves are in button-places.
export default async function verifyButtonGround(page, origin, scripts, chosen = stages) {
  if (!scripts) return;
  await page.emulateMedia({ reducedMotion: "reduce" });
  await completeOnly(page, origin, "example-buttons.html");
  await ownSample(page);
  for (const stage of chosen) await stage(page);
}
