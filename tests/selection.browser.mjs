import assert from "node:assert/strict";
import { isWebKit } from "./browser.mjs";
import { fits, focused, fonts, until } from "./still.mjs";

async function submitted(page) {
  return page.locator("#station-choice").evaluate((el) => new FormData(el.form).getAll(el.name));
}

async function single(page, enhanced) {
  const input = page.locator("#station-query");
  const source = page.locator("#station-choice");
  const list = page.locator("#station-options");
  assert.equal(await source.isVisible(), !enhanced);
  assert.deepEqual(await submitted(page), ["north-basin"]);
  if (!enhanced) {
    await source.selectOption("outer-pier");
    assert.deepEqual(await submitted(page), ["outer-pier"]);
    return;
  }
  assert.equal(await input.inputValue(), "North basin");
  await input.press("ArrowUp");
  await focused(input);
  assert.equal(await input.getAttribute("aria-expanded"), "true");
  const active = list.locator("[data-jsy-active]");
  const name = () => active.evaluate((el) => el.querySelector("span").firstChild.textContent);
  // The arrow keys move the highlight. The tick stays with the station that is chosen.
  assert.equal(await name(), "East channel");
  assert.match(await list.locator('[aria-selected="true"]').innerText(), /North basin/);
  assert.equal(await list.getByRole("group").count(), 2);
  assert.equal(await input.getAttribute("aria-activedescendant"), await active.getAttribute("id"));
  await input.press("ArrowDown");
  assert.equal(await name(), "North basin");
  await input.press("ArrowDown");
  await input.press("Enter");
  assert.deepEqual(await submitted(page), ["harbour-entrance"]);
  assert.ok(await list.isHidden());
  assert.equal(await input.getAttribute("aria-activedescendant"), null);
  await input.fill("pier");
  assert.equal(await list.getByRole("option").count(), 1);
  assert.equal(await list.getByRole("group").count(), 1);
  await input.press("Escape");
  assert.equal(await input.inputValue(), "Harbour entrance");
  await input.fill("missing");
  assert.equal(await list.getByRole("option").count(), 0);
  assert.match(await page.locator("#sample .jsy-combobox__status").innerText(), /No matching/);
  assert.equal(await input.getAttribute("aria-expanded"), "false");
  assert.match(await page.locator("#sample output").textContent(), /No matching/);
  await input.press("Enter");
  assert.equal(await input.getAttribute("aria-invalid"), "true");
  assert.ok(await page.locator("#station-error").isVisible());
  assert.deepEqual(await submitted(page), ["harbour-entrance"]);
  await input.fill("a");
  await input.press("Enter");
  assert.ok(await list.isHidden());
  assert.match(await page.locator("#station-error").textContent(), /More than one/);
  await input.press("ArrowDown");
  assert.ok(await list.isVisible());
  assert.equal(await input.getAttribute("aria-invalid"), null);
  await input.press("Tab");
  assert.ok(await list.isHidden());
  assert.equal(await input.inputValue(), "Harbour entrance");
  await input.fill(" PIER ");
  await input.press("Enter");
  assert.deepEqual(await submitted(page), ["outer-pier"]);
  await page.getByRole("button", { name: "Browse stations" }).click();
  await list.getByRole("option", { name: "Western inlet" }).click();
  await focused(input);
  assert.deepEqual(await submitted(page), ["western-inlet"]);
  await page.getByRole("button", { name: "Restore station" }).click();
  await until(() =>
    page.evaluate(() => document.getElementById("station-query").value === "North basin"),
  );
  assert.equal(await input.inputValue(), "North basin");
  assert.ok(await list.isHidden());
}

async function segmented(page) {
  const all = page.locator('#sample [value="all"]');
  await all.press("ArrowRight");
  await focused(page.locator("#online"));
  assert.ok(await page.locator("#online").isChecked());
  await page.keyboard.press("Tab");
  await focused(page.locator('#sample [value="list"]'));
  await page.keyboard.press("ArrowRight");
  assert.ok(await page.locator('#sample [value="table"]').isChecked());
  // From the last one the key leads to the first one again. Safari stays at the end, and the way back is the other key.
  await page.keyboard.press(isWebKit ? "ArrowLeft" : "ArrowRight");
  assert.ok(await page.locator('#sample [value="list"]').isChecked());
  assert.ok(await page.locator("#online").isChecked());
  await page.getByRole("button", { name: "Restore defaults" }).click();
  assert.ok(await all.isChecked());
  await page.emulateMedia({ forcedColors: "active" });
  await all.press("ArrowRight");
  const label = page.locator(".jsy-segmented label:has(#online)");
  // After an arrow key WebKit gives a radio button no :focus-visible. There the mark of the choice shows where it is.
  assert.deepEqual(
    await label.evaluate((node) => {
      const styles = getComputedStyle(node);
      return [styles.textDecorationStyle, styles.outlineStyle];
    }),
    ["double", isWebKit ? "none" : "solid"],
  );
  await page.emulateMedia({ forcedColors: "none" });
}

