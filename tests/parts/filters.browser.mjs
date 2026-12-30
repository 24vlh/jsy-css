import assert from "node:assert/strict";
import { fits, focused, still } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/example-filters.html`);
  const sample = page.locator("#sample");
  const form = sample.locator(".jsy-filter-bar");
  const entries = sample.locator("[data-entries] > li:visible");
  const count = sample.locator("#library-count");
  const chips = form.locator("[data-chips] .jsy-chip");
  const question = (name) => form.locator(".jsy-filter-bar__groups").getByRole("button", { name });
  const answer = (value) => form.locator(`input[value="${value}"]`);
  assert.equal(await entries.count(), 12);
  // The browser opens and closes a question, with and without a script.
  await question("Station").press("Enter");
  assert.ok(await answer("south-quay").isVisible());
  await page.keyboard.press("Escape");
  await answer("south-quay").waitFor({ state: "hidden" });
  await focused(question("Station"));
  if (!scripts) {
    await question("Kind").click();
    await answer("film").check();
    await page.keyboard.press("Escape");
    await form.getByRole("button", { name: "Show results" }).click();
    await page.waitForURL(/\?kind=film&year=&order=$/);
    return;
  }
  await form.getByRole("button", { name: "Show results" }).waitFor({ state: "hidden" });
  await question("Kind").click();
  await answer("film").check();
  assert.equal(await entries.count(), 3);
  await focused(answer("film"));
  await answer("article").check();
  assert.equal(await entries.count(), 8);
  await answer("article").uncheck();
  await page.keyboard.press("Escape");
  await question("Station").click();
  // The numbers belong to the films that are left.
  const number = (value) => answer(value).locator("xpath=../small").textContent();
  assert.equal(await number("south-quay"), "1");
  assert.equal(await number("western-inlet"), "0");
  assert.ok(await answer("western-inlet").isDisabled());
  await answer("south-quay").check();
  await answer("outer-pier").check();
  await page.keyboard.press("Escape");
  assert.equal(await count.textContent(), "2 entries");
  assert.deepEqual(await chips.allTextContents(), ["Films", "South quay", "Outer pier"]);
  assert.match(page.url(), /\?kind=film&station=south-quay&station=outer-pier$/);
  await page.reload();
  assert.equal(await count.textContent(), "2 entries");

  // A removed chip hands the focus to its neighbour.
  await chips.last().press("Enter");
  await focused(chips.last());
  assert.equal(await count.textContent(), "1 entry");
  await chips.first().press("Enter");
  assert.equal(await count.textContent(), "3 entries");
  await form.getByRole("button", { name: "Clear all" }).first().click();
  assert.equal(await entries.count(), 12);
  await focused(count);
  assert.doesNotMatch(page.url(), /kind|station/);
  await form.locator('[name="order"]').selectOption("title");
  assert.equal(await entries.first().locator("a").textContent(), "A gauge comes home");
  // An address without a match offers the filter that costs the most.
  await page.goto(
    `${origin}/example-filters.html?kind=film&station=western-inlet&appearance=light`,
  );
  assert.equal(await entries.count(), 0);
  await sample.getByRole("button", { name: "Show 3 without “Western inlet”" }).click();
  assert.equal(await count.textContent(), "3 entries");
  assert.match(page.url(), /appearance=light/, "Other parts of the address stay");

  // A phone shows one button and a drawer with every answer.
  for (const scale of [100, 200]) {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(`${origin}/example-filters.html?scale=${scale}`);
    const opener = form.locator(".jsy-filter-bar__open");
    await question("Kind").waitFor({ state: "hidden" });
    await opener.click();
    const drawer = form.locator("dialog:modal");
    await drawer.waitFor();
    // It fades in, so its answers show at the end of that.
    await still(drawer);
    assert.ok(await drawer.evaluate((element) => element.scrollWidth <= element.clientWidth));
    for (const value of ["film", "north-basin", "2025"])
      assert.ok(
        await answer(value).evaluate((element) =>
          element.checkVisibility({ opacityProperty: true }),
        ),
      );
    await answer("film").check();
    const show = drawer.getByRole("button", { name: "Show 3 entries" });
    const box = await show.boundingBox();
    assert.ok(box.y + box.height <= 740, "The button stays in view");
    await show.click();
    await drawer.waitFor({ state: "hidden" });
    await focused(count);
    assert.equal(await opener.locator(".jsy-count").textContent(), "1");
    await fits(page);
    await opener.press("Enter");
    await page.keyboard.press("Escape");
    await focused(opener);
  }
  await page.locator(".jsy-filter-bar__open").click();
  await page.setViewportSize({ width: 1600, height: 900 });
  await question("Kind").waitFor();
  // A wide window needs no drawer. It fades out.
  await form.locator("dialog").waitFor({ state: "hidden" });
}
