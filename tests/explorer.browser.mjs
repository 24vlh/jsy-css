import assert from "node:assert/strict";

async function focused(locator) {
  assert.ok(await locator.evaluate((el) => el === document.activeElement));
}

async function nativeExamples(page, origin) {
  await page.goto(`${origin}/collection.html`);
  const root = page.locator("#sample");
  const check = root.getByLabel("Select change comparison");
  const folder = root.locator("summary").first();
  const current = root.locator('[aria-current="true"]');
  assert.equal(await current.textContent(), "Collections Current");
  await check.press("Space");
  await folder.press("Enter");
  assert.ok(await check.isHidden());
  await folder.press("Enter");
  assert.ok(await check.isChecked());
  assert.equal(await current.count(), 1);
  await page.goto(`${origin}/versions.html`);
  const pair = root.locator(".jsy-comparison__values--pair").first();
  assert.deepEqual(await pair.locator("dd").allTextContents(), ["4 GB", "6 GB"]);
  const columns = () =>
    pair.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
  assert.equal(await columns(), 2);
  await root.locator("summary").last().press("Space");
  const incomplete = root.locator(".jsy-comparison__row").last();
  assert.ok(await incomplete.isVisible());
  assert.match(await incomplete.innerText(), /Unknown/);
  assert.deepEqual(await incomplete.locator("dd").allTextContents(), ["Not recorded", "Debian"]);
  await page.setViewportSize({ width: 320, height: 740 });
  assert.equal(await columns(), 1);
}

async function inspect(page, enhanced) {
  const box = page.getByLabel("Select Build runner");
  const link = page.locator('[href="#resource-docs"]');
  const build = page.locator("#resource-build");
  const docs = page.locator("#resource-docs");
  if (!enhanced) {
    assert.ok(await box.isHidden());
    assert.ok(await page.locator("[data-tools]").isHidden());
    assert.equal(await page.locator("[data-explorer] article:visible").count(), 5);
    await link.press("Enter");
    await focused(docs);
    assert.ok(await build.isVisible());
    await docs.locator("[data-return]").press("Enter");
    await focused(page.locator("#resource-list"));
    return;
  }
  const count = page.locator("[data-count]");
  const search = page.getByRole("searchbox", { name: "Find a resource" });
  const review = page.locator("[data-destination]");
  assert.ok(await review.isDisabled());
  await box.press("Space");
  await link.press("Enter");
  await focused(docs);
  assert.ok(await box.isChecked());
  assert.equal(await link.getAttribute("aria-current"), "true");
  assert.ok(await build.isHidden());
  await docs.locator("[data-return]").press("Enter");
  await focused(link);
  await page.locator("#folder-0").press("Space");
  await page.waitForFunction(() =>
    document.querySelector("[data-count]").textContent.includes("hidden"),
  );
  assert.equal(await count.textContent(), "1 selected · 1 hidden");
  await search.fill("missing");
  assert.ok(await page.locator("[data-empty]").isVisible());
  assert.equal(await page.locator("[data-explorer] article:visible").count(), 0);
  await search.fill("doc");
  await docs.locator('[href="#folder-1"]').click();
  await focused(page.locator("#folder-1"));
  assert.equal(await search.inputValue(), "");
  await search.fill("doc");
  await page.getByLabel("Select Documentation").check();
  assert.equal(await count.textContent(), "2 selected · 1 hidden");
  await review.press("Enter");
  const dialog = page.locator("[data-explorer] dialog");
  await focused(dialog.locator("h3"));
  assert.equal(await dialog.locator("fieldset").count(), 2);
  await page.keyboard.press("Escape");
  await focused(review);
  assert.equal(await count.textContent(), "2 selected · 1 hidden");
  await review.click();
  const action = dialog.locator("[data-action]").first();
  const input = dialog.locator("input").first();
  const copy = dialog.locator("[data-copy]");
  assert.equal(await action.inputValue(), "");
  assert.ok(await copy.isDisabled());
  await action.selectOption("rename");
  for (const bad of ["   ", "BUILD runner", " documentation "]) {
    await input.fill(bad);
    assert.equal(await input.getAttribute("aria-invalid"), "true");
    assert.ok(await copy.isDisabled());
  }
  await input.fill("Build runner (v3)");
  assert.ok(await copy.isEnabled());
  await dialog.locator("[data-compete]").click();
  assert.ok(await copy.isDisabled());
  const refresh = dialog.locator("[data-reload]");
  await focused(refresh);
  await refresh.click();
  assert.match(await dialog.locator("[data-inventory]").textContent(), /Incoming copy/);
  assert.equal(await action.inputValue(), "");
  await action.selectOption("rename");
  await input.fill("Runner <demo>");
  await page.evaluate(() => {
    document.addEventListener(
      "filed",
      (event) => {
        window.receipt = event.detail;
      },
      { once: true },
    );
  });
  await copy.click();
  await page.locator('[data-copy-result][aria-busy="false"]').waitFor();
  const receipt = await page.evaluate(() => window.receipt);
  assert.equal(receipt.destination, "Working archive");
  assert.deepEqual(
    receipt.items.map(({ id, name, version, action }) => [id, name, version, action]),
    [
      ["resource-build", "Runner <demo>", "v3", "rename"],
      ["resource-docs", "Documentation", "v3", "copy"],
    ],
  );
  await focused(page.locator("#copy-title"));
  const result = page.locator("[data-copy-result]");
  assert.equal(await result.locator("li").count(), 2);
  assert.match(await result.innerText(), /Runner <demo>/);
  assert.equal(await result.locator("demo").count(), 0);
  assert.ok(await review.isDisabled());
  await search.fill("Build");
  await box.check();
  await review.click();
  assert.ok(await action.isDisabled());
  assert.ok(await copy.isDisabled());
  assert.match(await dialog.locator("legend").textContent(), /Already copied as Runner <demo>/);
  await dialog.locator("[data-target]").selectOption("Handoff");
  assert.equal(await action.inputValue(), "copy");
  assert.ok(await copy.isEnabled());
  // A stale selection between review and confirmation must stop the write.
  await box.evaluate((el) => {
    el.checked = false;
  });
  await copy.click();
  assert.ok(await dialog.isVisible());
  assert.ok(await copy.isDisabled());
  await dialog.locator("[data-cancel]").click();
  assert.equal(await count.textContent(), "0 selected");
  assert.ok(await link.isHidden());
  await box.check();
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  // The hidden record returns only after both the form and the filter have reset.
  await link.waitFor({ state: "visible" });
  assert.equal(await count.textContent(), "0 selected");
  assert.ok(!(await box.isChecked()));
  assert.equal(await search.inputValue(), "");
  assert.ok(await build.isVisible());
  assert.doesNotMatch(await page.locator(".source code").textContent(), /Runner <demo>/);
}