async function chips(page, enhanced) {
  const input = page.locator("#station-query");
  const chips = page.locator("#sample button.jsy-chip");
  const selected = ["north-basin", "harbour-entrance", "east-channel"];
  assert.deepEqual(await submitted(page), selected);
  if (!enhanced) {
    assert.equal(await chips.count(), 0);
    await page.locator("#station-choice").selectOption(["south-quay", "outer-pier"]);
    assert.deepEqual(await submitted(page), ["south-quay", "outer-pier"]);
    return;
  }
  const remove = (name) => page.getByRole("button", { name: `Remove ${name}` });
  await remove("Harbour entrance").press("Space");
  await focused(remove("East channel"));
  await page.keyboard.press("Enter");
  await focused(remove("North basin"));
  await page.keyboard.press("Space");
  await focused(input);
  assert.deepEqual(await submitted(page), []);
  await input.fill("north");
  await input.press("Enter");
  await input.fill("north");
  await input.press("Enter");
  assert.equal(await chips.count(), 1);
  assert.deepEqual(await submitted(page), ["north-basin"]);
  await input.press("Escape");
  for (let count = 5; count; count--) {
    await input.press("ArrowDown");
    assert.equal(await page.locator('#station-options [role="option"]').count(), count);
    await input.press("Enter");
  }
  await input.press("ArrowDown");
  assert.match(
    await page.locator("[data-station-picker] output").textContent(),
    /All stations selected/,
  );
  assert.match(
    await page.locator("#sample .jsy-combobox__status").innerText(),
    /All stations selected/,
  );
  assert.equal(await chips.count(), 6);
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await until(() => page.evaluate(() => document.querySelectorAll("button.jsy-chip").length === 3));
  assert.deepEqual(await submitted(page), selected);
  assert.equal(await input.inputValue(), "");
}

async function panel(page, enhanced) {
  const query = page.locator("#station-query");
  const rows = page.locator(".comparison tbody tr:visible th");
  const names = page.locator(".stations details:visible");
  const matches = page.locator("[data-matches]");
  assert.equal(await query.isVisible(), enhanced);
  await page.locator("#online").check();
  assert.equal(await names.count(), 4);
  if (!enhanced) return;
  await query.fill("north");
  await query.press("Enter");
  await query.fill("east");
  await query.press("Enter");
  assert.equal(await names.count(), 1);
  assert.match(await names.innerText(), /North basin/);
  await page.locator("#compare").check();
  await page.locator("#delayed").check();
  assert.deepEqual(await rows.allTextContents(), ["East channel"]);
  await page.getByRole("button", { name: "Remove East channel" }).click();
  assert.equal(await rows.count(), 0);
  assert.match(await matches.innerText(), /No stations match/);
  await page.locator('#station-filters [value="all"]').check();
  assert.deepEqual(await rows.allTextContents(), ["North basin"]);
  await page.locator('#station-filters [type="reset"]').click();
  await page.locator("#station-filters button.jsy-chip").waitFor({ state: "detached" });
  assert.equal(await rows.count(), 6);
  assert.deepEqual(await submitted(page), []);
  assert.equal(await page.locator("#station-filters button.jsy-chip").count(), 0);
  await page.setViewportSize({ width: 320, height: 680 });
  await page.locator("#sample").evaluate((sample) => {
    sample.dataset.jsyScale = "200";
    sample.dir = "rtl";
    sample.querySelector("#station-choice option").textContent = "VeryLongStation".repeat(4);
  });
  await query.press("ArrowDown");
  const list = page.locator("#station-options");
  assert.ok(await list.evaluate((el) => el.scrollWidth <= el.clientWidth));
  await query.press("Enter");
  const chip = page.locator("#station-filters .jsy-chip");
  assert.ok(await chip.evaluate((el) => el.scrollWidth <= el.clientWidth));
  await fits(page);
}

export async function verifySelection(page, origin, enhanced) {
  for (const [file, check] of [
    ["searchable-selection", single],
    ["segmented", segmented],
    ["chips", chips],
    ["panel", panel],
  ]) {
    await page.setViewportSize({ width: 1360, height: 940 });
    await page.goto(`${origin}/${file}.html`);
    await fonts(page);
    await check(page, enhanced);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
}
