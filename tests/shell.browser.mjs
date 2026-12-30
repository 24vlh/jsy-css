import assert from "node:assert/strict";
import { focused, fonts, until } from "./still.mjs";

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
  // Three pages stand at the lower edge there, below the work.
  const work = await main.boundingBox();
  assert.ok((await sidebar.boundingBox()).y >= work.y + work.height);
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

async function listDetails(page, enhanced) {
  const detail = page.locator("#sample .jsy-panel-layout__detail");
  const search = page.locator("#environment-search");
  const build = page.locator('[href="#env-build"]');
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
  // The list keeps 36% of the width and both parts mirror in a right-to-left page.
  const box = (locator) => locator.boundingBox();
  const list = page.locator("#environment-list");
  const place = await box(list);
  assert.ok((await box(detail)).x > place.x + place.width);
  await page.locator("#sample .jsy-panel-layout").evaluate((el) => {
    el.dir = "rtl";
  });
  assert.ok((await box(detail)).x < (await box(list)).x);
  await page.locator("#sample .jsy-panel-layout").evaluate((el) => {
    el.dir = "ltr";
  });
  await search.fill(" BUILD ");
  assert.equal(await page.locator("#sample .jsy-collection__item:visible").count(), 1);
  assert.ok(await page.locator("#env-build").isVisible());
  await search.fill("nothing matches");
  assert.ok(await detail.isHidden());
  assert.ok(await page.locator("#environment-list p").isVisible());
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await page.locator("#env-web").waitFor();
  assert.equal(await search.inputValue(), "");
  await page.setViewportSize({ width: 320, height: 680 });
  await build.press("Enter");
  await focused(page.locator("#env-build"));
  await page.locator("#env-build a").press("Enter");
  await focused(build);
}

async function listPanel(page, enhanced) {
  const sample = page.locator("#sample");
  const row = (name) => sample.locator(`.jsy-record[data-name="${name}"]`);
  const list = sample.locator(".jsy-panel-layout__list");
  const details = sample.locator("[data-details]");
  const form = sample.locator("[data-form]");
  const photos = row("Station photos").locator(".jsy-record__open");
  const width = async (locator) => (await locator.boundingBox()).width;
  assert.equal(await sample.locator(".jsy-record").count(), 5);
  assert.equal(await sample.locator(".jsy-side-panel:visible").count(), 0);
  // The second line follows the name directly, whether the name is a link or a button.
  const secondLine = await row("Station photos").locator("small").boundingBox();
  const firstLine = await photos.boundingBox();
  assert.ok(secondLine.y - firstLine.y - firstLine.height <= 1 && firstLine.height <= 26);
  if (!enhanced) {
    assert.ok(await sample.locator("noscript").isVisible());
    assert.equal(await sample.locator(".jsy-record__actions button:visible").count(), 0);
    return;
  }
  // Give the sample the width of an application window, independent of the guide around it.
  const resize = (inlineSize) =>
    sample.evaluate((el, value) => {
      el.style.inlineSize = value;
    }, inlineSize);
  await resize("1000px");
  // The whole row opens the details. The panel takes the shared width.
  await photos.scrollIntoViewIfNeeded();
  const box = await row("Station photos").locator(".jsy-record__state").boundingBox();
  await page.mouse.click(box.x + box.width - 4, box.y + box.height / 2);
  await focused(page.locator("#details-title"));
  assert.equal(await page.locator("#details-title").textContent(), "Station photos");
  assert.equal(await photos.getAttribute("aria-current"), "true");
  assert.equal(await width(details), 400);
  assert.ok(await list.isVisible());
  assert.ok(await details.getByRole("button", { name: "Close details" }).isVisible());
  assert.ok(await details.getByRole("button", { name: "Back to the list" }).isHidden());
  await page.keyboard.press("Escape");
  await details.waitFor({ state: "hidden" });
  await focused(photos);
  // The sign of its state belongs to the row as well.
  const sign = await row("Station photos").locator(".jsy-status").boundingBox();
  const target = await page.evaluate(
    ([x, y]) => document.elementFromPoint(x, y).className,
    [sign.x + 8, sign.y + sign.height / 2],
  );
  assert.match(target, /jsy-record__open/, "A press on the sign opens the row");
  assert.equal(await photos.getAttribute("aria-current"), null);
  // Only one button stops the copy: in the open panel, otherwise in the row.
  const stops = sample.getByRole("button", { name: "Stop copying" });
  await row("Station photos").locator("[data-copy]").press("Enter");
  assert.equal(await stops.count(), 1);
  assert.ok(await row("Station photos").locator("[data-copy]").isVisible());
  await photos.press("Enter");
  assert.equal(await stops.count(), 1);
  await details.locator("[data-run]").press("Enter");
  assert.equal(await stops.count(), 0);
  assert.equal(
    (await row("Station photos").locator(".jsy-status").textContent()).trim(),
    "Stopped before the end",
  );
  await focused(details.locator("[data-run]"));
  await details.getByRole("button", { name: "Close details" }).click();
  await focused(photos);
  // Closing keeps the entries. Only Cancel clears them.
  const add = list.getByRole("button", { name: "Add folder" });
  const name = form.getByRole("textbox", { name: "Name" });
  await add.click();
  await focused(page.locator("#form-title"));
  await name.fill("Tide tables");
  await name.press("Escape");
  await focused(add);
  await add.click();
  assert.equal(await name.inputValue(), "Tide tables");
  await form.getByRole("button", { name: "Cancel" }).click();
  await add.click();
  assert.equal(await name.inputValue(), "");
  await name.fill("Tide tables");
  await name.press("Enter");
  await focused(row("Tide tables").locator(".jsy-record__open"));
  assert.equal(
    (await row("Tide tables").locator(".jsy-status").textContent()).trim(),
    "Never copied",
  );
  // The menu returns to its button. Removing asks first and moves to the next row.
  const more = row("Old field notes").getByRole("button", { name: "More for Old field notes" });
  const menu = sample.getByRole("menu");
  await more.press("Enter");
  await focused(menu.getByRole("menuitem").first());
  await page.keyboard.press("ArrowUp");
  await focused(menu.getByRole("menuitem", { name: "Remove from the list" }));
  await page.keyboard.press("Escape");
  await menu.waitFor({ state: "hidden" });
  await focused(more);
  for (const [button, left] of [
    ["Keep it", 6],
    ["Remove folder", 5],
  ]) {
    await more.press("Enter");
    await focused(menu.getByRole("menuitem").first());
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    const question = sample.getByRole("dialog");
    await question.getByRole("button", { name: button }).click();
    await question.waitFor({ state: "hidden" });
    // The browser tells the page in a task of its own that the question has closed.
    await until(() => sample.locator(".jsy-record").count(), left);
  }
  await focused(row("Tide tables").locator(".jsy-record__open"));
  // A narrow space shows the list or the panel, never both, and nothing overflows.
  for (const size of ["800px", "20rem"]) {
    await resize(size);
    await photos.press("Enter");
    assert.ok(await list.isHidden());
    assert.ok(await details.getByRole("button", { name: "Close details" }).isHidden());
    await details.getByRole("button", { name: "Back to the list" }).click();
    assert.ok(await list.isVisible());
    await focused(photos);
    assert.ok(await sample.evaluate((el) => el.scrollWidth <= el.clientWidth));
  }
  await resize("");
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
    ["list-details", listDetails],
    ["panel-layout", listPanel],
    ["desktop", desktop],
  ]) {
    await page.setViewportSize({ width: 1360, height: 940 });
    await page.goto(`${origin}/${id}.html`);
    await fonts(page);
    await test(page, enhanced);
  }
}