async function desktop(page, origin) {
  await page.goto(`${origin}/desktop.html`);
  await page.locator('.jsy-navigation [href="#snapshots"]').click();
  await page.getByLabel("Select Build runner").check();
  await page.getByLabel("Select Data tools").check();
  const review = page.locator("[data-destination]");
  const dialog = page.locator("[data-explorer] dialog");
  await review.click();
  await page.goBack();
  await page.locator("#environments").waitFor();
  assert.ok(await dialog.isHidden());
  await page.goForward();
  await review.click();
  await dialog.locator("[data-action]").last().selectOption("skip");
  await dialog.locator("[data-action]").first().selectOption("skip");
  assert.ok(await dialog.locator("[data-copy]").isDisabled());
  await dialog.locator("[data-action]").first().selectOption("replace");
  await dialog.getByRole("button", { name: "Confirm replacement" }).evaluate((el) => {
    el.click();
    el.click();
  });
  await page.locator('[data-copy-result][aria-busy="false"]').waitFor();
  assert.match(await page.locator("[data-copy-result]").innerText(), /v3 replaced v2/);
  assert.ok(await page.getByLabel("Select Data tools").isChecked());
  assert.equal(await page.locator("[data-count]").textContent(), "1 selected");
  await review.click();
  assert.equal(
    await dialog.locator("[data-inventory]").textContent(),
    "Already here · Build runner (v3)",
  );
  await dialog.locator("[data-cancel]").click();
  await page.locator("[data-clear]").click();
  assert.ok(await review.isDisabled());
  await page.locator('#snapshots [href="#activity"]').click();
  const entries = page.locator("#events li");
  assert.equal(await entries.count(), 1);
  assert.match(await entries.innerText(), /Copied to Working archive · 1 of 2/);
  assert.match(await entries.innerText(), /Build runner · v3 replaced v2/);
  assert.match(await entries.innerText(), /Data tools · v3 skipped/);
  assert.deepEqual(
    await entries.locator("div").allTextContents(),
    await page.locator("[data-copy-result] li").allTextContents(),
  );
}

