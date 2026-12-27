import assert from "node:assert/strict";
import { isFirefox } from "./browser.mjs";
import { fits, focused, fonts, until } from "./still.mjs";

async function switches(page) {
  const names = page.getByRole("switch", { name: "Show station names", checked: true });
  assert.equal(await names.count(), 1);
  const toggle = page.getByRole("switch", { name: "Show chart grid" });
  await names.focus();
  await page.keyboard.press("Tab");
  assert.ok(
    await toggle.evaluate(
      (el) => el === document.activeElement && getComputedStyle(el).outlineStyle === "solid",
    ),
  );
  await page.keyboard.press("Space");
  assert.ok(await toggle.isChecked());
  await page.getByText("Show station names", { exact: true }).click();
  assert.equal(await names.count(), 0);
  assert.ok(await page.getByRole("switch", { name: "Live readings" }).isDisabled());
  await page.getByRole("button", { name: "Restore defaults" }).click();
  assert.equal(await names.count(), 1);
  assert.ok(!(await toggle.isChecked()));
}

async function quantities(page, enhanced) {
  const input = page.getByRole("spinbutton", { name: "Reports per page" });
  await input.press("ArrowUp");
  assert.equal(await input.inputValue(), "6");
  const more = page.locator('[aria-label="Increase reports per page"]');
  assert.equal(await more.isVisible(), enhanced);
  if (enhanced) {
    await input.fill("9");
    await more.click();
    assert.equal(await input.inputValue(), "10");
    assert.equal(await more.getAttribute("aria-disabled"), "true");
    await more.press("Enter");
    assert.equal(await input.inputValue(), "10");
    await input.fill("11");
    assert.equal(await input.getAttribute("aria-invalid"), "true");
    assert.equal(await input.inputValue(), "11");
    await input.fill("1");
    assert.equal(await input.getAttribute("aria-invalid"), "false");
    assert.equal(
      await page.locator('[aria-label="Decrease reports per page"]').getAttribute("aria-disabled"),
      "true",
    );
    await page.getByRole("button", { name: "Decrease interval" }).click();
    assert.equal(await page.locator("#interval").inputValue(), "1");
    await page.getByRole("button", { name: "Increase interval" }).click();
    assert.equal(await page.locator("#interval").inputValue(), "1.5");
  }
  assert.ok(!(await page.locator("#capacity").isEditable()));
  assert.ok(await page.locator("#retries").isDisabled());
  await page.getByRole("button", { name: "Restore defaults" }).click();
  assert.equal(await input.inputValue(), "5");
}

async function files(page, enhanced) {
  const picker = page.locator("#attachments");
  const names = () => picker.evaluate((el) => Array.from(el.files, (file) => file.name));
  const nonempty = {
    name: "sample <em>name</em>.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("one"),
  };
  const empty = { name: "empty-sample.csv", mimeType: "text/csv", buffer: Buffer.alloc(0) };
  const original = page.url();
  const requests = [];
  const capture = (request) => requests.push(request.method());
  page.on("request", capture);
  try {
    await picker.setInputFiles([nonempty, empty]);
    assert.deepEqual(await names(), [nonempty.name, empty.name]);
    if (enhanced) {
      const rows = page.locator("#sample form li");
      assert.equal(await rows.count(), 2);
      assert.equal(await rows.first().locator("bdi").textContent(), nonempty.name);
      assert.equal(await rows.locator("em").count(), 0);
      assert.equal(await picker.getAttribute("aria-invalid"), "true");
      assert.ok(await rows.last().locator(".jsy-file-list__error").isVisible());
      await rows.last().locator("button").click();
      assert.deepEqual(await names(), [nonempty.name]);
      assert.equal(await picker.getAttribute("aria-invalid"), "false");
      await focused(rows.first().locator("button"));
      await rows.first().locator("button").press("Enter");
      assert.deepEqual(await names(), []);
      await focused(picker);
      await picker.setInputFiles([nonempty, empty]);
    }
    assert.equal(page.url(), original);
    await page.getByRole("button", { name: "Clear selection" }).click();
    assert.deepEqual(await names(), []);
    if (enhanced)
      await until(() => page.evaluate(() => document.querySelector("#sample form ul").hidden));
    assert.deepEqual(requests, []);
  } finally {
    page.off("request", capture);
  }
  if (!enhanced) return;
  await picker.setInputFiles([nonempty, empty]);
  await page.locator(".guide-display").click();
  await page.getByRole("radio", { name: "Compact", exact: true }).click();
  assert.doesNotMatch(
    await page.locator(".source code").textContent(),
    /sample &lt;em|empty-sample|file-error-1/,
  );
  assert.doesNotMatch(decodeURIComponent(page.url()), /sample/);
  await page.setViewportSize({ width: 320, height: 820 });
  await page.getByRole("combobox", { name: "Example text size" }).selectOption("200");
  // Firefox gives the name beside the button 12em at least, and no page can change that.
  if (isFirefox) console.log("left out: the width of a file name at 320 pixels and 200 percent");
  else assert.ok(await picker.evaluate((el) => el.scrollWidth <= el.clientWidth), "A cut name");
  await fits(page);
}

