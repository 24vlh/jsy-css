import assert from "node:assert/strict";
import { focused, held } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/data-states.html`);
  const box = page.locator("#report-states");
  const area = box.locator(".jsy-state");
  const select = box.locator("select");
  const table = box.locator("table");
  assert.ok(await table.isVisible());
  // Without a script the area shows its data and nothing else.
  assert.equal(await area.locator(":scope > :visible").count(), 1);
  if (!scripts) {
    await select.waitFor({ state: "hidden" });
    return;
  }
  const status = box.locator("output");
  await select.selectOption("refreshing");
  assert.ok(await table.isVisible(), "Old readings stay while new ones load");
  assert.equal(await area.getAttribute("aria-busy"), "true");
  await select.selectOption("stale");
  assert.ok(await table.isVisible());
  assert.match(await status.textContent(), /10:32/);
  assert.equal(await area.getAttribute("aria-busy"), "false");
  for (const [state, words] of [
    ["empty", /No readings/],
    ["no-match", /No reading above/],
    ["failed", /did not load/],
    ["offline", /offline/],
    ["no-access", /harbour team/],
  ]) {
    await select.selectOption(state);
    assert.ok(await table.isHidden(), state);
    assert.equal(await area.locator(":scope > :visible").count(), 1, state);
    assert.match(await status.textContent(), words);
  }
  // The pressed button disappears. The focus stays in the area and the data returns.
  await select.selectOption("failed");
  await held(page, async () => {
    await area.getByRole("button", { name: "Try again" }).last().click();
    await focused(area);
    assert.equal(await area.getAttribute("data-jsy-state"), "loading");
    assert.equal(await area.getAttribute("aria-busy"), "true");
  });
  await table.waitFor();
  assert.equal(await status.textContent(), "Three readings loaded");
}
