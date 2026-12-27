import assert from "node:assert/strict";
import { each, fits, focused } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/example-course.html`);
  const course = page.locator("#sample [data-course]");
  const finish = course.locator("[data-finish]");
  const next = course.locator("[data-continue]");
  const current = course.locator(".jsy-course__lesson[aria-current=step]");
  assert.equal(await current.count(), 1);
  assert.equal(await course.locator("[data-jsy-state=locked]").count(), 3);
  // The modules are native disclosures. They open with the keyboard, with or without a script.
  await course.locator("summary").first().focus();
  await page.keyboard.press("Enter");
  assert.ok(await course.getByRole("link", { name: /What a gauge measures/ }).isVisible());
  // The whole row of a lesson is the target.
  for (const row of await each(course.locator("a.jsy-course__lesson:visible")))
    assert.ok((await row.boundingBox()).height >= 36);
  for (const query of ["", "?scale=200"]) {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(`${origin}/course.html${query}`);
    await fits(page, query);
  }
  await page.goto(`${origin}/example-course.html`);
  if (!scripts) {
    await finish.waitFor({ state: "hidden" });
    return;
  }
  await finish.click();
  assert.match(await next.textContent(), /When a reading is missing/);
  assert.equal(await course.locator("progress").evaluate((bar) => bar.value), 5);
  assert.match(await course.locator("output").textContent(), /Two unequal tides is done/);
  // The last lesson of a module opens the next one.
  await finish.press("Enter");
  assert.equal(await course.locator("[data-jsy-state=locked]").count(), 0);
  assert.equal(await current.count(), 1);
  assert.match(await current.textContent(), /Open coast and sheltered bay/);
  assert.ok(await current.isVisible());
  assert.equal(await current.evaluate((el) => el.tagName), "A");
  assert.match(await course.locator("summary").nth(1).textContent(), /3 of 3 done/);
  for (let i = 0; i < 3; i++) await finish.click();
  assert.match(await course.locator("#course-done").textContent(), /9 of 9/);
  await finish.waitFor({ state: "hidden" });
  await focused(next);
}
