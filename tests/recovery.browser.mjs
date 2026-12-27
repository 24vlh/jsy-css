import assert from "node:assert/strict";
import { focused, later, until, watch } from "./still.mjs";

async function live(page, enhanced) {
  const root = page.locator("#live-log");
  const stream = root.locator("[data-stream]");
  const hold = root.locator("[data-hold]");
  const add = root.locator("[data-batch]");
  const box = root.locator(".jsy-log");
  const lines = box.locator(".jsy-log__entry");
  const copy = root.locator("[data-copy-lines]");
  const source = root.locator("[name=source]");
  const query = root.locator("[name=query]");
  const manual = root.locator("textarea");
  const range = root.locator("[name=seconds]");
  assert.equal(await stream.isVisible(), enhanced);
  assert.equal(await lines.count(), 3);
  if (!enhanced) return;
  await page.bringToFront();
  await stream.click();
  await lines.nth(5).waitFor();
  await stream.click();
  assert.equal(await stream.innerText(), "Start feed");
  await add.evaluate((button) => {
    for (let i = 0; i < 20; i++) button.click();
  });
  assert.equal(await lines.count(), 60);
  const sequences = await lines.evaluateAll((rows) =>
    rows.map((row) => Number(row.dataset.sequence)),
  );
  assert.deepEqual(
    sequences,
    Array.from({ length: 60 }, (_, i) => i + 7),
  );
  assert.match(await root.locator("[data-log-count]").textContent(), /6 older/);
  const last = await lines.last().innerText();
  await box.press("Home");
  await root.locator("[data-hold-state]").waitFor();
  await until(() =>
    page.evaluate(() => document.querySelector("#live-log .jsy-log").scrollTop === 0),
  );
  await add.click();
  assert.equal(await lines.last().innerText(), last);
  assert.match(await root.locator("[data-waiting]").textContent(), /3 new/);
  await hold.press("Enter");
  assert.notEqual(await lines.last().innerText(), last);
  assert.ok(await box.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop < 2));
  await lines
    .last()
    .locator("span")
    .evaluate((el) => document.getSelection().selectAllChildren(el));
  await root.locator("[data-hold-state]").waitFor();
  await add.evaluate((button) => button.click());
  assert.match(await page.evaluate(() => document.getSelection().toString()), /message 69/);
  await range.selectOption("20");
  assert.equal(await lines.count(), 4);
  await source.selectOption("Archive");
  assert.equal(await lines.count(), 1);
  await query.fill("inventory");
  const expected = await lines
    .first()
    .evaluate((el) => [...el.children].map((n) => n.textContent).join(" "));
  await copy.click();
  await root.locator("[data-copied]").waitFor();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), expected);
  await query.fill("no matches here");
  assert.ok(await copy.isDisabled());
  assert.ok(await root.locator("[data-log-empty]").isVisible());
  await root.locator("[data-clear-log]").click();
  await focused(query);
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await copy.click();
  assert.equal((await manual.inputValue()).split("\n").length, 60);
  await root.locator("[name=machine]").selectOption({ index: 1 });
  assert.ok(await manual.isHidden());
  assert.equal(await manual.inputValue(), "");
  assert.equal(await lines.count(), 3);
  assert.doesNotMatch(await box.innerText(), /Gateway 01/);
  assert.match(await box.innerText(), /Gateway 02/);
  assert.ok(await root.locator("[data-hold-state]").isHidden());
  // Resume during the first movement of Home, before the native scroll ends.
  await add.evaluate((button) => {
    for (let i = 0; i < 19; i++) button.click();
  });
  await box.evaluate((node) => {
    node.style.scrollBehavior = "smooth";
    node.addEventListener("scroll", function resume() {
      const live = node.closest("#live-log");
      if (live.querySelector("[data-hold-state]").hidden) return;
      node.removeEventListener("scroll", resume);
      live.querySelector("[data-batch]").click();
      live.querySelector("[data-hold]").click();
    });
  });
  await box.press("Home");
  await box.locator('[data-sequence="63"]').waitFor();
  await until(() =>
    page.evaluate(() => {
      const node = document.querySelector("#live-log .jsy-log");
      return node.scrollHeight - node.clientHeight - node.scrollTop < 2;
    }),
  );
  await add.click();
  assert.equal(await lines.last().getAttribute("data-sequence"), "66");
  assert.ok(await root.locator("[data-hold-state]").isHidden());
  assert.ok(await box.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop < 2));
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await until(() =>
    page.evaluate(() => document.querySelector(".jsy-log").textContent.includes("Gateway 01")),
  );
}

