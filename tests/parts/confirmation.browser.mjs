import assert from "node:assert/strict";
import { focused, held, until } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/confirmation.html`);
  // Enter alone keeps the draft, with and without scripts.
  const open = page.locator('[commandfor="delete-draft"]');
  const draft = page.locator("#delete-draft");
  await open.press("Enter");
  await page.locator("#delete-draft:modal").waitFor();
  await focused(draft.getByRole("button", { name: "Keep draft" }));
  await page.keyboard.press("Enter");
  await draft.waitFor({ state: "hidden" });
  assert.equal(await draft.evaluate((el) => el.returnValue), "keep");
  await focused(open);
  await until(() => page.evaluate(() => !document.querySelector("dialog:modal")));

  // The red button works only after the name is typed. The safe one always does.
  const disk = page.locator("#erase-disk");
  await page.locator('[commandfor="erase-disk"]').click();
  await disk.getByRole("button", { name: "Erase disk" }).click();
  // Without a script the browser shows its own message as well.
  await disk.locator("#erase-error").waitFor();
  assert.ok(await disk.evaluate((el) => el.open));
  await disk.getByRole("button", { name: "Keep disk" }).click();
  await disk.waitFor({ state: "hidden" });
  await page.locator('[commandfor="erase-disk"]').click();
  // The error after a wrong name never moves a button away under the pointer.
  if (scripts) {
    await disk.getByLabel("Type Archive to confirm").fill("archive");
    await disk.getByRole("button", { name: "Keep disk" }).click();
    await disk.waitFor({ state: "hidden" });
    await page.locator('[commandfor="erase-disk"]').click();
  }
  await disk.getByLabel("Type Archive to confirm").fill("Archive");
  await disk.getByRole("button", { name: "Erase disk" }).click();
  await disk.waitFor({ state: "hidden" });
  assert.equal(await disk.evaluate((el) => el.returnValue), "erase");

  const sample = page.locator("#sample");
  const remove = sample.getByRole("button", { name: "Delete March report" });
  if (!scripts) {
    await remove.waitFor({ state: "hidden" });
    return;
  }
  const dialog = sample.locator("dialog");
  const status = sample.locator("output");
  await remove.press("Enter");
  assert.equal(await dialog.getByRole("heading").textContent(), "Delete the March report?");
  await focused(dialog.getByRole("button", { name: "Keep report" }));
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await focused(remove);
  assert.equal(await sample.locator("[data-report]").count(), 3);

  // The first answer fails. Escape waits for it, nothing is removed and the way back is clear.
  await sample.locator("[data-fail]").check();
  await remove.click();
  const red = dialog.locator("[data-delete]");
  await held(page, async () => {
    await red.click();
    assert.equal(await red.getAttribute("aria-busy"), "true");
    await page.keyboard.press("Escape");
    assert.ok(await dialog.evaluate((el) => el.open));
  });
  await dialog.locator("[data-problem]").waitFor();
  assert.equal(await sample.locator("[data-report]").count(), 3);
  assert.equal(await red.textContent(), "Try again");
  await red.click();
  await dialog.waitFor({ state: "hidden" });
  assert.equal(await status.textContent(), "March report deleted. 2 reports left.");
  await focused(sample.getByRole("button", { name: "Delete February report" }));

  // A changed note asks before it closes. An unchanged one closes at once.
  const editor = page.locator("#note-editor");
  const question = page.locator("#note-leave");
  await page.locator('[commandfor="note-editor"]').click();
  await editor.getByRole("button", { name: "Cancel" }).click();
  await editor.waitFor({ state: "hidden" });
  await page.locator('[commandfor="note-editor"]').click();
  await editor.getByLabel("Note").fill("A new line");
  await page.keyboard.press("Escape");
  await page.locator("#note-leave:modal").waitFor();
  await question.getByRole("button", { name: "Keep editing" }).click();
  await question.waitFor({ state: "hidden" });
  assert.equal(await editor.getByLabel("Note").inputValue(), "A new line");
  await page.mouse.click(4, 4);
  await page.locator("#note-leave:modal").waitFor();
  await question.getByRole("button", { name: "Discard changes" }).click();
  await editor.waitFor({ state: "hidden" });
  await page.locator('[commandfor="note-editor"]').click();
  assert.match(await editor.getByLabel("Note").inputValue(), /clear of weed/);
  await editor.getByLabel("Note").fill("Saved");
  await editor.getByRole("button", { name: "Save note" }).click();
  await editor.waitFor({ state: "hidden" });

  // Both buttons stay in reach on a narrow phone with large text.
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto(`${origin}/confirmation.html?scale=200`);
  await sample.getByRole("button", { name: "Delete March report" }).click();
  const box = await dialog.boundingBox();
  assert.ok(box.x >= 0 && box.x + box.width <= 360 && box.y >= 0 && box.y + box.height <= 640);
  await dialog.getByRole("button", { name: "Delete report" }).scrollIntoViewIfNeeded();
  assert.ok(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth));
}
