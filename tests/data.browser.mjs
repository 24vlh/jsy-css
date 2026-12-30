import assert from "node:assert/strict";
import { drawn, each, focused, fonts, scroll } from "./still.mjs";

async function metrics(page) {
  const values = page.locator("#sample .jsy-metric > dt + dd");
  assert.deepEqual(await values.allTextContents(), ["6", "4", "2"]);
  const pair = page.locator("#sample .jsy-facts > div").first();
  const stacked = () =>
    pair.evaluate(
      (el) =>
        el.lastElementChild.getBoundingClientRect().top >=
        el.firstElementChild.getBoundingClientRect().bottom,
    );
  assert.ok(!(await stacked()));
  await page.setViewportSize({ width: 320, height: 740 });
  assert.ok(await stacked());
  assert.ok(
    await page.locator("#sample .jsy-facts").evaluate((el) => el.clientWidth === el.scrollWidth),
  );
}

async function tables(page) {
  const region = page.locator(".jsy-table-scroll--sticky");
  const widths = await page
    .locator("#sample .jsy-table tbody td:first-of-type")
    .evaluateAll((cells) => cells.map((el) => getComputedStyle(el).paddingBlockStart));
  assert.equal(widths[0], "12px");
  assert.equal(widths.at(-1), "8px");
  for (const dir of ["ltr", "rtl"]) {
    const fits = await region.evaluate((el, direction) => {
      el.dir = direction;
      el.scrollTo(direction === "ltr" ? el.scrollWidth : -el.scrollWidth, el.scrollHeight);
      const frame = el.getBoundingClientRect();
      const column = el.querySelector("tbody th").getBoundingClientRect();
      const header = el.querySelector("thead").getBoundingClientRect();
      const edge = direction === "ltr" ? column.left - frame.left : frame.right - column.right;
      return (
        Math.abs(el.scrollLeft) > 0 &&
        el.scrollTop > 0 &&
        Math.abs(edge) <= 2 &&
        Math.abs(header.top - frame.top) <= 2
      );
    }, dir);
    assert.ok(fits, `Headers moved while scrolling in ${dir}`);
  }
  await region.evaluate((el) => {
    el.dir = "ltr";
    el.scrollTo(0, 0);
  });
  await region.focus();
  await scroll(region, () => page.keyboard.press("ArrowRight"));
  assert.ok(await region.evaluate((el) => el.scrollLeft > 0), "ArrowRight moves the focused table");
  assert.equal(await region.evaluate((el) => getComputedStyle(el).outlineStyle), "solid");
  for (const link of await each(region.locator("a"))) {
    await page.keyboard.press("Tab");
    await drawn(page);
    assert.ok(
      await link.evaluate((el) => {
        const frame = el.closest("section").getBoundingClientRect();
        const head = el.closest("table").tHead.getBoundingClientRect();
        const action = el.getBoundingClientRect();
        return (
          el === document.activeElement &&
          action.right <= frame.right &&
          action.left >= frame.left &&
          action.top >= head.bottom &&
          action.bottom <= frame.bottom
        );
      }),
      "The focused action must stay inside the scroll area and clear of the header",
    );
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const totals = page.locator("#sample .jsy-table-scroll").first();
  assert.ok(
    await totals.evaluate((el) => {
      el.scrollLeft = el.scrollWidth;
      const caption = el.querySelector("caption").getBoundingClientRect();
      const frame = el.getBoundingClientRect();
      return el.scrollLeft > 0 && caption.left >= frame.left && caption.right <= frame.right;
    }),
    "A wide table must keep its caption in view",
  );
  const pin = region.locator("tbody th").first();
  assert.equal(await pin.evaluate((el) => getComputedStyle(el).position), "static");
  await region.evaluate((el) => el.scrollTo(0, 0));
  await region.focus();
  await page.keyboard.press("Tab");
  await drawn(page);
  assert.ok(
    await region.evaluate(
      (el) => el.scrollLeft > 0 && document.activeElement === el.querySelector("a"),
    ),
  );
  await page.setViewportSize({ width: 920, height: 420 });
  assert.ok(await region.evaluate((el) => el.scrollHeight === el.clientHeight));
}

async function records(page, enhanced) {
  const form = page.locator("#station-browser");
  const visible = () => form.locator("tbody tr:visible th").allTextContents();
  if (!enhanced) {
    assert.equal((await visible()).length, 6);
    assert.equal(await form.locator("button:visible,input:visible,select:visible").count(), 0);
    return;
  }
  const action = (name) => form.getByRole("button", { name, exact: true });
  const selected = form.getByRole("checkbox", { name: "Select North basin" });
  const count = form.locator("output");
  const field = form.getByRole("searchbox");
  const status = form.getByRole("combobox");
  const sorted = form.locator("th[aria-sort]");
  const first = ["North basin", "Harbour entrance", "South quay"];
  const second = ["Outer pier", "Western inlet", "East channel"];
  assert.deepEqual(await visible(), first);
  await selected.press("Space");
  await action("Next").click();
  assert.deepEqual(await visible(), second);
  assert.equal(await count.textContent(), "4–6 of 6 · 1 selected overall");
  assert.equal(await action("Page 2").getAttribute("aria-current"), "page");
  await action("Next").press("Enter");
  assert.deepEqual(await visible(), second);
  await action("Page 1").click();
  assert.ok(await selected.isChecked());
  await action("Page 2").click();
  await action("Previous").click();
  assert.deepEqual(await visible(), first);
  await action("Height (m)").press("Enter");
  assert.equal(await sorted.getAttribute("aria-sort"), "ascending");
  assert.deepEqual(await visible(), ["Harbour entrance", "East channel", "North basin"]);
  assert.ok(await selected.isChecked());
  await action("Height (m)").click();
  assert.equal(await sorted.getAttribute("aria-sort"), "descending");
  assert.deepEqual(await visible(), ["Outer pier", "South quay", "Western inlet"]);
  await action("Last report").click();
  assert.equal(await sorted.count(), 1);
  await status.selectOption("delayed");
  assert.deepEqual(await visible(), ["East channel", "Harbour entrance"]);
  assert.equal(await count.textContent(), "1–2 of 2 · 1 selected overall");
  assert.ok(await form.locator("nav").isHidden());
  await field.fill("  EAST ");
  await field.press("Enter");
  assert.deepEqual(await visible(), ["East channel"]);
  await field.fill("no match");
  assert.ok(await form.locator("#no-stations").isVisible());
  assert.ok(await form.locator("table").isHidden());
  await action("Reset table").click();
  await selected.waitFor();
  assert.equal(await status.inputValue(), "");
  assert.equal(await field.inputValue(), "");
  assert.equal(await count.textContent(), "1–3 of 6 · 0 selected overall");
  assert.equal(await sorted.count(), 0);
  assert.deepEqual(await visible(), first);
  await selected.check();
  await field.fill("basin");
  await action("Clear selection").click();
  assert.deepEqual(await visible(), ["North basin"]);
  assert.ok(!(await selected.isChecked()));
  await focused(field);
}

async function panel(page) {
  const compare = page.locator("#compare");
  const filter = page.locator("#delayed");
  const names = () => page.locator(".comparison tbody tr:visible th").allTextContents();
  assert.ok(await page.locator(".comparison").isHidden());
  await filter.check();
  await compare.press("Space");
  assert.deepEqual(await names(), ["Harbour entrance", "East channel"]);
  assert.ok(await page.locator(".stations").isHidden());
  await page.getByRole("button", { name: "Clear filter" }).click();
  assert.equal((await names()).length, 6);
  await filter.check();
  await compare.uncheck();
  assert.equal(await page.locator(".stations details:visible").count(), 2);
}

export async function verifyData(page, origin, enhanced) {
  for (const [name, check] of [
    ["metrics", metrics],
    ["tables", tables],
    ["records", records],
    ["panel", panel],
  ]) {
    await page.setViewportSize({ width: 1150, height: 840 });
    await page.goto(`${origin}/${name}.html`);
    await fonts(page);
    await check(page, enhanced);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
}
