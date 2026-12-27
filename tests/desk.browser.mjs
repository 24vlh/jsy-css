import assert from "node:assert/strict";
import { focused, fonts, later, watch } from "./still.mjs";

async function menus(page, enhanced) {
  const sample = page.locator("#sample");
  const trigger = sample.locator("[popovertarget]");
  const boxes = sample.locator("input");
  assert.equal(await trigger.isVisible(), enhanced);
  if (!enhanced) {
    await boxes.first().check();
    assert.ok(await boxes.first().isChecked());
    return;
  }
  const key = (name) => page.keyboard.press(name);
  const item = (name) => sample.getByRole("menuitem", { name });
  const all = item("Select all");
  const parent = item("Add by status");
  const disabled = item("Import list");
  async function open(key = "Enter") {
    await trigger.press(key);
    await sample.locator('[role="menuitem"]:focus').waitFor();
    assert.equal(await trigger.getAttribute("aria-expanded"), "true");
  }

  await open("ArrowUp");
  await focused(disabled);
  await key("Enter");
  await focused(disabled);
  assert.equal(await sample.locator(":checked").count(), 0);
  await key("ArrowDown");
  await focused(all);
  await key("ArrowUp");
  await focused(disabled);
  await key("Home");
  await focused(all);
  await key("End");
  await focused(disabled);
  await key("a");
  await key("d");
  await focused(parent);
  await key("ArrowRight");
  await focused(item("Online"));
  await key("Escape");
  await focused(parent);
  await key("Escape");
  await focused(trigger);
  assert.equal(await trigger.getAttribute("aria-expanded"), "false");

  await sample.evaluate((el) => {
    el.dir = "rtl";
  });
  await open("ArrowDown");
  await key("ArrowDown");
  await key("ArrowLeft");
  await focused(item("Online"));
  await key("ArrowRight");
  await focused(parent);
  await key("Enter");
  await key("d");
  await key("Space");
  await focused(trigger);
  assert.equal(await sample.locator(":checked").getAttribute("value"), "harbour-entrance");
  await sample.locator("[data-action=page]").click();
  assert.equal(await sample.locator("output").textContent(), "3 selected");
  await open();
  await item("Clear selection").click();
  assert.equal(await sample.locator("output").textContent(), "0 selected");
  await open();
  await key("Tab");
  await focused(boxes.first());
  await open("Space");
  await key("Shift+Tab");
  await focused(sample.locator("[data-action=page]"));
  await open();
  await boxes.last().click();
  await focused(boxes.last());
  await sample.locator("[popover]").waitFor({ state: "hidden" });
}

// The station list of the report desk keeps its own filter form.
async function stationFilters(page, enhanced) {
  const form = page.locator("[data-collection]");
  const rows = form.locator("[data-station]:visible");
  const query = form.locator("[name=query]");
  const state = form.locator("[name=state]");
  const level = form.locator("[name=level]");
  const order = form.locator("[name=order]");
  const apply = form.locator("[type=submit]");
  const clear = form.locator("[data-clear]");
  const selection = form.locator("output");
  const chips = form.locator(".jsy-chip");
  const range = form.locator("[data-range]");
  assert.equal(await rows.count(), enhanced ? 3 : 6);
  assert.equal(await apply.isVisible(), enhanced);
  if (!enhanced) return;
  await rows.first().click();
  await form.locator("[data-next]").click();
  await focused(range);
  assert.ok(await form.locator("[data-next]").isDisabled());
  assert.equal(await form.locator('[aria-current="page"]').textContent(), "2");
  await rows.first().click();
  assert.match(await selection.textContent(), /2 selected · 1 outside/);
  await form.locator("[data-page='1']").click();
  assert.ok(await rows.first().locator("input").isChecked());
  await query.fill("a");
  await state.selectOption("online");
  await level.selectOption("high");
  await order.selectOption("height");
  assert.equal(await chips.count(), 0);
  await query.press("Enter");
  assert.equal(await chips.count(), 3);
  assert.equal(await rows.count(), 1);
  assert.equal(await rows.first().getAttribute("data-station"), "South quay");
  assert.match(await selection.textContent(), /2 outside/);
  assert.ok(await form.locator("nav").isHidden());
  await chips.first().click();
  await focused(query);
  assert.equal(await rows.count(), 2);
  assert.equal(await rows.first().getAttribute("data-station"), "Outer pier");
  await form.locator("summary").click();
  const response = form.locator("[name=response]");
  await response.selectOption("fail");
  await query.fill("Missing");
  await apply.click();
  await focused(form.locator("[data-retry]"));
  assert.equal(await rows.count(), 2);
  assert.equal(await chips.count(), 2);
  await form.locator("[data-restore]").click();
  await focused(query);
  assert.equal(await query.inputValue(), "");
  await response.selectOption("fail");
  await query.fill("Missing");
  await apply.click();
  await form.locator("[data-retry]").click();
  await focused(range);
  assert.match(await range.innerText(), /No matches/);
  assert.equal(await rows.count(), 0);
  await clear.click();
  await focused(query);
  assert.ok(await rows.first().locator("input").isChecked());
  assert.equal(await chips.count(), 0);
  assert.ok(await form.locator("[data-prev]").isDisabled());

  await response.selectOption("slow");
  await query.fill("East");
  await apply.click();
  const results = form.locator("[data-results]");
  assert.equal(await results.getAttribute("aria-busy"), "true");
  assert.equal(await rows.count(), 3);
  await query.fill("North");
  await apply.click();
  assert.equal(await results.getAttribute("aria-busy"), "false");
  assert.equal(await rows.first().getAttribute("data-station"), "North basin");
  // The older answer arrives now and is discarded.
  await later(page, 5000);
  assert.equal(await rows.first().getAttribute("data-station"), "North basin");
  assert.match(await chips.innerText(), /North/);
  assert.match(await selection.textContent(), /2 selected/);
  await form.locator("[data-none]").click();
  assert.equal(await form.locator("input:checked").count(), 0);
  assert.equal(await rows.count(), 1);
}