async function progress(page, enhanced) {
  const value = () => page.locator("#processed").evaluate((el) => el.value);
  const next = page.locator("#sample form button").first();
  assert.equal(await value(), 4);
  assert.equal(await page.locator("#pending").evaluate((el) => el.position), -1);
  assert.equal(await next.isVisible(), enhanced);
  if (!enhanced) return;
  await next.click();
  assert.equal(await value(), 5);
  await next.press("Enter");
  await next.press("Enter");
  assert.equal(await value(), 6);
  assert.equal(await page.locator("#processed-count").textContent(), "6 of 6 ready");
  assert.equal(await next.getAttribute("aria-disabled"), "true");
  await page.getByRole("button", { name: "Start over" }).click();
  assert.equal(await value(), 0);
  const pause = page.getByRole("button", { name: "Pause indicators" });
  await pause.click();
  const spinner = page.locator("#sample .jsy-spinner");
  assert.equal(await spinner.evaluate((el) => getComputedStyle(el).animationPlayState), "paused");
  assert.equal(await page.locator(".jsy-skeleton--pulse").count(), 0);
  await page.getByRole("button", { name: "Resume indicators" }).click();
  assert.equal(await spinner.evaluate((el) => getComputedStyle(el).animationPlayState), "running");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await pause.waitFor({ state: "hidden" });
  assert.equal(await spinner.evaluate((el) => getComputedStyle(el).animationName), "none");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await until(() => page.evaluate(() => document.getElementById("processed").value === 4));
}

async function notices(page, enhanced) {
  assert.equal(await page.locator("#sample .jsy-notice:visible").count(), 4);
  const dismiss = page.locator("#schedule button");
  assert.equal(await dismiss.isVisible(), enhanced);
  if (enhanced) {
    await dismiss.click();
    assert.equal(await page.locator("#sample .jsy-notice:visible").count(), 3);
    const restore = page.getByRole("button", { name: "Show reporting schedule" });
    await focused(restore);
    await restore.press("Enter");
    await focused(dismiss);
  }
  await page.getByRole("link", { name: "Review stations" }).click();
  // The next page has begun, but it need not be there yet.
  await until(() => page.locator(".stations .jsy-status--warning").count(), 2);
  assert.equal(await page.locator("#received").evaluate((el) => el.value), 4);
}

export async function verifyFeedback(page, origin, enhanced) {
  const viewport = page.viewportSize();
  for (const check of [switches, quantities, files, progress, notices]) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${origin}/${check.name}.html`);
    await fonts(page);
    await check(page, enhanced);
  }
  await page.setViewportSize(viewport);
}
