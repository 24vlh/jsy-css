import assert from "node:assert/strict";
import { isWebKit } from "../browser.mjs";
import { drawn, until } from "../still.mjs";

export default async function (page, origin, scripts) {
  // A row that is ticked or open changes its colour and no column. What a row draws itself counts as one more cell,
  // and a table with a fixed layout then takes the room for it from the others.
  await page.setViewportSize({ width: 1000, height: 800 });
  await page.goto(`${origin}/example-table-selection.html`);
  const widths = await page.locator("#sample .jsy-table").evaluate((table) => {
    table.classList.add("jsy-table--pinned");
    const row = table.querySelector("tbody > tr");
    const box = row.querySelector(".jsy-selection__cell input");
    const read = () => [...table.querySelectorAll("thead th")].map((el) => el.offsetWidth);
    box.checked = false;
    const plain = read();
    box.checked = true;
    const ticked = read();
    box.checked = false;
    row.setAttribute("aria-current", "true");
    return { plain, ticked, open: read() };
  });
  assert.ok(widths.plain.length > 3, JSON.stringify(widths));
  assert.deepEqual(widths.ticked, widths.plain, "A ticked row changes the columns");
  assert.deepEqual(widths.open, widths.plain, "An open row changes the columns");

  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(`${origin}/example-tables.html`);
  const area = page.locator("#sample .jsy-table-scroll").first();
  const edge = (name, wanted, words) =>
    until(
      async () =>
        Number(await area.evaluate((el, part) => getComputedStyle(el, part).opacity, name)),
      wanted,
      words,
    );
  assert.ok(await area.evaluate((el) => el.scrollWidth > el.clientWidth), "The table is wider");
  await edge("::after", 1, "More columns follow");
  await edge("::before", 0);
  await area.evaluate((el) => el.scrollTo(el.scrollWidth, 0));
  await edge("::after", 0, "Nothing follows at the end");
  await edge("::before", 1);
  await area.evaluate((el) => {
    el.dir = "rtl";
    el.scrollTo(0, 0);
  });
  await edge("::after", 1, "Right to left");
  // The edge lies above the cells and takes no press and no room.
  assert.ok(
    await area.evaluate((el) => Math.abs(el.scrollHeight - el.firstElementChild.offsetHeight) <= 1),
  );
  await area.evaluate((el) => el.removeAttribute("dir"));
  // Where everything fits there is no edge. When a window grows while the table stands at its end, Safari keeps the last
  // state of the edge. No style reaches that, so the page begins anew there.
  await page.setViewportSize({ width: 1280, height: 800 });
  if (isWebKit) await page.reload();
  await edge("::after", 0);
  // Also at the widths between two pixels, which a scaled screen or a grid makes all the time.
  const wrong = [];
  await area.evaluate((el) => {
    el.closest(".jsy").dataset.jsyMotion = "reduce";
  });
  for (let width = 600; width < 602; width += 0.1) {
    await area.evaluate((el, size) => {
      el.style.inlineSize = `${size}px`;
    }, width);
    await drawn(page);
    const fits = await area.evaluate(
      (el) => el.scrollWidth <= el.clientWidth && getComputedStyle(el, "::after").opacity === "0",
    );
    if (!fits) wrong.push(width.toFixed(1));
  }
  await area.evaluate((el) => {
    el.style.inlineSize = "";
    delete el.closest(".jsy").dataset.jsyMotion;
  });
  assert.deepEqual(wrong, [], "A table that fits shows no edge");
  // Paper shows every row, with the headings again on each sheet.
  await page.emulateMedia({ media: "print" });
  const sticky = page.locator("#sample .jsy-table-scroll--sticky");
  assert.ok(await sticky.evaluate((el) => el.scrollHeight <= el.clientHeight + 1));
  assert.equal(
    await sticky.locator("thead").evaluate((el) => getComputedStyle(el).display),
    "table-header-group",
  );
  await page.emulateMedia({ media: "screen" });

  // The name of a row stays in view while the table scrolls sideways, also beside a column of tick boxes.
  if (!scripts) return;
  // Wide enough for the name to stay at 200 percent. In less room it scrolls with the rest.
  await page.setViewportSize({ width: 1400, height: 800 });
  await page.goto(`${origin}/example-table-selection.html`);
  for (const [ticks, scale] of [
    [true, "100"],
    [true, "200"],
    [false, "100"],
  ]) {
    const places = await page.locator("#sample .jsy-table-scroll").evaluate(
      async (area, [ticks, scale]) => {
        area.closest(".jsy").dataset.jsyScale = scale;
        const table = area.querySelector("table");
        table.classList.add("jsy-table--pinned");
        table.style.setProperty("--jsy-table-min", "140em");
        if (!ticks) for (const cell of area.querySelectorAll(".jsy-selection__cell")) cell.remove();
        area.scrollLeft = 300;
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        const start = area.getBoundingClientRect().left + area.clientLeft;
        const place = (el) => el.getBoundingClientRect();
        return [...area.querySelectorAll("tr")].map((row) => {
          const tick = row.querySelector(".jsy-selection__cell");
          const name = place(row.querySelector("th:not(.jsy-selection__cell)"));
          const from = tick ? place(tick).right : start;
          return [Math.round(from - name.left), tick ? Math.round(place(tick).left - start) : 0];
        });
      },
      [ticks, scale],
    );
    const words = `ticks ${ticks}, ${scale} %: ${JSON.stringify(places)}`;
    assert.ok(places.length > 3, words);
    assert.ok(
      places.every((pair) => pair.every((away) => Math.abs(away) <= 1)),
      words,
    );
  }
}