async function context(page) {
  const plan = page.locator(".jsy-plan");
  const dialog = plan.locator("dialog");
  const review = plan.locator("[data-review]");
  const apply = plan.locator("[data-apply]");
  for (const [mode, changed] of [
    ["machine", /Workstation 02/],
    ["workspace", /Training/],
    ["access", /read only/],
    ["unknown", /unavailable/],
  ]) {
    await review.click();
    assert.match(
      await dialog.locator("[data-target-label]").innerText(),
      /Workstation 01 · Development/,
    );
    await dialog.locator(`[data-switch=${mode}]`).click();
    assert.match(await dialog.locator("[data-observed]").innerText(), changed);
    assert.ok(await apply.isHidden());
    const restore = dialog.locator("[data-restore-target]");
    await focused(restore);
    await restore.press("Enter");
    await apply.evaluate((el) => el.click());
    assert.ok(await dialog.isVisible());
    assert.ok(await plan.locator("[data-expired]").isVisible());
    await dialog.locator("[data-cancel]").click();
    await focused(review);
    assert.equal(await plan.locator("[data-current]").textContent(), "6 GB");
  }
  await review.click();
  await apply.click();
  assert.equal(await plan.locator("[data-verified]").textContent(), "8 GB");
}

async function finish(root) {
  await root.locator('[data-copy-result][aria-busy="false"]').waitFor();
}

async function mixed(page, enhanced) {
  const root = page.locator("[data-explorer]");
  const dialog = root.locator("dialog");
  const start = root.locator("[data-destination]");
  const submit = dialog.locator("[data-copy]");
  const items = root.locator("[data-copy-result] li");
  const failed = root.locator("[data-failed] input");
  const retry = root.locator("[data-retry]");
  assert.equal(await start.isVisible(), enhanced);
  if (!enhanced) {
    assert.equal(await page.locator("#sample .jsy-outcomes:visible li").count(), 2);
    return;
  }
  assert.equal(await root.locator("[data-count]").textContent(), "4 selected");
  await start.click();
  await dialog.locator("[data-switch=workspace]").press("Enter");
  assert.ok(await submit.isDisabled());
  await dialog.locator("[data-restore-target]").click();
  assert.ok(await submit.isDisabled());
  await dialog.locator("[data-reload]").click();
  await submit.evaluate((button) => {
    button.click();
    button.click();
  });
  assert.ok(await start.isDisabled());
  assert.equal(await root.locator("[data-total]").getAttribute("max"), "4");
  await finish(root);
  assert.deepEqual(await items.evaluateAll((rows) => rows.map((row) => row.dataset.state)), [
    "verified",
    "failed",
    "failed",
    "lost",
  ]);
  assert.deepEqual(
    await items.locator("progress").evaluateAll((bars) => bars.map((bar) => bar.value)),
    [2, 0, 0, 1],
  );
  assert.ok(await retry.isHidden());
  assert.match(await root.locator("[data-transfer]").innerText(), /^Transfer 1 /);
  await root.locator("[data-inspect]").press("Enter");
  await focused(root.locator("#copy-title"));
  assert.equal(await items.last().getAttribute("data-state"), "verified");
  assert.equal(await failed.count(), 2);
  assert.ok(await retry.isDisabled());
  await failed.first().check();
  await retry.press("Enter");
  assert.ok(await dialog.locator("[data-target]").isDisabled());
  assert.equal(await dialog.locator("legend").count(), 1);
  assert.match(await dialog.locator("legend").innerText(), /Integration tests/);
  await dialog.locator("[data-compete]").click();
  assert.ok(await submit.isDisabled());
  await dialog.locator("[data-reload]").click();
  await submit.click();
  await finish(root);
  assert.match(await root.locator("[data-transfer]").innerText(), /Transfer 2 .*retry of 1/);
  assert.equal(await items.count(), 1);
  assert.equal(await failed.count(), 1);
  assert.match(await root.locator("[data-failed]").innerText(), /Web development/);
  await failed.check();
  await retry.click();
  await submit.click();
  await finish(root);
  assert.ok(await retry.isHidden());
  assert.equal(await root.locator("[data-count]").textContent(), "0 selected");
  assert.match(await root.locator("[data-transfer]").innerText(), /Transfer 3 .*retry of 1/);
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await root.locator("[data-copy-result]").waitFor({ state: "hidden" });
  await root.locator("[data-destination]:enabled").waitFor();
  await start.click();
  assert.equal(await dialog.locator("legend").count(), 4);
  assert.match(await dialog.locator("[data-inventory]").innerText(), /empty/);
  // The copy that began before the reset writes no result afterwards.
  await watch(page);
  await submit.click();
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await later(page, 5000);
  assert.ok(await root.locator("[data-copy-result]").isHidden());
}

