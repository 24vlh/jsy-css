import assert from "node:assert/strict";

async function scope(page, root) {
  const count = root.locator("#admin-count");
  const check = (id) => root.locator(`[data-report="${id}"] input`);
  assert.equal(await count.innerText(), "3 checked · 1 outside this page");
  const details = root.locator('[data-report="H03"] button');
  await details.press("Enter");
  assert.match(await root.locator("dialog").innerText(), /Bridge traffic/);
  await page.keyboard.press("Escape");
  assert.ok(await details.evaluate((el) => el === document.activeElement));
  assert.ok(!(await check("H03").isChecked()));
  await check("H03").press("Space");
  await root.locator("#next-page").click();
  await check("H05").check();
  await root.locator("#team").selectOption("Studio");
  assert.equal(await count.innerText(), "5 checked · 3 outside this page");
  await root.locator("#drop-hidden").click();
  assert.equal(await count.innerText(), "2 checked · 0 outside this page");
  await root.locator("#find-report").fill("missing");
  assert.match(await root.locator("#result-count").innerText(), /No matches/);
  await root.locator("#prepare").press("Enter");
  assert.equal(await root.locator("#review-items li").count(), 2);
  assert.match(await root.locator("#review-items").innerText(), /H02.*outside page/);
  await page.keyboard.press("Escape");
  assert.equal(await root.locator("#attempt-count").innerText(), "0");
  await root.locator("#restart-admin").click();

  const proof = root.locator("#proof");
  const apply = root.locator("#apply-schedule");
  const space = root.locator("#admin-space");
  const again = root.locator("#refresh-review");
  await root.locator("#prepare").click();
  await proof.fill("incorrect marker");
  await apply.press("Enter");
  assert.equal(await proof.getAttribute("aria-invalid"), "true");
  assert.equal(await root.locator("#attempt-count").innerText(), "0");
  await proof.fill("WEEKLY");
  await space.selectOption("lagoon");
  assert.equal(await proof.inputValue(), "");
  assert.match(await root.locator("#review-origin").innerText(), /Harbour/);
  assert.ok(await apply.isDisabled());
  assert.ok(await again.isHidden());
  await space.selectOption("harbour");
  assert.ok(await apply.isDisabled());
  await again.click();
  await proof.fill("WEEKLY");
  await root.locator("#change-revision").click();
  assert.equal(await proof.inputValue(), "");
  assert.ok(await apply.isDisabled());
  assert.doesNotMatch(await root.locator("#review-revision").innerText(), /Fresh/);
  await again.click();
  assert.match(await root.locator("#review-origin").innerText(), /Revision 2/);
  await proof.fill("WEEKLY");
  // A suspended tab may reach the deadline before the expiry timer runs.
  await apply.evaluate((el) => {
    const now = Date.now;
    try {
      Date.now = () => now() + 121000;
      el.click();
    } finally {
      Date.now = now;
    }
  });
  assert.equal(await proof.inputValue(), "");
  assert.ok(await apply.isDisabled());
  assert.equal(await root.locator("#attempt-count").innerText(), "0");
  await again.click();
  await proof.fill("WEEKLY");
  await apply.evaluate((el) => {
    el.click();
    el.click();
  });
  assert.equal(await root.locator("#attempt-count").innerText(), "1");
}

async function attempts(page, root) {
  const activity = root.locator("#activity");
  const account = root.locator("#admin-account");
  const open = (id) => root.locator("#attempts button").filter({ hasText: id }).click();
  const outcome = (id) => root.locator(`[data-outcome="${id}"]`);
  const press = (label) => root.getByRole("button", { name: label, exact: true }).press("Enter");
  const result = root.locator("#receipt-count");
  assert.match(await result.innerText(), /3 submitted/);
  await activity.click();
  await open("R101");
  await root.locator("#results").click();
  assert.equal(await result.innerText(), "1 verified · 1 busy · 1 unknown");
  assert.equal(await outcome("H01").locator("button").count(), 0);
  await press("Simulate wrong target");
  assert.match(await root.locator("#receipt-message").innerText(), /ignored/);
  assert.match(await outcome("H04").innerText(), /Unknown/);
  await root.locator("#close-receipt").click();
  await root.locator("#admin-space").selectOption("lagoon");
  await activity.click();
  assert.ok(await root.locator("#no-receipts").isVisible());
  await root.locator("#admin-space").selectOption("harbour");
  await activity.click();
  await open("R101");
  await press("Receive matching report");
  await press("Simulate failed check");
  assert.match(await outcome("H04").innerText(), /Daily · 09:00/);
  await press("Check availability");
  await press("Review retry");
  assert.equal(await root.locator("#review-items li").count(), 1);
  assert.match(await root.locator("#review-items").innerText(), /Tide watch/);
  await root.locator("#proof").fill("WEEKLY");
  await press("Apply weekly schedule");
  assert.match(await root.locator("#receipt-name").innerText(), /R102 · Retry of R101/);
  await press("Check results");
  assert.equal(await result.innerText(), "1 verified");
  await activity.click();
  await open("R101");
  await press("Verify schedule");
  assert.equal(await result.innerText(), "2 verified · 1 retried");
  await root.locator("#receipt-log summary").click();
  assert.doesNotMatch(await root.locator("#receipt-log").innerText(), /incorrect marker|WEEKLY/);
  await press("Open R102");
  await root.locator("#schedules").click();
  await root.locator("#next-page").click();
  assert.match(await root.locator('[data-report="H04"]').innerText(), /Weekly/);
  await account.selectOption("reader");
  assert.ok(await root.locator("#prepare").isHidden());
  assert.equal(await root.locator("#report-rows input:enabled").count(), 0);
  assert.doesNotMatch(await root.textContent(), /R101|R102/);
  await activity.click();
  assert.ok(await root.locator("#no-receipts").isVisible());
  await account.selectOption("offline");
  assert.match(await root.locator("#admin-notice").innerText(), /confirmation unavailable/);
  assert.ok(await root.locator("#reports").isHidden());
  await account.selectOption("editor");
  await activity.click();
  assert.equal(await root.locator("#attempts li").count(), 2);
  await page.setViewportSize({ width: 390, height: 800 });
  await root.locator("#schedules").click();
  assert.ok(await root.locator(".jsy-table__label").first().isVisible());
  assert.ok(
    await root.locator(".jsy-table-scroll").evaluate((el) => el.clientWidth === el.scrollWidth),
  );
}

