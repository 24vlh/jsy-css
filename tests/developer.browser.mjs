import assert from "node:assert/strict";

async function files(page, origin, scripts) {
  await page.goto(`${origin}/project.html?theme=blue&appearance=light`);
  const root = page.locator("#sample");
  const search = root.locator("#find-file");
  const tree = root.locator(".jsy-project__tree");
  const rows = root.locator("#files tbody tr:visible");
  assert.equal(await search.isVisible(), scripts);
  if (!scripts) {
    await tree.locator('[href="#sampling"]').press("Enter");
    await root.locator("#sampling:target").waitFor();
    assert.ok(await root.locator("#changes del").isVisible());
    return;
  }
  await search.fill("CONFIG");
  assert.equal(await rows.count(), 2);
  assert.equal(await tree.locator("a[data-match]:visible").count(), 2);
  await tree.locator('[href="#sampling"]').press("Enter");
  await root.locator("#sampling:focus").waitFor();
  assert.equal(await tree.locator("[aria-current]").innerText(), "sampling.ini");
  await root.locator('#sampling [href="#changes"]').click();
  assert.equal(await root.locator("#changes del").innerText(), "− interval = 30");
  assert.equal(await root.locator("#changes ins").first().innerText(), "+ interval = 15");
  await page.goBack();
  await root.locator("#sampling").waitFor();
  await root.locator('#sampling [href="#files"]').click();
  assert.equal(await search.inputValue(), "CONFIG");
  await search.fill("other path");
  assert.ok(await root.locator("[data-empty]").isVisible());
  assert.equal(await rows.count(), 0);
  await root.locator("[data-filter] button").click();
  assert.equal(await rows.count(), 4);
  await page.setViewportSize({ width: 390, height: 810 });
  assert.equal(await root.getByRole("columnheader").count(), 3);
  assert.equal(await root.getByRole("rowheader").count(), 4);
  assert.ok(
    await root.locator(".jsy-table-scroll").evaluate((el) => el.clientWidth >= el.scrollWidth),
  );
  const toggle = root.locator(".jsy-project__toggle");
  await toggle.press("Enter");
  await search.press("Escape");
  assert.ok(await toggle.evaluate((el) => document.activeElement === el));
  assert.ok(await tree.isHidden());
}

async function reference(page, origin, scripts) {
  await page.goto(`${origin}/tool-reference.html#disk-list`);
  const root = page.locator("#sample");
  assert.equal(await root.locator('[data-pane="setup"]').count(), 0);
  assert.ok(await root.locator("#disk-list").isVisible());
  assert.equal(await root.locator("#disk-list button").count(), 0);
  await root.locator('#disk-list [href="#migration"]').click();
  await root.locator("#migration summary").press("Space");
  assert.ok(await root.locator("#migration .jsy-disclosure__body").isVisible());
  if (!scripts) return;
  const search = root.locator("#find-tool");
  await search.fill("storage");
  await root.locator('#migration [href="#tools"]').click();
  assert.equal(await root.locator("[data-row]:visible").count(), 2);
  await root.locator('#tools [href="#disk-list"]:visible').click();
  await page.goBack();
  await root.locator("#tools").waitFor();
  assert.equal(await search.inputValue(), "storage");
  await search.fill("not present");
  assert.ok(await root.locator("[data-empty]").isVisible());
  await root.locator("[data-filter] button").click();
  const book = root.locator("#book-check");
  await book.locator("summary").click();
  const version = book.locator("select");
  const check = book.locator("button");
  const match = book.locator("a");
  await check.click();
  await match.waitFor();
  await version.selectOption("older");
  assert.ok(await match.isHidden());
  await check.click();
  await book.locator("output").filter({ hasText: "differs" }).waitFor();
  assert.ok(await match.isHidden());
  await version.selectOption("missing");
  await check.click();
  assert.match(await book.locator("output").textContent(), /Checking/);
  await check.filter({ hasText: "Retry" }).waitFor();
  assert.ok(await match.isHidden());
  assert.equal(await root.locator("[data-row]:visible").count(), 4);
}

