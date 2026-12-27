import assert from "node:assert/strict";
import { focused } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/activity-log.html`);
  const root = page.locator("#sample [data-activity]");
  const days = root.locator(".jsy-activity__day:visible");
  const entries = root.locator(".jsy-activity__entry:visible");
  // Details open without a script, in either case.
  const details = root.locator("details").first();
  await details.locator("summary").press("Enter");
  assert.ok(await details.getByText("8 m/s", { exact: true }).isVisible());
  const change = root.locator(".jsy-change").first();
  assert.equal((await change.locator("dd").innerText()).replace(/\s+/g, " "), "15 min 10 min");
  if (!scripts) {
    assert.equal(await days.count(), 4);
    await root.locator("[data-filter]").waitFor({ state: "hidden" });
    return;
  }
  assert.equal(await days.count(), 2);
  assert.equal(await entries.count(), 6);
  const status = root.locator("output");
  await root.getByLabel("Who").selectOption("Tomas Lind");
  assert.equal(await entries.count(), 2);
  assert.equal(await status.textContent(), "2 entries");
  await root.getByLabel("What").selectOption("people");
  assert.equal(await entries.count(), 0);
  await root.getByRole("button", { name: "Show everything" }).click();
  assert.equal(await entries.count(), 6);
  await focused(root.getByLabel("Who"));
  const older = root.getByRole("button", { name: "Show an older day" });
  await older.click();
  assert.equal(await page.evaluate(() => document.activeElement.textContent), "Thursday, 14 May");
  await older.click();
  assert.equal(await days.count(), 4);
  await older.waitFor({ state: "hidden" });

  // Read from right to left, the old value stands completely before the new one.
  const apart = await change.evaluate((el) => {
    el.closest("#sample").dir = "rtl";
    const [before, after] = ["del", "ins"].map((name) =>
      el.querySelector(name).getBoundingClientRect(),
    );
    return before.left >= after.right - 1;
  });
  assert.ok(apart, "The two values stay apart");

  await page.setViewportSize({ width: 360, height: 800 });
  for (const query of ["", "?scale=200"]) {
    await page.goto(`${origin}/example-activity-log.html${query}`);
    const fits = await root.evaluate((el) => {
      el.querySelector(".jsy-activity__what").append("Station".repeat(30));
      return document.documentElement.scrollWidth <= innerWidth;
    });
    assert.ok(fits, `Fits a phone ${query}`);
  }
}
