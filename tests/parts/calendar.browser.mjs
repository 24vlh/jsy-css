import assert from "node:assert/strict";
import { focused } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/calendar.html`);
  const period = page.locator("#sample [data-pick-period]");
  const plan = page.locator("#sample [data-plan]");
  assert.equal(await plan.locator(".jsy-calendar__entry").count(), 8);
  assert.equal(await period.getByLabel("First day").inputValue(), "2026-03-01");
  if (!scripts) {
    await period.locator("[popovertarget]").first().waitFor({ state: "hidden" });
    await plan.locator("form").waitFor({ state: "hidden" });
    return;
  }

  const open = period.getByRole("button", { name: "Calendar", exact: true });
  const panel = period.locator("[popover]");
  const day = (n) => panel.locator(`[data-day="2026-03-${String(n).padStart(2, "0")}"]`);
  const chosen = () => panel.locator('[aria-pressed="true"][data-day]').count();
  const line = period.locator("output").first();
  await open.click();
  await focused(day(16));
  assert.equal(await chosen(), 16);
  assert.ok(await day(17).isDisabled());
  // The first choice starts a period. The days up to the pointer show what would follow.
  await day(10).click();
  assert.equal(await line.textContent(), "Choose the last day");
  await day(5).hover();
  assert.equal(await panel.locator('td[data-jsy-range="preview"]').count(), 5);
  await day(5).click();
  assert.equal(await line.textContent(), "5 March 2026 to 10 March 2026, 6 days");
  assert.equal(await period.getByLabel("Last day").inputValue(), "2026-03-10");
  assert.equal(
    await panel.locator("td:has([data-day='2026-03-05'])").getAttribute("data-jsy-range"),
    "start",
  );

  await focused(day(5));
  // Arrow keys cross into another month and stop at the limits.
  for (const key of ["ArrowUp", "ArrowLeft"]) await page.keyboard.press(key);
  assert.equal(await panel.locator(".jsy-calendar__title").textContent(), "February 2026");
  assert.equal(await page.locator(":focus").getAttribute("aria-label"), "Wednesday 25 February");
  await page.keyboard.press("Shift+PageDown");
  assert.equal(await page.locator(":focus").getAttribute("data-day"), "2026-03-16");
  assert.equal(
    await panel.getByRole("button", { name: "Next month" }).getAttribute("aria-disabled"),
    "true",
  );

  await panel.getByRole("button", { name: "Last 30 days" }).click();
  assert.equal(await period.getByLabel("First day").inputValue(), "2026-02-15");
  assert.equal(
    await panel.locator('[data-from][aria-pressed="true"]').textContent(),
    "Last 30 days",
  );
  await page.keyboard.press("Escape");
  await panel.waitFor({ state: "hidden" });
  await focused(open);
  // Typing a date moves the calendar.
  await period.getByLabel("First day").fill("2026-01-31");
  await period.getByLabel("Last day").fill("2026-02-02");
  await period.getByLabel("Last day").dispatchEvent("change");
  assert.match(await line.textContent(), /31 January 2026 to 2 February 2026, 3 days/);

  // The plan turns its months and takes a new entry.
  await plan.getByRole("button", { name: "Next month" }).first().click();
  assert.equal(await plan.locator("h3").textContent(), "April 2026");
  assert.equal(await plan.locator(".jsy-calendar__entry").count(), 2);
  await plan.getByLabel("New article").fill("Lamps on the pier");
  await plan.getByRole("button", { name: "Choose in the calendar" }).click();
  const single = plan.locator("[popover]");
  await focused(single.locator('[data-day="2026-03-20"]'));
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await single.waitFor({ state: "hidden" });
  assert.equal(await plan.getByLabel("Appears on").inputValue(), "2026-03-27");
  await plan.getByRole("button", { name: "Add to the plan" }).click();
  assert.equal(await plan.locator("h3").textContent(), "March 2026");
  assert.ok(await plan.getByRole("link", { name: /Lamps on the pier/ }).isVisible());

  for (const [width, scale] of [
    [360, "100"],
    [320, "200"],
  ]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(`${origin}/calendar.html?scale=${scale}`);
    const over = () =>
      page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok((await over()) <= 0, `${width} at ${scale}`);
    // Only days with an entry remain, and they name their day of the week.
    assert.equal(await plan.locator("td:visible").count(), 7);
    assert.ok(
      await plan.locator("td .jsy-calendar__weekday", { hasText: "Tue" }).first().isVisible(),
    );
    await open.click();
    const box = await panel.boundingBox();
    assert.ok(box.x >= 0 && box.x + box.width <= width);
    assert.ok(await day(16).isVisible());
    await page.keyboard.press("Escape");
  }
}
