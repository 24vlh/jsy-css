import assert from "node:assert/strict";
import { isFirefox, isWebKit } from "../browser.mjs";
import { completeOnly } from "../complete.mjs";
import { each, fits, focused, still, until } from "../still.mjs";

/**
 * A tick only shows what is there already. A part that comes with it makes Firefox lay out a whole long list again, and
 * the parts of a record jump in Safari. Elsewhere such a part is made at the tick, because it makes a list appear later.
 */
async function addsNothingWithATick(page, origin) {
  await completeOnly(page, origin, "example-table-selection.html");
  if (!isFirefox && !isWebKit) return;
  const ready = isFirefox ? ["table", "record", "choice", "entry"] : ["record"];
  // In Safari only the row itself jumps, not the box in it.
  const parts = isFirefox ? "*" : ".jsy-record";
  const changed = await page.locator("#sample").evaluate(
    (root, [ready, parts]) => {
      const box = '<input type="checkbox" class="jsy-checkbox" aria-label="Choose">';
      const lists = {
        table: `<table class="jsy-table"><tbody><tr><td class="jsy-selection__cell"><label>${box}</label></td><td>Pier</td></tr></tbody></table>`,
        record: `<ul class="jsy-record-list__rows"><li class="jsy-record"><label class="jsy-record__mark">${box}</label><div class="jsy-record__main"><a class="jsy-record__open" href="#a">Pier</a></div></li></ul>`,
        choice: `<label class="jsy-choice jsy-choice--card">${box}<span>Pier</span></label>`,
        entry: `<ul class="jsy-collection"><li class="jsy-collection__row"><label class="jsy-collection__mark">${box}</label><a class="jsy-collection__item" href="#a">Pier</a></li></ul>`,
      };
      const built = () =>
        [...root.querySelectorAll(parts)].flatMap((el) =>
          ["", "::before", "::after"].map((part) => {
            const { content, position, display } = getComputedStyle(el, part || null);
            return `${el.className || el.localName}${part} ${part && content} ${position} ${display}`;
          }),
        );
      return ready.flatMap((name) => {
        root.className = "jsy";
        root.innerHTML = lists[name];
        const before = built();
        root.querySelector("input").checked = true;
        return built().flatMap((now, at) =>
          now === before[at] ? [] : [`${name}: ${before[at]} became ${now}`],
        );
      });
    },
    [ready, parts],
  );
  assert.deepEqual(changed, [], "A tick adds or moves a part");
}