async function navigation(page, origin, enhanced) {
  await page.goto(`${origin}/desktop.html#resource-docs`);
  const docs = page.locator("#resource-docs");
  await docs.waitFor();
  if (!enhanced) {
    assert.equal(await page.locator("[data-explorer] article:visible").count(), 5);
    return;
  }
  const current = page.locator('.jsy-navigation [aria-current="location"]');
  assert.equal(await current.getAttribute("href"), "#snapshots");
  assert.equal(
    await page.getByRole("link", { name: "Skip to workspace" }).evaluate((el) => el.hash),
    "#snapshots",
  );
  const build = page.locator("#resource-build");
  const explorer = page.locator("[data-explorer]");
  const search = explorer.getByRole("searchbox");
  await explorer.locator('[href="#resource-build"]').press("Enter");
  assert.equal(new URL(page.url()).hash, "#resource-build");
  await page.getByLabel("Select Build runner").check();
  await search.fill("build");
  await page.goBack();
  await docs.waitFor();
  await focused(docs);
  assert.equal(await search.inputValue(), "");
  await page.locator("#folder-0").press("Space");
  await page.goForward();
  await build.waitFor();
  await focused(build);
  assert.ok(await page.getByLabel("Select Build runner").isChecked());
  assert.ok(await explorer.locator('[href="#resource-build"]').isVisible());
  await page.getByLabel("Select Documentation").check();
  await explorer.locator("[data-destination]").click();
  await explorer.locator("[data-action]").first().selectOption("rename");
  await explorer.locator("dialog input").first().fill("Runner archive <demo>");
  await explorer.locator("[data-copy]").click();
  await explorer.locator('[data-copy-result][aria-busy="false"]').waitFor();
  await search.fill("doc");
  await page.locator('#snapshots [href="#activity"]').click();
  await page.getByRole("searchbox", { name: "Search activity" }).fill("Runner archive");
  const entry = page.locator("#events li:visible");
  assert.match(await entry.innerText(), /Build runner as Runner archive <demo> · v3 added/);
  assert.match(await entry.innerText(), /Documentation · v3 added/);
  assert.equal(await entry.locator("demo").count(), 0);
  await entry.getByRole("link", { name: "Build runner" }).press("Enter");
  await build.waitFor();
  await focused(build);
  assert.equal(await search.inputValue(), "");
  assert.equal(await current.getAttribute("href"), "#snapshots");
  await page.goBack();
  await entry.waitFor();
  assert.equal(await page.locator("#activity input").inputValue(), "Runner archive");
  await page.goForward();
  await build.waitFor();
  await page.getByLabel("Select Build runner").check();
  await page.getByLabel("Select Data tools").check();
  await explorer.locator("[data-destination]").click();
  await explorer.locator("[data-copy]").click();
  await explorer.locator('[data-copy-result][aria-busy="false"]').waitFor();
  await page.locator('#snapshots [href="#activity"]').click();
  await page.locator("#activity").waitFor();
  assert.equal(await entry.count(), 2);
  assert.match(
    await entry.first().innerText(),
    /Build runner · v3 skipped \(already copied as Runner archive <demo>\)/,
  );
  assert.match(await entry.first().innerText(), /Data tools · v3 added/);
}

async function panel(page, origin) {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(`${origin}/panel.html?scale=200&appearance=contrast#reports`);
  const root = page.locator("[data-explorer]");
  await root.evaluate((el) => {
    el.dir = "rtl";
  });
  await page.emulateMedia({ forcedColors: "active" });
  const link = root.locator('[href="#resource-station-1"]');
  await link.press("Enter");
  await focused(root.locator("#resource-station-1"));
  assert.match(await root.locator("article:visible .jsy-facts").innerText(), /1.6 m/);
  await root.locator("article:visible [data-return]").press("Enter");
  await focused(link);
  await root.getByLabel("Select North basin").check();
  await root.locator("[data-destination]").click();
  await root.locator("[data-action]").selectOption("rename");
  const fits = (el) => el.scrollWidth <= el.clientWidth;
  assert.ok(await root.locator("dialog").evaluate(fits));
  await root.locator("[data-copy]").click();
  await root.locator('[data-copy-result][aria-busy="false"]').waitFor();
  assert.match(
    await root.locator("[data-copy-result]").innerText(),
    /North basin as North basin \(v3\)/,
  );
  assert.ok(await page.locator("html").evaluate(fits));
  const entry = page.locator('#events li[data-source="Copy"]');
  assert.match(await entry.innerText(), /North basin as North basin \(v3\) · v3 added/);
  await page.locator("#activity select").selectOption("Copy");
  await entry.getByRole("link", { name: "North basin" }).press("Enter");
  await focused(root.locator("#resource-station-1"));
  await page.emulateMedia({ forcedColors: "none" });
  await page.reload();
  assert.ok(await root.locator("[data-copy-result]").isHidden());
  assert.equal(await entry.count(), 0);
  assert.ok(await root.locator("#resource-station-1").isVisible());
}

export async function verifyExplorer(page, origin, enhanced) {
  await page.setViewportSize({ width: 1320, height: 940 });
  await nativeExamples(page, origin);
  await page.goto(`${origin}/explorer.html`);
  await inspect(page, enhanced);
  await page.setViewportSize({ width: 1320, height: 940 });
  await navigation(page, origin, enhanced);
  if (!enhanced) return;
  await desktop(page, origin);
  await panel(page, origin);
  await page.setViewportSize({ width: 1320, height: 940 });
}
