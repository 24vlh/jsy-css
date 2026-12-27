import assert from "node:assert/strict";
import { hidden, until } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/own-theme.html`);
  const box = page.locator("#own-theme");
  const suggest = box.getByRole("button", { name: "Suggest the dark one" });
  if (!scripts) {
    await hidden(box.locator("button", { hasText: "Suggest the dark one" }));
    return;
  }
  const status = box.locator("output");
  assert.equal(await status.textContent(), "All four checks pass");
  // Yellow on white is the classic mistake.
  await box.getByLabel("Colour on light").fill("#ffd400");
  assert.match(await box.locator('[data-check="link-light"]').textContent(), /at least 4\.5/);
  assert.equal(await status.textContent(), "1 of 4 checks fail");
  await box.getByLabel("Colour on light").fill("#0b6e4f");
  await box.getByLabel("Colour on dark").fill("#0b6e4f");
  assert.notEqual(await status.textContent(), "All four checks pass");
  await suggest.click();
  assert.equal(await status.textContent(), "All four checks pass");
  const dark = await box.getByLabel("Colour on dark").inputValue();
  assert.match(await box.locator("code").textContent(), new RegExp(`#0b6e4f, ${dark}`));
  const wanted = [1, 3, 5].map((at) => Number.parseInt(dark.slice(at, at + 2), 16));
  // The button takes its new colour in a short transition.
  await until(() =>
    page.evaluate(
      (colour) =>
        getComputedStyle(
          document.querySelector('#own-theme [data-jsy-appearance="dark"] .jsy-button'),
        ).backgroundColor === colour,
      `rgb(${wanted.join(", ")})`,
    ),
  );
}
