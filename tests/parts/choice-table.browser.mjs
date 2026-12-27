import assert from "node:assert/strict";
import { until } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/choice-table.html`);
  const root = page.locator("#sample .jsy-choice-table");
  const scroll = root.locator(".jsy-choice-table__scroll");
  // The name of a choice comes from its row and its column.
  const box = root.getByRole("checkbox", { name: "Publish Editor" });
  assert.equal(await box.isChecked(), false);
  // The whole cell takes the press.
  const cell = box.locator("xpath=ancestor::td");
  await cell.click({ position: { x: 4, y: 4 } });
  assert.ok(await box.isChecked());
  assert.ok(await root.getByRole("checkbox", { name: "Publish Owner" }).isDisabled());

  // The headings stay in view in both directions.
  const place = () =>
    scroll.evaluate((el) => {
      const at = (node) => node.getBoundingClientRect();
      const frame = at(el);
      return {
        column: Math.round(at(el.querySelector("thead th:last-child")).top - frame.top),
        row: Math.round(at(el.querySelector('[scope="row"]')).left - frame.left),
      };
    });
  await scroll.evaluate((el) => {
    el.style.width = "38em";
    el.querySelector("table").style.width = "60em";
    el.scrollTo(200, 200);
  });
  const { column, row } = await place();
  assert.ok(column <= 1 && row <= 1, `Headings at ${column} and ${row}`);

  if (scripts) {
    const status = page.locator("#sample output");
    assert.equal(await status.textContent(), "1 change");
    await page.locator("#sample").getByRole("button", { name: "Undo the changes" }).click();
    await until(() => page.evaluate(() => !document.querySelector("#sample output").textContent));
    assert.equal(await box.isChecked(), false);
    await cell.click();
    await page.locator("#sample").getByRole("button", { name: "Save the rights" }).click();
    await status.getByText("Saved").waitFor();
  }

  // On a phone each row is a group and each choice has its word.
  await page.setViewportSize({ width: 360, height: 800 });
  for (const query of ["", "?scale=200"]) {
    await page.goto(`${origin}/example-choice-table.html${query}`);
    const seen = await root.evaluate((el) => {
      const label = el.querySelector(".jsy-choice-table__label").getBoundingClientRect();
      return { word: label.width, fits: document.documentElement.scrollWidth <= innerWidth };
    });
    assert.ok(seen.word > 20 && seen.fits, `Fits a phone ${query}`);
  }
  await box.locator("xpath=ancestor::label").click();
  assert.ok(await box.isChecked());
}