async function guided(page, enhanced) {
  const form = page.locator("[data-report]");
  const title = form.locator("[name=heading]");
  const format = form.locator("[name=format]");
  const submit = form.locator("[type=submit]");
  const retry = form.locator("[data-retry-review]");
  const interrupt = form.locator("[name=interrupt]");
  const heading = form.locator("h3:visible");
  const preview = form.locator("[data-preview]");
  assert.equal(await submit.isVisible(), enhanced);
  assert.equal(await format.isVisible(), !enhanced);
  assert.ok(await title.isVisible());
  if (!enhanced) return;
  await title.fill("   ");
  await submit.click();
  await focused(title);
  assert.equal(await title.getAttribute("aria-invalid"), "true");
  await title.fill("Morning <readings>");
  await title.press("Enter");
  await focused(heading);
  await submit.click();
  await focused(format);
  assert.equal(await format.getAttribute("aria-invalid"), "true");
  await format.selectOption("detail");
  await form.locator("[data-back]").click();
  assert.equal(await title.inputValue(), "Morning <readings>");
  await submit.click();
  assert.equal(await format.inputValue(), "detail");
  await interrupt.check();
  await submit.click();
  await focused(retry);
  await retry.press("Enter");
  assert.equal(await retry.getAttribute("aria-busy"), "true");
  await preview.waitFor();
  await focused(heading);
  assert.equal(await preview.locator("strong").innerText(), "Morning <readings>");
  assert.match(await preview.innerText(), /09:50 · delayed/);
  assert.doesNotMatch(await page.locator(".source code").textContent(), /Morning <readings>/);
  await form.locator("[data-edit-title]").click();
  await title.fill("Afternoon");
  await submit.click();
  await submit.click();
  await form.locator("[data-edit-format]").click();
  await format.selectOption("summary");
  await interrupt.check();
  await submit.click();
  await retry.press("Enter");
  const elsewhere = page.locator("[data-station] input").first();
  await elsewhere.focus();
  await preview.waitFor();
  await focused(elsewhere);
  assert.doesNotMatch(await preview.innerText(), /delayed/);
  assert.equal(await preview.locator("strong").innerText(), "Afternoon");
  await submit.click();
  assert.equal(await heading.innerText(), "Local report ready");
  assert.ok(await submit.isHidden());
  await form.locator("[type=reset]").click();
  await title.waitFor();
  await focused(heading);
  assert.equal(await title.inputValue(), "");
  assert.equal(await format.inputValue(), "");
}

async function desk(page, enhanced) {
  const collection = page.locator("[data-collection]");
  const report = page.locator("[data-report]");
  const submit = report.locator("[type=submit]");
  const preview = report.locator("[data-preview]");
  const title = report.locator("[name=heading]");
  const items = collection.locator("[data-station]:visible input");
  if (!enhanced) {
    assert.equal(await items.count(), 6);
    assert.ok(await collection.locator("[data-commands]").isHidden());
    assert.ok(await submit.isHidden());
    return;
  }
  await submit.click();
  await focused(items.first());
  await collection.locator("[popovertarget]").click();
  await collection.locator("[aria-controls=by-status]").click();
  await collection.locator("[data-action=delayed]").click();
  await collection.locator("[name=state]").selectOption("online");
  await collection.locator("[type=submit]").click();
  await collection.locator("[data-action=page]").click();
  assert.match(await collection.locator("output").innerText(), /5 selected · 2 outside/);
  await title.fill("Shift change");
  await submit.click();
  await report.locator("[name=format]").selectOption("detail");
  await submit.click();
  assert.equal(await preview.locator("li").count(), 5);
  await collection.locator("[data-next]").click();
  assert.ok(await preview.isVisible());
  await collection.locator("[popovertarget]").click();
  await collection.locator("[data-action=all]").click();
  assert.ok(await preview.isHidden());
  assert.equal(await title.inputValue(), "Shift change");
  assert.match(await report.locator("[data-scope]").innerText(), /Selection changed/);
  await submit.click();
  await report.locator("[name=interrupt]").check();
  await submit.click();
  await report.locator("[data-retry-review]").press("Enter");
  await items.first().uncheck();
  await later(page, 5000);
  assert.ok(await title.isVisible());
  await submit.click();
  await submit.click();
  await submit.click();
  assert.equal(await preview.locator("li").count(), 5);
  await collection.locator("[data-none]").click();
  assert.equal(await preview.locator("li").count(), 5);
  assert.equal(await report.locator("h3:visible").innerText(), "Local report ready");
}

export async function verifyDesk(page, origin, enhanced) {
  // Every page here gets its answers late, so one clock serves them all.
  if (enhanced) await watch(page);
  for (const [file, check] of [
    ["menus", menus],
    ["desk", stationFilters],
    ["guided-forms", guided],
    ["desk", desk],
  ]) {
    await page.setViewportSize({ width: 1320, height: 1080 });
    await page.goto(`${origin}/${file}.html`);
    await fonts(page);
    await check(page, enhanced);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
}
