import assert from "node:assert/strict";

async function focused(locator) {
  assert.ok(await locator.evaluate((el) => el === document.activeElement), String(locator));
}

async function shell(page, enhanced) {
  const sidebar = page.locator("#sample .jsy-shell__sidebar");
  const menu = sidebar.locator("summary");
  const main = page.locator("#report-summary");
  const width = async (locator) => (await locator.boundingBox()).width;
  const normal = await width(main);
  await menu.press("Space");
  assert.ok(await sidebar.locator("nav").isHidden());
  assert.ok((await width(main)) > normal);
  await menu.press("Enter");
  await focused(menu);
  const rail = page.locator("#sample [data-rail]");
  assert.equal(await rail.isVisible(), enhanced);
  if (enhanced) {
    await rail.press("Enter");
    assert.equal(await rail.getAttribute("aria-pressed"), "true");
    assert.ok((await width(main)) > normal);
    assert.deepEqual(await sidebar.locator("a").allTextContents(), [
      "Stations",
      "Gallery",
      "Article",
    ]);
    await page.getByRole("button", { name: "Reset", exact: true }).click();
    await page.locator('#sample [data-rail][aria-pressed="false"]').waitFor();
    assert.equal(await width(main), normal);
    assert.ok(await sidebar.locator("nav").isVisible());
  }
  // Resize the host independently of the browser viewport.
  await page.locator("#sample").evaluate((el) => {
    el.style.inlineSize = "24em";
  });
  const box = await sidebar.boundingBox();
  assert.ok((await main.boundingBox()).y >= box.y + box.height);
  await sidebar.locator("[aria-current]").click();
  assert.equal(new URL(page.url()).hash, "#report-summary");
}

async function navigation(page, enhanced) {
  const bar = page.locator("#sample .jsy-toolbar");
  const first = bar.locator("a").first();
  const last = bar.locator("a").last();
  const time = bar.locator("button");
  assert.equal(
    await page.locator("#sample .jsy-breadcrumbs [aria-current]").textContent(),
    "Harbour entrance",
  );
  assert.equal(await bar.getAttribute("role"), enhanced ? "toolbar" : null);
  await first.focus();
  await page.keyboard.press(enhanced ? "ArrowRight" : "Tab");
  await focused(time);
  await page.keyboard.press("Enter");
  assert.ok(await page.locator("#report-time").isVisible());
  await page.keyboard.press("Escape");
  await page.locator("#report-time").waitFor({ state: "hidden" });
  await focused(time);
  if (enhanced) {
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await focused(time);
    await page.keyboard.press("End");
    await focused(last);
    await page.keyboard.press("ArrowRight");
    await focused(first);
    await bar.evaluate((el) => {
      el.dir = "rtl";
    });
    await page.keyboard.press("ArrowRight");
    await focused(last);
    await page.keyboard.press("Home");
    await focused(first);
  }
  await first.click();
  assert.equal(new URL(page.url()).hash, "#plot-2");
}

async function resize(page, divider) {
  const value = () => divider.getAttribute("aria-valuenow");
  const slider = page.getByRole("slider", { name: "List width" });
  const list = page.locator("#sample .jsy-workspace__list");
  const size = async () => (await list.boundingBox()).width;
  const initial = await size();
  await divider.press("ArrowRight");
  assert.equal(await value(), "38");
  assert.ok((await size()) > initial);
  await divider.press("Home");
  await divider.press("ArrowLeft");
  assert.equal(await value(), "28");
  await divider.press("End");
  assert.equal(await value(), "60");
  await page.locator("#sample .jsy-workspace").evaluate((el) => {
    el.dir = "rtl";
  });
  await divider.press("ArrowRight");
  assert.equal(await value(), "58");
  await page.locator("#sample .jsy-workspace").evaluate((el) => {
    el.dir = "ltr";
  });
  await slider.click({ position: { x: 12, y: 12 } });
  assert.equal(await value(), await slider.inputValue());
  assert.ok(Number(await value()) < 36);
  await divider.press("Enter");
  assert.equal(await size(), initial);
  await divider.scrollIntoViewIfNeeded();
  const box = await divider.boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  for (const cancel of [true, false]) {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 80, y, { steps: 5 });
    assert.ok((await size()) > initial + 60);
    if (cancel) await page.keyboard.press("Escape");
    await page.mouse.up();
    assert.equal((await size()) === initial, cancel);
  }
  const dragged = await value();
  await focused(divider);
  await page.setViewportSize({ width: 390, height: 844 });
  await divider.waitFor({ state: "hidden" });
  await page.locator("#sample .jsy-workspace__item[aria-current]:focus").waitFor();
  assert.ok(await slider.isHidden());
  await page.setViewportSize({ width: 1360, height: 940 });
  await divider.waitFor();
  assert.equal(await value(), dragged);
}

