import assert from "node:assert/strict";
import { each, focused } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/uploads.html`);
  const form = page.locator("#sample form");
  const rows = form.locator(".jsy-upload");
  const row = (name) => rows.filter({ hasText: name });
  assert.equal(await rows.count(), 4);
  assert.match(await row("western-inlet").textContent(), /broke at 41%/);
  const picker = form.locator('input[type="file"]');
  if (!scripts) {
    assert.ok(await form.getByRole("button", { name: "Send files" }).isVisible());
    assert.equal(await form.locator(".jsy-upload button:visible").count(), 0);
    return;
  }
  await form.getByRole("button", { name: "Send files" }).waitFor({ state: "hidden" });
  assert.equal(await row("western-inlet").getAttribute("data-jsy-state"), "failed");

  // A cancelled file can be started again, and the focus stays in its row.
  await row("outer-pier").getByRole("button", { name: "Cancel outer-pier-walk.webm" }).click();
  assert.equal(await row("outer-pier").getAttribute("data-jsy-state"), "cancelled");
  const again = row("outer-pier").getByRole("button", { name: "Try again" });
  await focused(again);
  assert.match(await form.locator("output").textContent(), /outer-pier-walk\.webm is cancelled/);
  await again.press("Enter");
  await focused(row("outer-pier").locator("[data-drop]"));

  await picker.setInputFiles([
    { name: "gauge.png", mimeType: "image/png", buffer: Buffer.alloc(4e5, 1) },
    { name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("Tide") },
    { name: "empty.png", mimeType: "image/png", buffer: Buffer.alloc(0) },
  ]);
  assert.equal(await rows.count(), 7);
  assert.match(await row("notes.txt").textContent(), /neither a picture nor a film/);
  assert.match(await row("empty.png").textContent(), /empty/);
  assert.equal(await row("notes.txt").locator("[data-again]:visible").count(), 0);

  await row("western-inlet").getByRole("button", { name: "Try again" }).click();
  await row("western-inlet")
    .and(page.locator('[data-jsy-state="done"]'))
    .waitFor({ timeout: 25000 });
  await row("gauge.png").and(page.locator('[data-jsy-state="done"]')).waitFor({ timeout: 25000 });
  await form
    .getByText("6 of 6 uploaded")
    .or(form.getByText("5 of 5 uploaded"))
    .waitFor({ timeout: 25000 });
  assert.match(await form.locator("[data-left]").textContent(), /2 files need you/);

  // Removing a row moves the focus to the next one. An empty list returns it to the field.
  await row("notes.txt").getByRole("button", { name: "Remove notes.txt" }).click();
  await focused(row("empty.png").locator("[data-drop]"));
  await form.getByRole("button", { name: "Clear the list" }).click();
  assert.equal(await rows.count(), 0);
  await focused(picker);

  for (const [width, scale] of [
    [360, "100"],
    [320, "200"],
  ]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(`${origin}/uploads.html?scale=${scale}`);
    const sizes = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    assert.ok(sizes[0] <= sizes[1], `${width} at ${scale}`);
    for (const button of await each(rows.locator("button:visible"))) {
      const box = await button.boundingBox();
      assert.ok(box.width >= 36 && box.x + box.width <= width);
    }
  }
}
