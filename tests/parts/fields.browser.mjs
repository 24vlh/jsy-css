import assert from "node:assert/strict";
import { plays } from "../browser.mjs";
import { drawn, fits, focused, until } from "../still.mjs";

const slow = (el) => getComputedStyle(el).transitionDuration;

// A press takes the focus from a field. Its message waits until the press is over, or the button would
// move away and the press would be lost.
async function checkPress(page, origin) {
  const context = await page.context().browser().newContext({ hasTouch: true });
  const tab = await context.newPage();
  const kinds = plays("fields, a finger that rests on a button") ? ["mouse", "touch"] : ["mouse"];
  const finger = kinds.includes("touch") && (await context.newCDPSession(tab));
  const touch = (type, touchPoints) =>
    finger.send("Input.dispatchTouchEvent", { type, touchPoints });
  const look = () =>
    tab.evaluate(() => ({
      place: document.querySelector("#press").getBoundingClientRect().top,
      shown: document
        .querySelector(".jsy-field__error")
        .checkVisibility({ visibilityProperty: true }),
      presses: window.presses,
    }));
  for (const motion of ["no-preference", "reduce"])
    for (const kind of kinds)
      for (const [first, then] of [
        ["", "ines"],
        ["ines", "ines at home"],
      ]) {
        const about = `${kind}, ${first || "empty"}, ${motion}`;
        await tab.emulateMedia({ reducedMotion: motion });
        await tab.goto(`${origin}/fields.html`);
        await tab.evaluate(() => {
          document.body.innerHTML = `<form class="jsy jsy-stack" novalidate>
            <div class="jsy-field jsy-field--validate">
              <input class="jsy-text-input" id="word" aria-label="Words">
              <span class="jsy-field__error">Write two words.</span>
            </div>
            <div><button type="button" class="jsy-button" id="press">Send</button></div>
          </form>`;
          window.presses = 0;
          const word = document.querySelector("#word");
          document.querySelector("#press").addEventListener("click", () => window.presses++);
          word.addEventListener("change", () => {
            word.setAttribute("aria-invalid", String(!word.value.includes(" ")));
          });
        });
        const word = tab.locator("#word");
        if (first) {
          await word.fill(first);
          await word.press("Tab");
          assert.ok((await look()).shown, "With the keyboard the message comes at once");
        }
        await word.fill(then);
        const before = await look();
        assert.equal(before.shown, Boolean(first), about);
        const box = await tab.locator("#press").boundingBox();
        // The upper edge is the first part that would move away.
        const at = { x: box.x + box.width / 2, y: box.y + 3 };
        if (kind === "mouse") {
          await tab.mouse.move(at.x, at.y);
          await tab.mouse.down();
        } else await touch("touchStart", [at]);
        await drawn(tab);
        assert.deepEqual(await look(), before, `Nothing moves during the press: ${about}`);
        if (kind === "mouse") await tab.mouse.up();
        else await touch("touchEnd", []);
        // A browser shows a tap as pressed for a moment after the finger has left. Then it follows at once,
        // without a movement of its own.
        const after = await until(look, ({ shown }) => shown !== before.shown, about);
        assert.equal(await tab.locator(".jsy-field__error").evaluate(slow), "0s", about);
        assert.equal(after.presses, 1, `The press arrives: ${about}`);
        assert.equal(after.shown, !first, `The message follows at once: ${about}`);
        assert.notEqual(after.place, before.place, about);
      }
  await context.close();
}

export default async function (page, origin, scripts) {
  if (scripts) await checkPress(page, origin);
  await page.goto(`${origin}/fields.html`);
  // One edge goes round the field and its unit, and a click on the unit reaches the field.
  const limit = page.locator("#download-limit");
  await page.locator(".jsy-field__suffix", { hasText: "Mbps" }).click();
  await focused(limit);
  assert.equal(await page.getByRole("spinbutton", { name: "Download limit Mbps" }).count(), 1);
  const frame = page.locator(".jsy-field__group").filter({ has: limit });
  assert.notEqual(await frame.evaluate((el) => getComputedStyle(el).outlineStyle), "none");
  assert.equal(await limit.evaluate((el) => getComputedStyle(el).borderTopWidth), "0px");

  // A new form opens without errors. They come after somebody has left the field.
  await page.goto(`${origin}/fields.html`);
  const batch = page.locator("#batch-size");
  const help = page.locator("#batch-help");
  await help.waitFor({ state: "hidden" });
  await batch.fill("12");
  assert.ok(await help.isHidden(), "No error while somebody types");
  await page.keyboard.press("Tab");
  await help.waitFor();
  const latitude = page.getByLabel("Latitude");
  await latitude.fill("120");
  await page.keyboard.press("Tab");
  await page.locator("#position-error").waitFor();
  assert.equal(await page.getByRole("group", { name: "Position of the station" }).count(), 1);
  assert.equal(await page.locator("#new-password-errors li:visible").count(), 2);

  // Notes grow with their text and stop at half the window.
  const notes = page.locator("#observation");
  const before = (await notes.boundingBox()).height;
  await notes.fill("line\n".repeat(9));
  assert.ok((await notes.boundingBox()).height > before + 60);
  await notes.fill("line\n".repeat(90));
  assert.ok((await notes.boundingBox()).height <= 452);

  const clear = page.locator("[data-clear-field]");
  const form = page.locator("#sample form");
  const list = form.locator("[data-errors]");
  if (scripts) {
    const search = page.locator("#report-search");
    assert.ok(await clear.isHidden(), "Nothing to clear in an empty field");
    await search.fill("quay");
    await clear.click();
    assert.equal(await search.inputValue(), "");
    await focused(search);
    await clear.waitFor({ state: "hidden" });

    const count = page.locator("[data-count]");
    await notes.fill("a".repeat(150));
    assert.equal(await count.textContent(), "150 of 160");
    await notes.fill("a".repeat(172));
    assert.equal(await count.textContent(), "12 too many");
    assert.equal(await notes.getAttribute("aria-invalid"), "true");
    assert.equal((await notes.inputValue()).length, 172, "A pasted text is never cut");
    await page.locator("output", { hasText: "12 too many" }).waitFor({ state: "attached" });

    await form.locator("#report-title").fill("");
    await form.getByRole("button", { name: "Check settings" }).click();
    await focused(list);
    assert.deepEqual(await list.getByRole("link").allTextContents(), [
      "Report name: Enter a name for the report.",
      "Reading limit: Enter a number between 1 and 24.",
    ]);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await focused(form.locator("#threshold"));
    await form.locator("#threshold").fill("12");
    await form.locator("#limit-error").waitFor({ state: "hidden" });
    await form.locator("#report-title").fill("Weekly readings");
    await form.getByRole("button", { name: "Check settings" }).click();
    await list.waitFor({ state: "hidden" });
    assert.match(await form.locator("output").textContent(), /can be saved/);
    await form.getByRole("button", { name: "Restore defaults" }).click();
    assert.ok(await form.locator("#limit-error").isVisible());
  } else {
    await clear.waitFor({ state: "hidden" });
    await list.waitFor({ state: "hidden" });
  }

  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(`${origin}/fields.html?scale=200`);
  await fits(page);
}
