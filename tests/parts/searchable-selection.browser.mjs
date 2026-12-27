import assert from "node:assert/strict";
import { later, watch } from "../still.mjs";

export default async function (page, origin, scripts) {
  await watch(page);
  await page.goto(`${origin}/searchable-selection.html`);
  const field = page.locator(".guide-demo [data-station-picker]").first();
  if (!scripts) {
    // The native list keeps its groups.
    assert.equal(await page.locator("#station-choice optgroup").count(), 2);
    assert.ok(await page.locator("#station-choice").isVisible());
    return;
  }
  const input = field.getByRole("combobox");
  const status = field.locator(".jsy-combobox__status");
  // The list says that it waits, then what it found.
  await input.click();
  await status.filter({ hasText: "Loading devices" }).waitFor();
  assert.equal(await input.getAttribute("aria-expanded"), "false");
  await field.getByRole("option").first().waitFor();
  await status.waitFor({ state: "hidden" });
  assert.equal(await field.getByRole("option").count(), 4);
  assert.match(await field.locator("output").textContent(), /4 devices available/);
  await input.fill("kettle");
  await status.filter({ hasText: "No matching devices" }).waitFor();
  assert.equal(await field.getByRole("option").count(), 0);
  // Only the answer to the last question counts.
  await input.fill("t");
  await input.fill("tablet");
  await field.getByRole("option", { name: "Tablet" }).waitFor();
  await later(page, 5000);
  assert.equal(await field.getByRole("option").count(), 1);
  await input.press("Enter");
  assert.equal(await input.inputValue(), "Tablet on the quay");
  assert.equal(await page.locator("#device-choice").inputValue(), "tablet");

  // Groups, details and pictures stay inside a narrow list with large text.
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(`${origin}/searchable-selection.html?scale=200`);
  await page.locator("#station-query").press("ArrowDown");
  const list = page.locator("#sample .jsy-combobox__list");
  await list.waitFor();
  assert.ok(await list.evaluate((el) => el.scrollWidth <= el.clientWidth));
  assert.equal(await list.locator("img").count(), 6);
  const group = list.getByRole("group", { name: "On the open coast" });
  assert.equal(await group.getByRole("option").count(), 3);
}
