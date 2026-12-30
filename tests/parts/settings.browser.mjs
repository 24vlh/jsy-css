import assert from "node:assert/strict";
import { rewritten } from "../rewritten.mjs";
import { drawn, fits, focused, held, until } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/settings.html`);
  const form = page.locator("#sample form");
  const bar = form.locator("[data-save-bar]");
  const offline = form.getByRole("switch", { name: "Keep readings while offline" });
  // The row is one big target, and the switch has a short name with its explanation.
  assert.equal(await offline.getAttribute("aria-describedby"), "offline-hint");
  await form.getByText("The station holds up to seven days", { exact: false }).click();
  assert.equal(await offline.isChecked(), false);
  assert.ok(await bar.isVisible());
  assert.ok(await form.getByRole("switch", { name: "Send to the live map" }).isDisabled());

  // Every row fits on a narrow phone with large text, and no control leaves its row.
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(`${origin}/settings.html?scale=200`);
  await fits(page);
  const outside = await page.locator(".jsy-setting").evaluateAll((rows) =>
    rows.flatMap((row) => {
      const edge = row.getBoundingClientRect();
      return Array.from(row.querySelectorAll("input, select, a, button, span"), (el) => {
        const box = el.getBoundingClientRect();
        if (!box.width) return "";
        return box.left < edge.left - 1 || box.right > edge.right + 1 ? el.outerHTML : "";
      }).filter(Boolean);
    }),
  );
  assert.deepEqual(outside, []);

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${origin}/settings.html`);
  if (!scripts) {
    assert.ok(await bar.getByRole("button", { name: "Save changes" }).isVisible());
    return;
  }
  const words = bar.locator("[data-changes]");
  const status = form.locator("output");
  assert.ok(await bar.isHidden(), "Nothing to save at the start");
  await offline.press("Space");
  assert.equal(await words.textContent(), "1 change not saved");
  await form.getByLabel("Reporting interval").selectOption("Every hour");
  assert.equal(await words.textContent(), "2 changes not saved");
  // Taking a change back by hand counts too.
  await offline.press("Space");
  assert.equal(await words.textContent(), "1 change not saved");
  await bar.getByRole("button", { name: "Discard" }).press("Enter");
  await bar.waitFor({ state: "hidden" });
  assert.equal(await form.getByLabel("Reporting interval").inputValue(), "Every 15 minutes");
  await focused(form);
  assert.equal(await status.textContent(), "Changes discarded");

  await form.getByLabel("Warn above").fill("3.1");
  const save = bar.locator("[type=submit]");
  await held(page, async () => {
    await save.press("Enter");
    assert.equal(await save.getAttribute("aria-busy"), "true");
  });
  await bar.waitFor({ state: "hidden" });
  assert.equal(await status.textContent(), "All changes saved");
  assert.equal(await form.getByLabel("Warn above").inputValue(), "3.1");
  await focused(form);

  // What somebody changes during a save is not saved with it, and the bar says so.
  await offline.press("Space");
  await held(page, async () => {
    await save.press("Enter");
    await form.getByLabel("Warn above").fill("4");
  });
  await page.locator('[data-save-bar] [type=submit]:not([aria-busy="true"])').waitFor();
  assert.ok(await bar.isVisible());
  assert.equal(await words.textContent(), "1 change not saved");
  await bar.getByRole("button", { name: "Discard" }).press("Enter");
  await bar.waitFor({ state: "hidden" });
  assert.equal(await form.getByLabel("Warn above").inputValue(), "3.1");

  // A select whose HTML names no choice shows its first one. Taking a change back returns to it.
  await rewritten(page, `${origin}/example-settings.html`, (html) =>
    html.replace(" selected>", ">"),
  );
  const interval = form.getByLabel("Reporting interval");
  const first = await interval.inputValue();
  await interval.selectOption({ index: 2 });
  assert.equal(await words.textContent(), "1 change not saved");
  await interval.selectOption(first);
  await bar.waitFor({ state: "hidden" });

  // Two round buttons change together, and that is one setting.
  await page.goto(`${origin}/example-settings.html`);
  await page.evaluate(() => {
    document
      .querySelector("[data-save-bar]")
      .insertAdjacentHTML(
        "beforebegin",
        '<label><input type="radio" name="unit" value="m" checked>Metres</label><label><input type="radio" name="unit" value="ft">Feet</label>',
      );
    // The script of the page reads its controls once, at the start.
    const script = document.querySelector('script[src*="settings"]');
    script.replaceWith(Object.assign(document.createElement("script"), { src: script.src }));
  });
  await page.getByRole("radio", { name: "Feet" }).press("Space");
  await bar.waitFor();
  await until(() => words.textContent(), "1 change not saved");

  // The reason of a refusal stands in its row and waits until the value is refused.
  await page.goto(`${origin}/settings.html`);
  const reason = page.locator("#warn-error");
  const hidden = (el) => getComputedStyle(el).visibility === "hidden";
  assert.ok(await reason.evaluate(hidden));
  await form.getByLabel("Warn above").fill("12");
  await page.keyboard.press("Tab");
  await until(() => reason.evaluate(hidden), false, "The row says why");

  // The bar stays at the bottom of the window and never covers the focused control.
  await page.setViewportSize({ width: 700, height: 500 });
  await offline.press("Space");
  await bar.waitFor();
  await page.locator("#sample").evaluate((el) => el.scrollIntoView({ block: "start" }));
  await form.getByLabel("Reporting interval").focus();
  for (let step = 0; step < 4; step++) {
    await page.keyboard.press("Tab");
    await drawn(page);
    const clear = await page.evaluate(() => {
      const box = document.activeElement.getBoundingClientRect();
      const edge = document.querySelector("[data-save-bar]").getBoundingClientRect();
      const inside = document.activeElement.closest("[data-save-bar]");
      return inside || box.bottom <= edge.top || box.top >= edge.bottom;
    });
    assert.ok(clear, `Tab ${step + 1} went under the bar`);
  }

  // One change succeeds. The other goes back and says why.
  await page.setViewportSize({ width: 1280, height: 900 });
  const guest = page.getByRole("switch", { name: "Guest network" });
  await held(page, async () => {
    await guest.press("Space");
    assert.equal(await guest.getAttribute("aria-busy"), "true");
    await guest.press("Space");
    assert.ok(await guest.isChecked(), "A second press waits");
  });
  await page.locator('[data-slow]:not([aria-busy="true"])').first().waitFor();
  assert.ok(await guest.isChecked());
  await focused(guest);
  const camera = page.getByRole("switch", { name: "Quay camera" });
  await camera.press("Space");
  await page.locator("#camera-error").filter({ hasText: "did not answer" }).waitFor();
  assert.equal(await camera.isChecked(), false);
}
