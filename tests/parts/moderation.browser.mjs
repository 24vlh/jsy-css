import assert from "node:assert/strict";
import { focused } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${origin}/example-moderation.html`);
  const rows = page.locator(".jsy-comments__list > li");
  assert.equal(await rows.count(), 4);
  if (!scripts) {
    // Each comment is a form of its own that names the answer.
    await rows.first().getByRole("button", { name: "Publish", exact: true }).click();
    await page.waitForURL(/\?answer=publish$/);
    return;
  }
  // A filled button keeps its edge in line with the words above it, and a distance to them.
  const [words, first] = await Promise.all(
    [".jsy-comment__text", ".jsy-comment__actions > .jsy-button"].map((part) =>
      rows.first().locator(part).first().boundingBox(),
    ),
  );
  assert.ok(Math.abs(words.x - first.x) <= 1, `In line: ${words.x} and ${first.x}`);
  assert.ok(first.y - (words.y + words.height) >= 7.5, "Clear of the words");
  const title = page.locator("h1");
  const badge = page.locator(".jsy-shell .jsy-count");
  const said = page.locator("[data-last]");
  const publish = (name) =>
    page.locator(`[data-comment="${name}"]`).getByRole("button", { name: "Publish", exact: true });
  await publish("Mira Olsen").click();
  assert.equal(await title.textContent(), "Three comments wait for you");
  assert.match(await badge.textContent(), /^3/);
  assert.match(await said.textContent(), /The comment by Mira Olsen is published/);
  await focused(publish("Leo Hart"));
  // Undo brings it back to its place.
  await said.getByRole("button", { name: "Undo" }).click();
  assert.equal(await rows.first().locator("form").getAttribute("data-comment"), "Mira Olsen");
  await focused(publish("Mira Olsen"));
  assert.ok(await said.isHidden());

  // A refusal asks for the reason. Back and Escape change nothing.
  const refuse = (name) =>
    page.locator(`[data-comment="${name}"]`).getByRole("button", { name: "Do not publish" });
  const dialog = page.locator("[data-refuse]");
  for (const leave of [
    () => dialog.getByRole("button", { name: "Back" }).click(),
    () => page.keyboard.press("Escape"),
  ]) {
    await refuse("Leo Hart").click();
    await dialog.waitFor();
    await leave();
    await dialog.waitFor({ state: "hidden" });
    assert.equal(await rows.count(), 4);
    await focused(refuse("Leo Hart"));
  }
  await refuse("Leo Hart").click();
  await dialog.getByRole("button", { name: "Send the reason" }).click();
  assert.ok(await dialog.isVisible(), "Without a reason nothing is sent");
  await dialog.getByLabel("It names something private").check();
  await dialog.getByRole("button", { name: "Send the reason" }).click();
  await dialog.waitFor({ state: "hidden" });
  assert.match(await said.textContent(), /Leo Hart gets the reason: It names something private/);
  for (const name of ["Mira Olsen", "Gull 88", "Oona Kask"]) await publish(name).click();
  assert.equal(await title.textContent(), "No comment waits for you");
  assert.ok(await page.getByRole("heading", { name: "Everything is answered" }).isVisible());
  assert.ok(await badge.isHidden());
  await focused(title);
  await said.getByRole("button", { name: "Undo" }).click();
  assert.equal(await title.textContent(), "One comment waits for you");
}