async function integrated(page, desktop) {
  const root = page.locator("[data-explorer]");
  const dialog = root.locator("dialog");
  const plan = page.locator(".jsy-plan");
  const check = root.locator("#resource-list input");
  const events = page.locator('#events li[data-source="Copy"]');
  const first = desktop ? "Build runner" : "North basin";
  const machine = desktop ? "Workstation" : "Gateway";
  await check.first().check();
  await check.nth(1).check();
  await root.locator("[data-destination]").click();
  await dialog.locator("[data-action]").first().selectOption("rename");
  await dialog.locator("input").first().fill("Stored <sample>");
  await dialog.locator("[data-scenario]").last().selectOption("lost");
  await dialog.locator("[data-copy]").click();
  await finish(root);
  const entry = events.first();
  assert.equal(await events.count(), 1);
  assert.match(await entry.textContent(), /pending inspection/);
  const timestamp = await entry.locator("time").getAttribute("datetime");
  await page.locator('.jsy-navigation [href="#activity"]').click();
  await entry.getByRole("link", { name: "View transfer" }).click();
  await root.locator("[data-inspect]").click();
  assert.equal(await events.count(), 1);
  assert.equal(await entry.locator("time").getAttribute("datetime"), timestamp);
  assert.doesNotMatch(await entry.textContent(), /pending inspection/);
  assert.ok((await entry.textContent()).includes(`${first} as Stored <sample> · v3 added`));
  assert.ok((await entry.textContent()).includes(machine));
  assert.equal(await entry.locator("sample").count(), 0);
  assert.match(await page.locator("#live-log .jsy-log").textContent(), /Copied to Working archive/);
  await check.nth(2).check();
  await check.nth(3).check();
  await check.nth(4).check();
  await root.locator("[data-destination]").click();
  // The access goes away right after the first file. A press from outside may come too late, because
  // the next file is copied by then.
  const revoked = root.evaluate(
    (el) =>
      new Promise((done) => {
        const button = el.querySelector("[data-interrupt] [data-switch=access]");
        const watch = new MutationObserver(() => {
          if (!el.querySelector('[data-copy-result] li[data-state="verified"]')) return;
          watch.disconnect();
          const seen = button.checkVisibility();
          button.click();
          done(seen);
        });
        watch.observe(el, { subtree: true, childList: true, attributes: true });
      }),
  );
  await dialog.locator("[data-copy]").click();
  assert.ok(await revoked, "The button for it is in view during the copy");
  assert.ok(await plan.locator("[data-review]").isDisabled());
  await root.locator("[data-context] [data-restore-target]").click();
  await finish(root);
  assert.equal(await root.locator('[data-state="blocked"]').count(), 2);
  assert.equal(await root.locator("[data-failed] input").count(), 2);
  assert.equal(await events.count(), 2);
  assert.equal(await root.locator('[data-state="verified"]').count(), 1);
  await root.locator("[data-finish]").click();
  await root.locator("[data-destination]").click();
  assert.equal(await dialog.locator("legend").count(), 2);
  await dialog.locator("[data-cancel]").click();
}

export async function verifyRecovery(page, origin, enhanced) {
  await page.setViewportSize({ width: 1340, height: 940 });
  await page.goto(`${origin}/live-logs.html`);
  await live(page, enhanced);
  await page.goto(`${origin}/transfers.html`);
  await mixed(page, enhanced);
  if (!enhanced) return;
  await page.goto(`${origin}/plan.html`);
  await context(page);
  for (const [file, hash] of [
    ["desktop", "snapshots"],
    ["panel", "reports"],
  ]) {
    await page.goto(`${origin}/${file}.html#${hash}`);
    await integrated(page, file === "desktop");
  }
}
