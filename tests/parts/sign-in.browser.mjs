import assert from "node:assert/strict";
import { fits, focused, held } from "../still.mjs";

const address = ["ines", "harbour.example"].join("@");

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/sign-in.html`);
  const root = page.locator("#sample .jsy-sign-in");
  const button = root.getByRole("button", { name: "Sign in", exact: true });
  const mail = root.getByRole("textbox", { name: "Email address" });
  const word = root.locator("#sign-in-word");
  const passkey = root.locator("[data-passkey]");
  assert.ok(await mail.isVisible());
  assert.ok(await word.isVisible());
  await root.locator("[data-step=code]").waitFor({ state: "hidden" });
  if (!scripts) {
    assert.ok(await passkey.isHidden(), "No button that cannot work");
    assert.equal(await mail.getAttribute("autocomplete"), "username webauthn");
    return;
  }
  const preview = page.locator("#sample [data-preview] select");
  const problem = root.locator("[data-problem]");

  await mail.fill(address);
  await word.fill("four quiet boats");
  await preview.selectOption("wrong");
  await word.press("Enter");
  await problem.waitFor();
  await focused(problem);
  assert.match(await problem.textContent(), /do not belong together/);
  assert.equal(await mail.inputValue(), address, "Nothing has to be typed twice");
  await preview.selectOption("many");
  await button.click();
  await problem.getByText("five minutes").waitFor();

  // The passkey waits, can be stopped, may be unknown and can be missing.
  await preview.selectOption("passkey");
  await held(page, async () => {
    await passkey.click();
    assert.equal(await passkey.getAttribute("aria-busy"), "true");
    assert.match(await passkey.textContent(), /Waiting for your device/);
    await root.getByRole("button", { name: "Stop waiting" }).click();
  });
  assert.match(await problem.textContent(), /Nothing was sent/);
  await focused(passkey);
  await preview.selectOption("unknown");
  await passkey.click();
  await problem.getByText("no longer works").waitFor();
  await preview.selectOption("missing");
  await passkey.waitFor({ state: "hidden" });
  assert.match(await problem.textContent(), /No passkeys/);

  // The code accepts a paste with a space. A wrong one is marked for typing over it.
  await preview.selectOption("right");
  await button.click();
  const code = root.locator("#sign-in-code");
  await code.waitFor();
  await focused(root.locator("[data-step=code] h3"));
  // The styles say how long a code is, also when they arrive after the script has started.
  await code.evaluate((el) => el.style.setProperty("--jsy-code-length", "4"));
  await code.pressSequentially("1357");
  await root.getByText("That is not the code").waitFor();
  await code.evaluate((el) => el.style.removeProperty("--jsy-code-length"));
  await focused(code);
  await code.pressSequentially("135790");
  await root.getByText("That is not the code").waitFor();
  await focused(code);
  const shape = await code.evaluate((el) => {
    const frame = el.parentElement.getBoundingClientRect();
    return { moved: el.scrollLeft, marked: el.selectionEnd - el.selectionStart, wide: frame.width };
  });
  assert.equal(shape.moved, 0, "Six numbers fit their places");
  assert.equal(shape.marked, 6);
  await page.evaluate(() => navigator.clipboard.writeText("246 810"));
  await page.keyboard.press("Control+V");
  await root.getByRole("heading", { name: "Good morning" }).waitFor();
  await root.getByRole("button", { name: "Sign out" }).click();
  await focused(root.locator("#sign-in-heading"));

  // The rules of a new password.
  const form = page.locator("[data-new-word]");
  const met = form.locator('[data-jsy-rule="met"]');
  const field = form.locator("#new-word");
  await form.getByRole("button", { name: "Save the password" }).click();
  assert.equal(await form.locator('[data-jsy-rule="open"]').count(), 3);
  await focused(field);
  await field.fill("Ines and the boats");
  assert.equal(await met.count(), 2);
  await field.fill("four quiet boats");
  assert.equal(await met.count(), 3);
  await form.getByRole("button", { name: "Show password" }).click();
  assert.equal(await field.getAttribute("type"), "text");
  await field.press("Enter");
  assert.ok(await form.getByText("Saved").isVisible());
  assert.equal(await field.getAttribute("type"), "password");

  await page.setViewportSize({ width: 360, height: 800 });
  for (const query of ["", "?scale=200"]) {
    await page.goto(`${origin}/example-sign-in.html${query}`);
    await root.locator("[data-step]").evaluateAll((steps) => {
      for (const step of steps) step.hidden = false;
    });
    await fits(page, `Fits a phone ${query}`);
  }
}