async function reports(page, root) {
  const excerpt = root.locator("#excerpt code");
  const copy = root.locator("#copy-events");
  const status = root.locator("#copy-result");
  const review = root.locator("#preview-events");
  const pause = root.locator("#pause-feed");
  const rows = root.locator("#event-list li");
  const original = "09:10:00 · E101 · Weekly delivery requested";
  assert.deepEqual((await root.locator("#event-list time").allTextContents()).slice(0, 2), [
    "09:10:00",
    "09:10:00",
  ]);
  await rows.first().locator("input").check();
  await review.click();
  assert.equal(await excerpt.textContent(), original);
  await pause.click();
  await root.locator("#receive-event").click();
  assert.equal(await rows.first().getAttribute("data-event"), "E101");
  assert.ok(await copy.isDisabled());
  await pause.click();
  assert.equal(await rows.first().getAttribute("data-event"), "E102");
  assert.equal(await root.locator("#event-list input:checked").count(), 0);
  assert.match(await root.locator("#event-count").innerText(), /1 outside/);
  await root.locator("#search-events").fill("E999");
  assert.match(await root.locator("#matches").innerText(), /No matches in this report/);
  await review.click();
  await page.bringToFront();
  await copy.click();
  await status.filter({ hasText: "copied" }).waitFor();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), original);
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await copy.press("Enter");
  await status.filter({ hasText: "unavailable" }).waitFor();
  assert.equal(await page.evaluate(() => window.getSelection().toString()), original);
  await root.locator("#clear-excerpt").click();
  assert.ok(await excerpt.isHidden());
  assert.equal(await rows.count(), 4);
  // When the report scrolls vertically, retain the first surviving event's
  // position as an older entry rolls off the top.
  await page.setViewportSize({ width: 320, height: 820 });
  await page.goto(new URL("?scale=200&appearance=contrast", page.url()).href);
  await page.evaluate(() => document.fonts.ready);
  await pause.click();
  await root.locator("#receive-event").click();
  const list = root.locator("#event-list");
  await list.evaluate((el) => {
    el.scrollTop = el.children[0].offsetHeight + 30;
  });
  const offset = () =>
    list.evaluate(
      (el) =>
        el.querySelector('[data-event="E102"]').getBoundingClientRect().top -
        el.getBoundingClientRect().top,
    );
  const top = await offset();
  assert.ok(await list.evaluate((el) => el.scrollTop > 0));
  await pause.click();
  assert.ok(Math.abs((await offset()) - top) < 1);
}

export async function verifyAdministration(page, origin, scripts) {
  const size = page.viewportSize();
  const root = page.locator("#sample");
  for (const id of ["administration", "activity-reports"]) {
    await page.setViewportSize({ width: 1400, height: 940 });
    await page.goto(`${origin}/${id}.html?theme=blue&appearance=light&scale=100`);
    if (!scripts) {
      assert.ok(await root.locator("p:visible").first().isVisible());
      assert.equal(await root.locator(":is(input,button,select):visible").count(), 0);
      assert.equal(await page.locator(".jsy-manual__stage > .jsy:visible:not(#sample)").count(), 2);
    } else if (id === "administration") {
      await scope(page, root);
      await attempts(page, root);
    } else await reports(page, root);
  }
  await page.setViewportSize(size);
}
