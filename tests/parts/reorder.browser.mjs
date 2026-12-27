import assert from "node:assert/strict";
import { focused } from "../still.mjs";

// The short list with one button in each row. tests/rounds.browser.mjs has the one with handles and dragging.
export default async function (page, origin, scripts) {
  await page.goto(`${origin}/reorder.html`);
  const group = page.locator("[data-priorities]");
  const rows = group.locator("li");
  const labels = () => group.locator(".jsy-reorder__label").allTextContents();
  const move = (name) => group.getByRole("button", { name: `Move up ${name}` });
  assert.deepEqual(await labels(), ["Back up files", "Export report", "Sync photos"]);
  // Without a script nothing can move, so there is no button that does nothing.
  if (!scripts) return assert.equal(await group.locator("button:visible").count(), 0);
  // Every row but the first can go up.
  await move("Export report").waitFor();
  assert.equal(await group.locator("button:visible").count(), 2);
  assert.ok(await rows.first().locator("button").isHidden());
  const other = page.locator("#sample .jsy-reorder__label");
  const before = await other.allTextContents();
  assert.ok(before.length > 1, "The page has a second list");

  await move("Sync photos").press("Enter");
  assert.deepEqual(await labels(), ["Back up files", "Sync photos", "Export report"]);
  assert.equal(await group.locator("output").textContent(), "Sync photos moved to position 2.");
  // The same task goes on with the same key.
  await focused(move("Sync photos"));
  await page.keyboard.press("Enter");
  assert.deepEqual(await labels(), ["Sync photos", "Back up files", "Export report"]);
  assert.equal(await group.locator("output").textContent(), "Sync photos moved to position 1.");
  // The first row has no button any more, so the focus goes to the task that was there.
  assert.ok(await rows.first().locator("button").isHidden());
  await focused(move("Back up files"));

  await move("Export report").click();
  assert.deepEqual(await labels(), ["Sync photos", "Export report", "Back up files"]);
  // The positions belong to the places, not to the tasks.
  const positions = await group.locator(".jsy-reorder__position").allTextContents();
  assert.deepEqual(positions, ["1", "2", "3"]);
  assert.deepEqual(await other.allTextContents(), before, "The other list stays as it is");
}
