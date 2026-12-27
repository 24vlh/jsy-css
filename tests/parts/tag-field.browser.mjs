import assert from "node:assert/strict";
import { fits, focused, until } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/example-tag-field.html`);
  const form = page.locator("#sample #film-details");
  const plain = form.locator("#film-tags");
  const input = form.locator("#film-tags-entry");
  const field = form.locator('[data-tags]:has([name="tags"])');
  const tags = field.locator(".jsy-tag-field__tag");
  const list = form.locator("#film-tags-list");
  const error = field.locator(".jsy-field__error");
  assert.equal(await plain.inputValue(), "tide, harbour");
  if (!scripts) {
    assert.ok(await plain.isVisible());
    await input.waitFor({ state: "hidden" });
    await form.locator("#film-stations").selectOption(["outer-pier", "south-quay"]);
    await form.getByRole("button", { name: "Save details" }).click();
    await page.waitForURL(/\?tags=tide%2C\+harbour&stations=south-quay&stations=outer-pier$/);
    return;
  }
  await plain.waitFor({ state: "hidden" });
  assert.deepEqual(await tags.allTextContents(), ["tide", "harbour"]);
  await form.getByText("Tags", { exact: false }).first().click();
  await focused(input);
  // A known word, a new word and one that is there already.
  await input.fill("sto");
  await input.press("ArrowDown");
  await input.press("Enter");
  assert.equal(await plain.inputValue(), "tide, harbour, storm");
  await input.fill("night shift");
  assert.match(await list.textContent(), /Add “night shift” as a new tag/);
  await input.press(",");
  assert.equal(await plain.inputValue(), "tide, harbour, storm, night shift");
  await input.fill("TIDE");
  await input.press("Enter");
  assert.equal(await tags.count(), 4);
  assert.match(await field.locator("output").textContent(), /tide is already there/);
  // A pasted list fills the last place and keeps what did not fit.
  await input.evaluate((element) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData("text", "fog; tide\nlights");
    // Firefox leaves out a clipboard that a script hands over, so the event gets it afterwards.
    const paste = new Event("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(paste, "clipboardData", { value: clipboardData });
    element.dispatchEvent(paste);
  });
  assert.equal(await tags.count(), 5);
  assert.equal(await input.inputValue(), "lights");
  assert.match(await error.textContent(), /5 at most/);
  assert.equal(await input.getAttribute("aria-invalid"), "true");
  await input.fill("");
  await error.waitFor({ state: "hidden" });
  // Backspace first shows what it would remove.
  await input.press("Backspace");
  await focused(tags.last().locator("button"));
  assert.equal(await tags.count(), 5);
  await page.keyboard.press("Backspace");
  assert.equal(await tags.count(), 4);
  await focused(tags.last().locator("button"));
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Delete");
  assert.equal(await plain.inputValue(), "tide, harbour, night shift");
  await page.keyboard.press("m");
  assert.equal(await input.inputValue(), "m", "Typing returns to the field");
  await input.press("Tab");
  assert.equal(await plain.inputValue(), "tide, harbour, night shift, m");

  // Only the options of the select fit into the second field.
  const station = form.locator("#film-stations-entry");
  await station.fill("pier");
  await station.press("Enter");
  await station.fill("Moon base");
  await station.press("Enter");
  assert.equal(await station.inputValue(), "Moon base");
  assert.match(await form.locator("#film-stations-error").textContent(), /no “Moon base”/);
  await station.fill("");
  // The list of what is left stands open, and it goes as soon as somebody turns to the tags.
  const left = form.locator("#film-stations-list");
  await left.waitFor();
  await form.getByRole("button", { name: "Remove North basin" }).click();
  await left.waitFor({ state: "hidden" });
  await form.getByRole("button", { name: "Save details" }).click();
  assert.equal(
    await form.locator("[data-saved]").textContent(),
    "Saved: tide, harbour, night shift, m · 1 station",
  );
  await form.getByRole("button", { name: "Start again" }).click();
  await until(() =>
    page.evaluate(() => document.querySelectorAll("#sample .jsy-tag-field__tag").length === 3),
  );
  assert.equal(await plain.inputValue(), "tide, harbour");

  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(`${origin}/example-tag-field.html?scale=200`);
  await input.fill("Donaudampfschifffahrtsgesellschaftskapitän");
  await input.press("Enter");
  const box = field.locator(".jsy-tag-field");
  assert.ok(await box.evaluate((element) => element.scrollWidth <= element.clientWidth + 1));
  await fits(page);
}