async function tray(page, origin) {
  await page.goto(`${origin}/table-selection.html`);
  const region = page.locator("[data-compare]");
  const bar = region.locator(".jsy-selection__bar");
  const toggle = (name) => region.getByRole("button", { name: `Compare ${name}` });
  await bar.waitFor({ state: "hidden" });
  await toggle("Outer pier").click();
  assert.equal(await toggle("Outer pier").getAttribute("aria-pressed"), "true");
  assert.ok(await bar.locator("[data-open]").isDisabled());
  assert.match(await bar.textContent(), /Choose one more/);
  await toggle("South quay").click();
  assert.equal(await bar.locator("[data-open]").textContent(), "Compare 2");
  await bar.getByRole("button", { name: "Remove Outer pier" }).press("Enter");
  await focused(toggle("Outer pier"));
  assert.equal(await bar.locator(".jsy-chip").count(), 1);
}

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/example-table-selection.html`);
  const form = page.locator("#sample .jsy-selection");
  const rows = form.locator("tbody tr");
  const boxes = rows.locator("input");
  const bar = form.locator(".jsy-selection__bar");
  if (!scripts) {
    assert.equal(await rows.count(), 12);
    await boxes.nth(1).check();
    await still(bar);
    await bar.getByRole("button", { name: "Mark as checked" }).click();
    await page.waitForURL(/\?report=r-02&action=check$/);
    return;
  }
  await addsNothingWithATick(page, origin);
  await page.goto(`${origin}/example-table-selection.html`);
  const count = bar.locator("[data-count]");
  const all = form.locator("[data-page]");
  assert.equal(await rows.count(), 6);
  await bar.waitFor({ state: "hidden" });
  await boxes.nth(1).check();
  assert.ok(await bar.isVisible());
  assert.equal(await count.textContent(), "1 selected");
  assert.ok(await all.evaluate((box) => box.indeterminate));
  // The ticked row has a colour, so it is found again without looking at each box.
  const ground = (row) => row.evaluate((el) => getComputedStyle(el).backgroundColor);
  await page.mouse.move(0, 0);
  // The row with the focus has a colour of its own, so nobody may stand in it.
  await page.evaluate(() => document.activeElement.blur());
  const [plain, ticked] = [await ground(rows.nth(5)), await ground(rows.nth(1))];
  assert.notEqual(ticked, plain, "A ticked row looks like the others");
  // While the bar floats over the list, nothing of the list shows below it. The picture down to the edge
  // of the window is the same without the list. The window ends in the middle of a row. The outermost pixel
  // on both sides is the edge of the bar itself, where the browser mixes in what lies behind, so it stays out.
  const last = await rows.nth(3).boundingBox();
  const edge = Math.round(last.y + last.height / 2);
  await page.setViewportSize({ width: 1280, height: edge });
  const shows = [];
  for (const look of ["light", "dark", "contrast", "forced"]) {
    await page.emulateMedia({ forcedColors: look === "forced" ? "active" : "none" });
    await page.evaluate(
      (value) => {
        document.getElementById("sample").dataset.jsyAppearance = value;
      },
      look === "forced" ? "light" : look,
    );
    await still(bar);
    const row = await rows.nth(3).boundingBox();
    assert.ok(
      row.y < edge - 12 && row.y + row.height > edge,
      `${look}: no row at the edge: ${row.y}`,
    );
    const { x, y, width, height } = await bar.boundingBox();
    const end = y + height;
    assert.ok(end <= edge && end > edge - 20, `${look}: the bar ends at ${end} of ${edge}`);
    if (look !== "forced") assert.ok(end < edge, `${look}: the bar does not float`);
    const clip = { x: x + 1, y: end - 14, width: width - 2, height: edge - end + 14 };
    const seen = await page.screenshot({ clip });
    await bar.evaluate((el) => {
      el.style.visibility = "visible";
      el.parentElement.style.visibility = "hidden";
    });
    const alone = await page.screenshot({ clip });
    await bar.evaluate((el) => {
      el.removeAttribute("style");
      el.parentElement.removeAttribute("style");
    });
    if (!seen.equals(alone)) shows.push(look);
  }
  assert.deepEqual(shows, [], "The list shows below the bar in these looks");
  await page.emulateMedia({ forcedColors: "none" });
  await page.setViewportSize({ width: 1280, height: 900 });
  // Shift takes the rows between, by mouse and by space bar.
  await boxes.nth(3).click({ modifiers: ["Shift"] });
  assert.equal(await count.textContent(), "3 selected");
  await boxes.nth(4).focus();
  await page.keyboard.press("Shift+Space");
  assert.equal(await count.textContent(), "4 selected");
  // The choice stays when the order and the page change.
  const names = await form.locator("tbody tr:has(:checked) th").allTextContents();
  await form.getByRole("button", { name: "Reader" }).click();
  assert.equal(await count.textContent(), "4 selected");
  await form.getByRole("button", { name: "Next" }).click();
  const elsewhere = bar.locator("[data-elsewhere]");
  assert.match(await elsewhere.textContent(), /^\d not on this page$/);
  await form.getByRole("button", { name: "Report", exact: true }).click();
  await form.locator("[data-filter]").selectOption("late");
  assert.equal(await count.textContent(), "4 selected");
  await form.locator("[data-filter]").selectOption("");
  const kept = [];
  for (const name of ["Next", "Previous"]) {
    kept.push(...(await form.locator("tbody tr:has(:checked) th").allTextContents()));
    const button = form.getByRole("button", { name });
    if (await button.isEnabled()) await button.click();
  }
  assert.deepEqual([...new Set(kept)].sort(), names.sort());

  await all.check();
  await bar.getByRole("button", { name: "Select all 12" }).click();
  assert.equal(await count.textContent(), "12 selected");
  await bar.getByRole("button", { name: "Clear" }).click();
  await bar.waitFor({ state: "hidden" });
  await focused(all);

  await boxes.first().check();
  await bar.getByRole("button", { name: "Delete" }).click();
  assert.match(await form.locator("[data-message]").textContent(), /1 report deleted/);
  await form.getByRole("button", { name: "Undo" }).press("Enter");
  assert.equal(await count.textContent(), "1 selected");

  // The bar stays in view and never covers the focus or the last row.
  for (const [width, height, scale] of [
    [1000, 420, 100],
    [360, 640, 100],
    [360, 800, 200],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto(`${origin}/example-table-selection.html?scale=${scale}`);
    await boxes.first().check();
    for (const box of await each(boxes)) {
      await box.focus();
      await until(
        async () => {
          const [row, edge] = [await box.boundingBox(), await bar.boundingBox()];
          return {
            covered: row.y + row.height > edge.y + 1,
            above: row.y < -1,
            outside: edge.y + edge.height > height + 1,
          };
        },
        { covered: false, above: false, outside: false },
        `At ${width} and ${scale}`,
      );
    }
    await fits(page);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  await tray(page, origin);
}
