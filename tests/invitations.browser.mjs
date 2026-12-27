import assert from "node:assert/strict";
import { fonts } from "./still.mjs";

async function previewDraft(page) {
  const input = page.getByLabel("Your field note");
  const submit = page.getByRole("button", { name: "Preview note" });
  const result = page.locator("[data-draft]");
  const note = "From the bank <strong>light</strong> & shadow\nBelow the trees.";
  assert.equal(await input.getAttribute("name"), null);
  await input.fill("   ");
  await submit.press("Enter");
  assert.ok(await input.evaluate((el) => el.validity.customError && el.matches(":focus")));
  assert.equal(await result.isVisible(), false);
  await input.fill(note);
  await submit.press("Enter");
  await result.waitFor();
  assert.equal(await result.locator("p").textContent(), note);
  assert.equal(await result.locator("p > *").count(), 0);
  assert.deepEqual(await input.evaluate((el) => [...new FormData(el.form)]), []);
}

export async function verifyInvitations(page, origin, scripts) {
  const wide = { width: 1280, height: 800 };
  await page.setViewportSize(wide);
  await page.goto(`${origin}/site.html?theme=blue`);
  await page.getByRole("link", { name: "Visit the reading room" }).press("Enter");
  await page.waitForURL("**/reading-room.html*");
  if (scripts) assert.equal(new URL(page.url()).search, "?theme=blue");
  assert.equal(await page.locator(".jsy-masthead__links [aria-current]").textContent(), "Journal");
  assert.equal(await page.locator(".jsy-footer [aria-current]").textContent(), "The reading room");
  assert.equal(await page.locator("video, iframe").count(), 0);
  const film = page.locator(".jsy-invitation").first();
  const duration = await film.locator("time").getAttribute("datetime");
  assert.equal(await film.locator("time").textContent(), "0:14");
  const poster = film.locator("img");
  const body = film.locator(".jsy-invitation__body");
  const actions = film.locator(".jsy-actions");
  await fonts(page);
  if (scripts) {
    const preview = await page.locator("#subscription button").boundingBox();
    const exercise = await page.locator("#membership .jsy-button").boundingBox();
    assert.equal(preview.y, exercise.y);
  }
  const image = await poster.boundingBox();
  assert.ok(image.x + image.width <= (await body.boundingBox()).x);
  // A sidebar can be narrow even when the viewport is wide.
  await film.evaluate((el) => (el.style.inlineSize = "20em"));
  const small = await poster.boundingBox();
  assert.ok(small.y + small.height <= (await body.boundingBox()).y);
  const primary = await actions.locator("a").first().boundingBox();
  const secondary = await actions.locator("a").last().boundingBox();
  assert.ok(primary.y + primary.height <= secondary.y);
  assert.equal(primary.width, secondary.width);
  await film.locator("summary").press("Enter");
  const choices = film.locator("details a");
  assert.equal(await choices.count(), 3);
  await page.keyboard.press("Tab");
  assert.equal(await choices.first().evaluate((el) => el.matches(":focus")), true);
  await actions.locator("a").first().press("Enter");
  await page.waitForURL("**/gallery.html*#film-outer-pier");
  const video = page.locator("video:target");
  await video.waitFor();
  assert.equal(await video.evaluate((el) => el.paused), true);
  assert.equal(
    await page.locator(".jsy-video:has(:target) .jsy-video__duration").getAttribute("datetime"),
    duration,
  );

  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(`${origin}/journal.html`);
  await page.getByRole("link", { name: "Preview a subscription" }).press("Enter");
  await page.locator("#subscription:target").waitFor();
  await page.waitForLoadState();
  const strip = page.locator(".jsy-invitation__strip img");
  assert.equal(await strip.count(), 3);
  assert.equal(
    await strip.evaluateAll((images) => new Set(images.map((img) => img.offsetTop)).size),
    1,
  );
  const letters = page.locator("[data-edition]:visible");
  assert.equal(await letters.count(), scripts ? 0 : 2);
  assert.equal(await page.locator("[data-subscription]").isVisible(), scripts);
  if (scripts) {
    const preview = page.getByRole("button", { name: "Preview letter" });
    await preview.press("Enter");
    assert.equal(await letters.getAttribute("data-edition"), "journal");
    await page.getByRole("radio", { name: "Journal highlights" }).press("ArrowDown");
    assert.equal(await letters.count(), 0);
    await preview.press("Enter");
    assert.equal(await letters.getAttribute("data-edition"), "film");
  }
  await page.locator("#membership summary").press("Enter");
  await page.locator("#membership details[open]").waitFor();
  await page.getByRole("link", { name: "Try the exercise" }).press("Enter");
  await page.locator("#contribute:target:focus").waitFor();
  assert.equal(await page.locator("[data-prompt]").isVisible(), !scripts);
  assert.equal(await page.locator("[data-contribution]").isVisible(), scripts);
  if (scripts) {
    const at = page.url();
    await previewDraft(page);
    const input = page.getByLabel("Your field note");
    await input.fill("Revised");
    assert.equal(await page.locator("[data-draft]").isVisible(), false);
    assert.equal(await page.locator("[data-draft] p").textContent(), "");
    await page.getByRole("button", { name: "Clear draft" }).press("Enter");
    assert.equal(await input.inputValue(), "");
    assert.equal(page.url(), at);
  }
  await page.locator("#contribute figcaption a").press("Enter");
  await page.waitForURL("**/logbook.html*#visit-western-inlet");
  await page.getByRole("link", { name: "Draft a field note" }).press("Enter");
  await page.waitForURL("**/reading-room.html*#contribute");
  await page.setViewportSize(wide);
  if (scripts) {
    await page.goto(`${origin}/contributions.html`);
    await previewDraft(page);
    await page.getByRole("combobox", { name: "Example text size" }).selectOption("125");
    assert.doesNotMatch(
      await page.locator(".source code").textContent(),
      /From the bank|Below the trees/,
    );
    await page.getByRole("button", { name: "Reset", exact: true }).click();
    await page.locator("[data-draft]").waitFor({ state: "hidden" });
    assert.equal(await page.getByLabel("Your field note").inputValue(), "");
  }
}
