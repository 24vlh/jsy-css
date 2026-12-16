import assert from "node:assert/strict";

async function focused(locator) {
  assert.ok(await locator.evaluate((el) => document.activeElement === el), String(locator));
}

async function changes(page) {
  const rows = page.locator("#sample .jsy-comparison__row");
  assert.equal(await rows.count(), 6);
  const conflict = page.locator("#sample .jsy-comparison__row--conflict");
  assert.deepEqual(await conflict.locator("dd").allTextContents(), ["12 GB", "16 GB", "20 GB"]);
  const stacked = () =>
    conflict.evaluate((row) => {
      const values = Array.from(row.querySelectorAll("dd"));
      return values[0].getBoundingClientRect().bottom < values[1].getBoundingClientRect().top;
    });
  assert.ok(!(await stacked()));
  await page.locator("#sample .jsy-comparison").evaluate((el) => {
    el.dir = "rtl";
    el.style.inlineSize = "18em";
  });
  assert.ok(await stacked());
  await page.emulateMedia({ forcedColors: "active" });
  assert.equal(await conflict.evaluate((el) => getComputedStyle(el).outlineStyle), "dashed");
  await page.emulateMedia({ forcedColors: "none" });
}

async function dependencies(page) {
  const branch = page.locator("#sample .jsy-dependencies__children").first();
  assert.equal(await branch.locator("li").count(), 2);
  const link = branch.getByRole("link");
  await branch.locator("summary").press("Space");
  assert.ok(await link.isHidden());
  await branch.locator("summary").press("Enter");
  assert.match(await link.getAttribute("href"), /panel\.html#report-history$/);
}

async function plan(page, enhanced) {
  const sample = page.locator("#sample .jsy-plan");
  const values = sample.locator(".jsy-comparison dd");
  const select = sample.locator("select");
  const review = sample.locator("[data-review]");
  const apply = sample.locator("[data-apply]");
  const steps = sample.locator('li[aria-current="step"]');
  const dialog = sample.locator("dialog");
  assert.deepEqual(await values.allTextContents(), ["6 GB", "6 GB", "8 GB"]);
  assert.equal(await review.isVisible(), enhanced);
  assert.equal(await sample.locator("[data-preview]").isVisible(), !enhanced);
  if (!enhanced) {
    assert.equal(await sample.locator("button:visible,select:visible,input:visible").count(), 0);
    return;
  }
  await select.selectOption("6 GB");
  assert.ok(await review.isDisabled());
  assert.match(await sample.locator("output").textContent(), /different value/);
  await select.selectOption("12 GB");
  await sample.locator("summary").click();
  const lock = sample.locator("[data-locked]");
  await lock.check();
  assert.ok(await review.isDisabled());
  await lock.uncheck();
  await review.press("Enter");
  await focused(dialog.locator("h3"));
  assert.match(await steps.textContent(), /Review/);
  assert.equal(await apply.textContent(), "Apply 12 GB");
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await focused(review);
  assert.deepEqual(await values.allTextContents(), ["6 GB", "6 GB", "12 GB"]);
  await review.click();
  await sample.locator("[data-cancel]").click();
  await focused(review);
  assert.equal(await select.inputValue(), "12 GB");

  // Restoring access cannot reactivate a previously invalidated review.
  await review.click();
  await lock.evaluate((input) => {
    for (const checked of [true, false]) {
      input.checked = checked;
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });
  assert.ok(await apply.isHidden());
  await sample.locator("[data-cancel]").click();
  await review.click();
  await sample.locator("[data-external]").click();
  assert.ok(await apply.isHidden());
  assert.match(await sample.locator('[role="alert"]').textContent(), /expired/);
  await sample.locator("[data-cancel]").click();
  assert.deepEqual(await values.allTextContents(), ["6 GB", "8 GB", "12 GB"]);
  assert.ok(await review.isDisabled());
  const refresh = sample.locator("[data-refresh]");
  await focused(refresh);
  await refresh.press("Enter");
  await focused(select);
  assert.deepEqual(await values.allTextContents(), ["8 GB", "8 GB", "12 GB"]);

  await sample.locator("[data-failure]").check();
  await review.click();
  assert.ok(await dialog.locator("[data-warning]").isVisible());
  await apply.click();
  const result = sample.locator("[data-result]");
  await focused(result.locator("h4"));
  assert.match(await result.locator("h4").textContent(), /failed/);
  assert.equal(await result.locator("[data-verified]").textContent(), "8 GB");
  const failed = Number(await result.locator("[data-receipt]").textContent());
  await result.locator("button").click();
  assert.equal(await select.inputValue(), "12 GB");
  assert.ok(!(await sample.locator("[data-failure]").isChecked()));
  await review.click();
  await apply.click();
  assert.match(await steps.textContent(), /Result/);
  assert.equal(Number(await result.locator("[data-receipt]").textContent()), failed + 1);
  assert.equal(await result.locator("[data-verified]").textContent(), "12 GB");
  assert.equal(await result.locator("h4").textContent(), "Change verified");
  assert.doesNotMatch(await page.locator(".source code").textContent(), /Apply 12 GB/);
  await result.locator("button").click();
  assert.ok(await review.isDisabled());
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await sample.locator("details:not([open])").waitFor();
  assert.deepEqual(await values.allTextContents(), ["6 GB", "6 GB", "8 GB"]);
  assert.ok(await review.isEnabled());
}

async function desktop(page, enhanced) {
  const plan = page.locator("#memory");
  const build = page.locator("#env-build");
  const value = build.locator("[data-plan-value]");
  const review = plan.locator("[data-review]");
  await page.locator('[href="#env-build"]').click();
  if (enhanced) await build.locator("[data-power]").click();
  await build.locator('[href="#memory"]').click();
  await plan.waitFor();
  assert.equal(await review.isVisible(), enhanced);
  if (!enhanced) return;
  assert.ok(await review.isDisabled());
  assert.match(await plan.locator("output").textContent(), /Stop Build runner/);
  await plan.locator('[href="#environments"]').click();
  await build.locator("[data-power]").click();
  await build.locator('[href="#memory"]').click();
  await review.click();
  await page.goBack();
  await page.locator("#environments").waitFor();
  assert.ok(await plan.locator("dialog").isHidden());
  await focused(page.locator("#environments"));
  await build.locator('[href="#memory"]').click();
  await plan.locator("summary").click();
  await plan.getByLabel("Lose the response").check();
  await review.click();
  await plan.locator("[data-apply]").evaluate((button) => {
    button.click();
    button.click();
  });
  assert.equal(await value.textContent(), "6 GB");
  const receipt = plan.locator("[data-receipt]");
  const original = await receipt.textContent();
  assert.equal(await plan.locator("[data-verified]").textContent(), "Unknown");
  const entry = page.locator('#events li[data-source="Memory"]');
  assert.equal(await entry.count(), 1);
  assert.equal(await entry.getAttribute("data-review-id"), original);
  const timestamp = await entry.locator("time").getAttribute("datetime");
  assert.ok(await review.isHidden());
  await plan.locator('[href="#environments"]').click();
  await build.waitFor();
  assert.match(await build.locator("[data-plan-pending]").innerText(), /last verified.*pending/);
  assert.equal(await build.locator('[href="#memory"]').innerText(), "Inspect memory change");
  assert.match(await page.locator("#event").textContent(), /Pending inspection.*6 GB → 8 GB/);
  await build.locator("[data-power]").click();
  await page.locator('#environments [href="#activity"]').click();
  await page.locator("#activity select").selectOption("Memory");
  const search = page.locator("#activity input");
  await search.fill("pending");
  await entry.getByRole("link", { name: "Inspect this attempt" }).press("Enter");
  await plan.waitFor();
  assert.ok(await review.isHidden());
  await plan.getByRole("button", { name: "Inspect result" }).click();
  assert.equal(await receipt.textContent(), original);
  assert.equal(await plan.locator("[data-verified]").textContent(), "8 GB");
  assert.equal(await value.textContent(), "8 GB");
  assert.equal(await build.locator("[data-plan-pending]").getAttribute("hidden"), "");
  assert.equal(await build.locator('[href="#memory"]').textContent(), "Change memory");
  assert.equal(await entry.count(), 1);
  assert.equal(await entry.locator("time").getAttribute("datetime"), timestamp);
  await plan.locator('[href="#activity"]').click();
  await page.locator("#activity").waitFor();
  assert.match(await page.locator("#activity output").textContent(), /No matches/);
  await search.fill("verified");
  assert.match(await page.locator("#events li:visible strong").textContent(), /verified.*8 GB/);
  await page.reload();
  assert.equal(await value.textContent(), "6 GB");
}

async function panel(page, enhanced) {
  const report = page.locator("#report-log");
  const original = await report.textContent();
  const plan = page.locator(".jsy-plan");
  await page.locator('.jsy-navigation [href="#schedule"]').click();
  const review = plan.locator("[data-review]");
  assert.equal(await review.isVisible(), enhanced);
  if (!enhanced) return;
  await page.setViewportSize({ width: 320, height: 680 });
  await page.locator("#sample").evaluate((el) => (el.dataset.jsyScale = "200"));
  await plan.locator("summary").click();
  await plan.getByLabel("Lose the response").check();
  await review.click();
  const dialog = plan.locator("dialog");
  assert.ok(await dialog.evaluate((el) => el.scrollWidth === el.clientWidth && el.scrollTop === 0));
  await dialog.locator("[data-apply]").press("Enter");
  assert.equal(await page.locator("[data-plan-value]").textContent(), "10 min");
  assert.match(await page.locator("[data-plan-pending]").innerText(), /Review 1 pending/);
  const entries = page.locator('#events li[data-source="Schedule"]');
  assert.match(await entries.innerText(), /Pending inspection.*10 min → 5 min/);
  await page.getByRole("link", { name: "View activity" }).first().click();
  await entries.locator('[href="#schedule"]').press("Enter");
  await plan.getByRole("button", { name: "Inspect result" }).press("Enter");
  assert.ok(await page.locator("[data-plan-pending]").isHidden());
  assert.match(await entries.innerText(), /Review 1 · Read back 5 min/);
  assert.equal(await page.locator("[data-plan-value]").textContent(), "5 min");
  assert.equal(await report.textContent(), original);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
  await plan.locator("[data-edit]").click();
  await plan.locator("select").selectOption("30 min");
  await plan.locator("[data-failure]").check();
  await review.click();
  await dialog.locator("[data-apply]").click();
  assert.equal(await entries.count(), 2);
  assert.match(await entries.first().innerText(), /Write failed.*5 min → 30 min/);
  assert.match(await entries.first().innerText(), /Review 2 · Read back 5 min/);
  assert.equal(await page.locator("[data-plan-value]").textContent(), "5 min");
  assert.equal(await report.textContent(), original);
  await plan.locator("[data-edit]").click();
  await review.click();
  // Change the observation without a form event. Submission must still recheck it.
  await page.locator("[data-plan-value]").evaluate((el) => (el.textContent = "15 min"));
  await dialog.locator("[data-apply]").click();
  assert.ok(await dialog.locator("[data-expired]").isVisible());
  assert.equal(await page.locator("[data-plan-value]").textContent(), "15 min");
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
}

export async function verifyPlans(page, origin, enhanced) {
  for (const check of [changes, dependencies, plan, desktop, panel]) {
    await page.setViewportSize({ width: 1360, height: 940 });
    await page.goto(`${origin}/${check.name}.html`);
    await page.evaluate(() => document.fonts.ready);
    await check(page, enhanced);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
}