async function workspace(page, enhanced) {
  const detail = page.locator("#sample .jsy-workspace__detail");
  const search = page.locator("#environment-search");
  const build = page.locator('[href="#env-build"]');
  const divider = page.getByRole("separator", { name: "Environment list width" });
  assert.equal(await detail.locator("article:visible").count(), enhanced ? 1 : 5);
  assert.equal(await search.isVisible(), enhanced);
  await build.press("Enter");
  assert.ok(await page.locator("#env-build").isVisible());
  if (!enhanced) {
    assert.equal(new URL(page.url()).hash, "#env-build");
    await page.locator("#env-build a").click();
    assert.equal(new URL(page.url()).hash, "#environment-list");
    return;
  }
  assert.equal(await build.getAttribute("aria-current"), "true");
  await page.emulateMedia({ forcedColors: "active" });
  assert.equal(await build.evaluate((el) => getComputedStyle(el).textDecorationStyle), "double");
  assert.equal(await build.evaluate((el) => getComputedStyle(el).textDecorationLine), "underline");
  await page.emulateMedia({ forcedColors: "none" });
  await resize(page, divider);
  await search.fill(" BUILD ");
  assert.equal(await page.locator("#sample .jsy-workspace__item:visible").count(), 1);
  assert.ok(await page.locator("#env-build").isVisible());
  await search.fill("nothing matches");
  assert.ok(await detail.isHidden());
  assert.ok(await divider.isHidden());
  assert.ok(await page.locator("#environment-list p").isVisible());
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await page.locator("#env-web").waitFor();
  assert.equal(await search.inputValue(), "");
  assert.equal(await divider.getAttribute("aria-valuenow"), "36");
  await page.setViewportSize({ width: 320, height: 680 });
  await build.press("Enter");
  await focused(page.locator("#env-build"));
  await page.locator("#env-build a").press("Enter");
  await focused(build);
}

async function desktop(page, enhanced) {
  const links = page.locator(".jsy-navigation");
  const storage = links.locator('[href="#storage"]');
  const build = page.locator('[href="#env-build"]');
  const power = page.locator("#env-build [data-power]");
  const running = page.locator("#running");
  if (!enhanced) {
    assert.equal(await page.locator("[data-power]:visible").count(), 0);
    await storage.click();
    assert.equal(new URL(page.url()).hash, "#storage");
    assert.equal(
      await page.locator('table[aria-label="Space in use"] tbody tr:visible').count(),
      5,
    );
    return;
  }
  await build.click();
  await page.locator("#sample .jsy-workspace__divider").press("ArrowLeft");
  assert.equal(await running.textContent(), "2 of 5 running");
  await power.click();
  assert.equal(await running.textContent(), "3 of 5 running");
  assert.equal(await build.locator(".jsy-status").textContent(), "Running");
  await page.locator('#environments [href="#activity"]').click();
  await page.locator("#activity").waitFor();
  assert.equal(await page.locator("#events li strong").textContent(), "Started Build runner.");
  await storage.click();
  await page.locator("#storage").waitFor();
  await focused(page.locator("#storage"));
  assert.equal(await storage.getAttribute("aria-current"), "location");
  await page.getByRole("link", { name: "Skip to workspace" }).press("Enter");
  await focused(page.locator("#storage"));
  assert.equal(new URL(page.url()).hash, "#storage");
  await page.goBack();
  await page.locator("#activity").waitFor();
  await page.locator('#activity [href="#environments"]').click();
  await power.waitFor();
  assert.equal(await power.textContent(), "Stop sample");
  assert.equal(
    await page.locator("#sample .jsy-workspace__divider").getAttribute("aria-valuenow"),
    "34",
  );
  await power.click();
  assert.equal(await running.textContent(), "2 of 5 running");
  await page.reload();
  assert.equal(await page.locator("#events li").count(), 0);
  assert.equal(await build.locator(".jsy-status").textContent(), "Stopped");
  await build.press("Enter");
  await page.reload();
  await power.waitFor();
  assert.equal(new URL(page.url()).hash, "#env-build");
  await page.locator('[href="#env-web"]').click();
  await page.locator("#environment-search").fill("web");
  await storage.click();
  await page.goBack();
  await page.locator("#env-web").waitFor();
  await page.goBack();
  await power.waitFor();
  await focused(page.locator("#env-build"));
  assert.equal(await page.locator("#environment-search").inputValue(), "");
  assert.equal(await build.getAttribute("aria-current"), "true");
  await page.goForward();
  await page.locator("#env-web").waitFor();
  await focused(page.locator("#env-web"));
}

export async function verifyShell(page, origin, enhanced) {
  for (const [id, test] of [
    ["shells", shell],
    ["navigation", navigation],
    ["workspace", workspace],
    ["desktop", desktop],
  ]) {
    await page.setViewportSize({ width: 1360, height: 940 });
    await page.goto(`${origin}/${id}.html`);
    await page.evaluate(() => document.fonts.ready);
    await test(page, enhanced);
  }
}