async function manual(page, origin, scripts) {
  await page.goto(`${origin}/installation.html?appearance=dark&theme=blue`);
  const root = page.locator("#sample");
  const get = (selector) => root.locator(selector);
  const click = (selector) => get(selector).click();
  assert.equal(await get("#routes").isVisible(), scripts);
  if (!scripts) {
    await click('#route [href="#requirements"]');
    assert.equal(await get("#requirements pre:visible").count(), 2);
    await click("#open-disks");
    await get("#disk-list:target").waitFor();
    assert.ok(await get("#summary-panel").isHidden());
    return;
  }
  const pages = page.context().pages().length;
  const steps = get("#step-index");
  const review = get("#review-status");
  const approve = get("#approve-plan");
  const source = get("#source-plan");
  const ready = get("#ready");
  const kit = get("#kit-name");
  await get('[value="manual-plan"]').check();
  await click('#route [href="#requirements"]');
  assert.equal(await steps.locator("a:visible").count(), 4);
  assert.equal(await steps.locator("[aria-current=step]").textContent(), "2. Prerequisites");
  const preview = get("[data-preview]");
  await get(".jsy-code select").selectOption({ index: 1 });
  await preview.click();
  await click("dialog [data-copy]");
  await get("dialog output").filter({ hasText: "Copied" }).waitFor();
  assert.equal(
    await page.evaluate(() => navigator.clipboard.readText()),
    await get("dialog pre:visible code").textContent(),
  );
  await page.keyboard.press("Escape");
  await get("[data-preview]:focus").waitFor();
  assert.ok(!(await ready.isChecked()));
  await ready.check();
  await click('#requirements [href="#manual-plan"]');
  await kit.fill("Example coast");
  await get("#open-disks").press("Enter");
  await get("#disk-list:focus").waitFor();
  await get("#find-tool").fill("input");
  await click('[data-match][href="#inputs"]');
  await get("#find-tool").fill("storage");
  await click('[data-match][href="#migration"]');
  await click("[data-help]");
  await page.keyboard.press("Escape");
  assert.ok(await get("[data-help]:focus").isVisible());
  await page.setViewportSize({ width: 390, height: 810 });
  await click("[data-return] a");
  assert.ok(await get("#open-disks:focus").isVisible());
  assert.equal(await kit.inputValue(), "Example coast");
  assert.equal(await get("#extra-disks").inputValue(), "one");
  assert.equal(await steps.locator("[aria-current=step]").getAttribute("href"), "#manual-plan");
  await page.goBack();
  await get("#migration").waitFor();
  await page.goForward();
  await get("#open-disks:focus").waitFor();
  assert.equal(await kit.inputValue(), "Example coast");
  assert.ok(!JSON.stringify(await page.evaluate(() => history.state)).includes("Example coast"));
  await click("#open-disks");
  await page.goBack();
  await get("#open-disks:focus").waitFor();
  assert.equal(await kit.inputValue(), "Example coast");
  await page.setViewportSize({ width: 1380, height: 940 });
  await page.locator(".guide-reset").click();
  assert.ok(await ready.isChecked());
  assert.equal(await kit.inputValue(), "Example coast");
  assert.equal(await get("#extra-disks").inputValue(), "one");
  await click('#manual-plan [href="#review"]');
  await approve.click();
  assert.match(await review.textContent(), /Review recorded/);
  await click('#review [href="#migration"]');
  await click("#expire-away");
  await click("[data-return] a");
  assert.match(await review.textContent(), /expired/);
  assert.ok(await approve.isDisabled());
  await click('#review [href="#requirements"]');
  await ready.check();
  await click('#step-index [href="#route"]');
  await get('[value="plan-file"]').check();
  await click('#step-index [href="#plan-file"]');
  const retained = get("#retained");
  await click("#import-plan");
  assert.match(await retained.textContent(), /2 extra disks · Basin, Pier/);
  await click('#plan-file [href="#review"]');
  await approve.click();
  await click('#review [href="#plan-file"]');
  for (const [choice, problem] of [
    ["conflict", "Conflict"],
    ["unknown", "Unsupported"],
  ]) {
    await source.selectOption(choice);
    await click("#import-plan");
    assert.ok((await get("#import-status").textContent()).includes(problem));
    assert.match(await retained.textContent(), /2 extra disks/);
    await click('#plan-file [href="#review"]');
    assert.ok(await approve.isDisabled());
    assert.doesNotMatch(await review.textContent(), /recorded/);
    await click('#review [href="#plan-file"]');
  }
  await click("#restore-plan");
  assert.equal(await source.inputValue(), "pair");
  await source.selectOption("empty");
  await click("#import-plan");
  await click('#plan-file [href="#review"]');
  assert.match(await get("#summary-plan").textContent(), /0 extra disks/);
  await approve.click();
  await click('#review [href="#route"]');
  await get('[value="manual-plan"]').check();
  await click('#step-index [href="#manual-plan"]');
  assert.equal(await kit.inputValue(), "Example coast");
  await click('#manual-plan [href="#review"]');
  assert.match(await get("#summary-plan").textContent(), /1 extra disk · Basin$/);
  assert.ok(await approve.isEnabled());
  assert.equal(page.context().pages().length, pages);
  await page.getByRole("combobox", { name: "Example text size" }).selectOption("200");
  assert.doesNotMatch(await page.locator(".source code").textContent(), /Example coast/);
  assert.doesNotMatch(page.url(), /Example|coast/);
}

async function denied(page, origin) {
  const alternate = await page.context().newPage();
  try {
    await alternate.addInitScript(() =>
      Object.defineProperty(navigator, "clipboard", { value: undefined }),
    );
    await alternate.goto(`${origin}/example-installation.html#requirements`);
    await alternate.locator(".jsy-code select").selectOption({ index: 1 });
    await alternate.locator("[data-preview]").click();
    await alternate.locator("dialog [data-copy]").click();
    const selected = await alternate.evaluate(() => getSelection().toString());
    assert.equal(selected, await alternate.locator("dialog pre:visible code").textContent());
    assert.deepEqual(JSON.parse(selected).disks, ["Basin", "Pier"]);
    await alternate.keyboard.press("Escape");
    await alternate.locator("[data-preview]:focus").waitFor();
    assert.ok(!(await alternate.locator("#ready").isChecked()));
  } finally {
    await alternate.close();
  }
}

export async function verifyDeveloper(page, origin, scripts) {
  const initial = page.viewportSize();
  const wide = { width: 1380, height: 940 };
  await page.setViewportSize(wide);
  await files(page, origin, scripts);
  await page.setViewportSize(wide);
  await reference(page, origin, scripts);
  await manual(page, origin, scripts);
  if (scripts) await denied(page, origin);
  await page.setViewportSize(initial);
}
