import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";

async function health(page, enhanced) {
  const cases = page.locator("#sample details");
  assert.equal(await cases.count(), 4);
  const current = page.locator("#sample details[open]");
  assert.match(await current.textContent(), /Two readings are stale/);
  for (const [index, pattern] of [
    [1, /Last saved report/],
    [2, /no saved report/],
    [3, /All six stations reported/],
  ]) {
    await cases.nth(index).locator("summary").press("Enter");
    assert.match(await current.textContent(), pattern);
  }
  if (enhanced) {
    await page.getByRole("button", { name: "Reset", exact: true }).click();
    await cases.first().locator(".jsy-facts").waitFor();
  }
}

async function capacity(page) {
  const meters = page.locator("#sample").getByRole("meter");
  assert.equal(await meters.count(), 2);
  assert.deepEqual(
    await meters.evaluateAll((items) =>
      items.map((m) => [m.value, m.max, m.getAttribute("aria-valuetext")]),
    ),
    [
      [48, 64, "48 of 64 GB"],
      [14, 16, "14 of 16 GB"],
    ],
  );
  assert.match(await page.locator("#sample").textContent(), /12 GB available/);
  assert.equal(await page.locator("#sample .jsy-facts meter").count(), 0);
}

async function trends(page, enhanced) {
  const chart = page.locator("#sample .jsy-trend__chart");
  assert.equal(await page.locator(".jsy-trend").count(), 2);
  assert.equal(await page.locator("[data-inspect-trend]").count(), 1);
  assert.equal(await page.locator("[data-inspect-trend] form").isVisible(), enhanced);
  const comparison = page.locator(".jsy-trend__chart .jsy-trend__line--comparison");
  const dash = (line) => getComputedStyle(line).strokeDasharray;
  assert.notEqual(await comparison.evaluate(dash), "none");
  assert.equal(
    await comparison.evaluate(dash),
    await page.locator(".jsy-trend__key .jsy-trend__line--comparison").evaluate(dash),
  );
  const row = page.locator(".jsy-trend tr[aria-current]");
  const slider = page.locator(".jsy-trend input");
  assert.equal(await chart.locator(".jsy-trend__line").count(), 2);
  assert.equal(await slider.isVisible(), enhanced);
  assert.equal(await page.locator(".jsy-trend tbody tr").count(), 13);
  await page.locator(".jsy-trend summary").click();
  const missing = page
    .locator("[data-inspect-trend]")
    .getByRole("cell", { name: "Missing", exact: true });
  assert.ok(await missing.isVisible());
  if (!enhanced) return;
  const detail = async (expected) => {
    assert.equal(await slider.getAttribute("aria-valuetext"), expected);
    assert.equal(await page.locator(".jsy-trend output").textContent(), expected);
    assert.equal(await row.locator("time").textContent(), expected.slice(0, 5));
  };
  await detail("10:30 · 1.6 m");
  await page.getByRole("button", { name: "Show peak" }).click();
  await detail("09:50 · 2.5 m");
  const background = (el) => getComputedStyle(el).backgroundColor;
  assert.notEqual(
    await row.evaluate(background),
    await page.locator(".jsy-trend tbody tr").first().evaluate(background),
  );
  await slider.press("ArrowLeft");
  await slider.press("ArrowLeft");
  await slider.press("ArrowLeft");
  await detail("09:20 · Missing");
  assert.equal(await chart.locator("circle").getAttribute("visibility"), "hidden");
  await slider.press("Home");
  await detail("08:30 · 0.7 m");
  await chart.click();
  await detail("09:30 · 1.8 m");
  assert.equal(await chart.locator("circle").getAttribute("visibility"), "visible");
  await page.emulateMedia({ forcedColors: "active" });
  assert.notEqual(await comparison.evaluate(dash), "none");
  assert.equal(
    await chart
      .locator(".jsy-trend__area")
      .first()
      .evaluate((el) => getComputedStyle(el).fill),
    "none",
  );
  await page.emulateMedia({ forcedColors: "none" });
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await page.locator(".jsy-trend details:not([open])").waitFor();
  assert.equal(await slider.inputValue(), "12");
  await detail("10:30 · 1.6 m");
  // Catch a stale cursor, announcement or table row before a second frame can mask it.
  const snapshot = await slider.evaluate((input) => {
    input.value = "5";
    input.dispatchEvent(new Event("input"));
    input.form.reset();
    const figure = input.closest("figure");
    return [
      input.value,
      input.getAttribute("aria-valuetext"),
      input.form.querySelector("output").textContent,
      figure.querySelector("tr[aria-current] time").textContent,
      figure.querySelector("[data-cursor] line").getAttribute("x1"),
      figure.querySelector("[data-cursor] circle").getAttribute("visibility"),
    ];
  });
  assert.deepEqual(snapshot, ["12", "10:30 · 1.6 m", "10:30 · 1.6 m", "10:30", "100%", "visible"]);
}

