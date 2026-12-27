import assert from "node:assert/strict";
import { each, fits, focused, held } from "../still.mjs";

const address = ["ines", "harbour.example"].join("@");

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/short-forms.html`);
  const box = page.locator("#sample .jsy-short-form");
  const field = box.getByRole("textbox", { name: "Email address" });
  const button = box.getByRole("button", { name: "Subscribe" });
  const answers = box.locator(".jsy-short-form__answer");
  const preview = page.locator("#sample select");
  assert.ok(await field.isVisible());
  for (const answer of await each(answers)) await answer.waitFor({ state: "hidden" });
  if (!scripts) {
    await preview.waitFor({ state: "hidden" });
    await button.click();
    await focused(field);
    return;
  }
  const error = box.locator(".jsy-field__error");
  const height = () => box.evaluate((el) => el.getBoundingClientRect().height);
  const before = await height();
  await button.click();
  assert.match(await error.textContent(), /Fill in/);
  await box.locator(".jsy-short-form__note").waitFor({ state: "hidden" });
  await field.fill("ines");
  assert.ok(await error.isHidden(), "The complaint goes as soon as somebody types");
  await field.press("Enter");
  assert.equal(await field.getAttribute("aria-invalid"), "true");
  assert.match(await error.textContent(), /email address/);

  await preview.selectOption("failed");
  await field.fill(address);
  await held(page, async () => {
    await button.click();
    assert.equal(await button.getAttribute("aria-busy"), "true");
  });
  await error.waitFor();
  assert.match(await error.textContent(), /still here/);
  assert.equal(await field.inputValue(), address);

  for (const [state, words] of [
    ["sent", address],
    ["already", "You already get the letter"],
    ["done", "You are on the list"],
  ]) {
    await preview.selectOption(state);
    await button.click();
    const answer = box.locator(`[data-answer="${state}"]`);
    await answer.waitFor();
    assert.ok((await answer.textContent()).includes(words));
    await focused(answer);
    await field.waitFor({ state: "hidden" });
    assert.ok(Math.abs((await height()) - before) < 2, "Nothing below the form moves");
  }
  await preview.selectOption("sent");
  await button.click();
  await box.locator("[data-answer=sent]").waitFor();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await focused(field);

  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(`${origin}/example-short-forms.html?scale=200`);
  await fits(page, "Fits a phone with large text");
}
