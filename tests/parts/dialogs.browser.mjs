import assert from "node:assert/strict";
import { plays } from "../browser.mjs";
import { drawn, focused, scroll, still } from "../still.mjs";

export default async function (page, origin) {
  // A dialog whose middle scrolls begins in its first field, so somebody can type at once.
  await page.setViewportSize({ width: 390, height: 500 });
  await page.goto(`${origin}/dialogs.html`);
  await page.locator('[commandfor="reading-editor"]').click();
  await focused(page.getByLabel("Station", { exact: true }));
  await page.keyboard.press("Escape");
  // On a phone the sheet lies at the bottom edge over the whole width.
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(`${origin}/dialogs.html`);
  const open = page.locator('[commandfor="period-sheet"]');
  const sheet = page.locator("#period-sheet");
  await open.click();
  await still(sheet);
  const box = await sheet.boundingBox();
  assert.equal(Math.round(box.x), 0);
  assert.equal(Math.round(box.width), 360);
  assert.equal(Math.round(box.y + box.height), 740);
  // The page behind stays where it is, with the wheel over the backdrop and over the dialog. In Firefox
  // only a part that has something to scroll can hold the wheel, so there the page moves behind both.
  const before = await page.evaluate(() => scrollY);
  for (const [where, y] of [
    ["the backdrop", 60],
    ["the dialog", box.y + box.height / 2],
  ]) {
    if (!plays(`the wheel over ${where}`)) continue;
    await page.mouse.move(180, y);
    await page.mouse.wheel(0, 500);
    await drawn(page);
    assert.equal(await page.evaluate(() => scrollY), before, `The wheel over ${where}`);
  }
  // A press outside closes it and the focus goes back.
  await page.mouse.click(180, 40);
  await sheet.waitFor({ state: "hidden" });
  await focused(open);
  // The page scrolls again, and from its old place. A wheel turn that came late would show here.
  assert.equal(await page.evaluate(() => scrollY), before);
  await scroll(page.locator("html"), () => page.mouse.wheel(0, 500));

  // Nothing jumps sideways when a dialog opens, on a long page and on one without a scroll bar.
  for (const [path, long] of [
    ["dialogs", true],
    ["example-dialogs", false],
  ]) {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`${origin}/${path}.html`);
    const place = () =>
      page.evaluate(() => {
        const { left, width } = document.querySelector("#sample").getBoundingClientRect();
        return [document.documentElement.clientWidth, left, width];
      });
    assert.equal(await page.evaluate(() => document.body.scrollHeight > innerHeight), long, path);
    const start = await place();
    await page.locator('[commandfor="report-preview"]').click();
    await page.locator("#report-preview:modal").waitFor();
    assert.deepEqual(await place(), start, path);
  }
  await page.goto(`${origin}/dialogs.html`);

  // In a wide window the same dialog is in the middle.
  await page.setViewportSize({ width: 1280, height: 900 });
  await open.click();
  await still(sheet);
  const wide = await sheet.boundingBox();
  assert.ok(wide.x > 300 && wide.y + wide.height < 800);
  await page.keyboard.press("Escape");
  await sheet.waitFor({ state: "hidden" });

  // A form with entries stays open after a press outside.
  await page.locator('[commandfor="reading-editor"]').click();
  await page.mouse.click(4, 4);
  assert.ok(await page.locator("#reading-editor").evaluate((el) => el.open));

  // A very long title leaves the close button in the first row.
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(`${origin}/dialogs.html?scale=200`);
  await page.locator("#period-title").evaluate((el) => {
    el.textContent = "Harbourmeasurementstations ".repeat(3);
  });
  await open.click();
  await still(sheet);
  assert.ok(await sheet.evaluate((el) => el.scrollWidth <= el.clientWidth));
  assert.ok(await sheet.getByRole("button", { name: "Show readings" }).isVisible());
}