async function history(page, enhanced) {
  const list = page.locator("#report-log");
  const entries = list.locator(".jsy-log__entry:visible");
  assert.equal(await page.locator(".jsy-timeline > li").count(), 3);
  assert.equal(await entries.count(), 12);
  await list.press("End");
  // Poll from the test process so this also runs with page scripts disabled.
  const atEnd = () =>
    list.evaluate(
      (el) => el.clientHeight + el.scrollTop >= el.scrollHeight - 1 && el.scrollTop > 0,
    );
  for (let n = 0; n < 40 && !(await atEnd()); n++) await delay(25);
  assert.ok(await atEnd(), "End must reveal the final entry in the focused log");
  const form = page.locator('[data-history="report-log"]');
  assert.equal(await form.isVisible(), enhanced);
  if (!enhanced) return;
  const search = form.getByRole("searchbox");
  await search.fill(" Channel ");
  assert.equal(await entries.count(), 2);
  await form.locator("[data-source]").selectOption("Gauge");
  assert.match(await entries.textContent(), /09:45/);
  await form.locator("[data-window]").selectOption("5");
  assert.equal(await entries.count(), 0);
  assert.match(await form.locator("output").textContent(), /No matches/);
  await form.locator("[data-source]").selectOption("Report");
  assert.match(await entries.textContent(), /stale reading/);
  await form.getByRole("button").click();
  await page.waitForFunction(
    () => document.querySelectorAll("#report-log > :not([hidden])").length === 12,
  );
  await form.locator("[data-window]").selectOption("30");
  assert.equal(await entries.count(), 10);
  await search.fill("local-only-test");
  assert.doesNotMatch(await page.locator(".source code").textContent(), /local-only-test/);
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await list.waitFor();
  assert.equal(await entries.count(), 12);
  assert.equal(await search.inputValue(), "");
}

async function desktop(page, enhanced) {
  await page.locator(".jsy-navigation [href='#storage']").click();
  const storage = page.locator("#storage");
  await storage.waitFor();
  const used = await storage
    .locator('table[aria-label="Space in use"] td')
    .evaluateAll((cells) => cells.reduce((sum, c) => sum + Number(c.textContent), 0));
  assert.equal(await storage.locator("meter").evaluate((el) => el.value), used);
  assert.equal(
    await storage.locator(".jsy-trend tbody tr:last-child td").textContent(),
    `${used.toFixed(1)} GB`,
  );
  if (!enhanced) return;
  await storage.getByRole("button", { name: "Show peak" }).click();
  assert.equal(await storage.locator("output").textContent(), "09:40 · 54.0 GB");
  const nav = page.locator(".jsy-navigation");
  await nav.locator('[href="#environments"]').click();
  const action = page.locator("#env-web [data-power]");
  await action.click();
  await action.click();
  await nav.locator('[href="#activity"]').click();
  const timeline = page.locator("#events li:visible");
  await page.locator("#events").waitFor();
  assert.deepEqual(await timeline.locator("strong").allTextContents(), [
    "Started Web development.",
    "Stopped Web development.",
  ]);
  assert.equal(await timeline.locator("time[datetime]").count(), 2);
  await page.locator("#activity select").selectOption("Stopped");
  assert.equal(await timeline.locator("strong").textContent(), "Stopped Web development.");
  await page.locator("#activity input").fill("missing");
  assert.match(await page.locator("#activity output").textContent(), /No matches/);
  await page.locator("#activity button").click();
  await page.locator("#events").waitFor();
  assert.equal(await timeline.count(), 2);
}

async function panel(page, enhanced) {
  await page.locator('.jsy-navigation [href="#height-trend"]').click();
  assert.equal(await page.locator(":target").getAttribute("id"), "height-trend");
  assert.equal(await page.locator(".jsy-trend tbody tr:last-child td").textContent(), "1.6 m");
  if (enhanced) {
    await page.locator(".jsy-trend button").click();
    assert.match(await page.locator(".jsy-trend output").textContent(), /09:50 · 2.5 m/);
  }
  await page.locator('.jsy-navigation [href="#report-history"]').click();
  assert.ok(await page.locator("#report-log").isVisible());
  if (enhanced) {
    await page.getByRole("searchbox", { name: "Search entries" }).fill("Harbour");
    assert.equal(await page.getByRole("searchbox", { name: "Find a resource" }).inputValue(), "");
    assert.equal(await page.locator("#report-log .jsy-log__entry:visible").count(), 2);
  }
}

export async function verifyOperations(page, origin, enhanced) {
  for (const check of [health, capacity, trends, history, desktop, panel]) {
    await page.setViewportSize({ width: 1360, height: 940 });
    await page.goto(`${origin}/${check.name}.html`);
    await page.evaluate(() => document.fonts.ready);
    await check(page, enhanced);
  }
}
