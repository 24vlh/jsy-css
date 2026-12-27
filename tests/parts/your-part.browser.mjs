import assert from "node:assert/strict";
import { focused } from "../still.mjs";

// One button before, during and after its work. The application changes only words and one attribute.
export default async function (page, origin) {
  await page.goto(`${origin}/your-part.html`);
  const moments = page.locator("#sample .jsy-setting");
  assert.equal(await moments.count(), 4);
  const button = moments.nth(0).locator("button");
  const ring = () => button.evaluate((el) => getComputedStyle(el, "::before").content);
  const tall = () => button.evaluate((el) => el.getBoundingClientRect().height);
  const [before, plain] = [await tall(), await ring()];
  await button.focus();
  await button.evaluate((el) => {
    el.setAttribute("aria-busy", "true");
    el.textContent = "Saving";
  });
  assert.equal(plain, "none");
  assert.notEqual(await ring(), "none", "A ring turns while it works");
  await focused(button);
  assert.equal(await tall(), before, "The row does not jump");
  await button.evaluate((el) => el.removeAttribute("aria-busy"));
  assert.equal(await ring(), "none", "The ring goes with the answer");

  // The result stands in words in the same row as the button that goes on.
  for (const [i, words, sign] of [
    [2, /did not answer. Your text is still here/, ".jsy-status--negative"],
    [3, /Saved at/, ".jsy-status--positive"],
  ]) {
    const row = moments.nth(i);
    assert.match(await row.locator(sign).innerText(), words);
    assert.ok(await row.locator(".jsy-setting__control > *").isVisible());
  }
}
