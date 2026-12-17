import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { writeGuide } from "../scripts/guide.mjs";

async function fits(page) {
  await page.evaluate(() => document.fonts.ready);
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    0,
    page.url(),
  );
}

async function findAndOpen(page, root) {
  await page.goto(`${root}index.html?appearance=dark&theme=blue&scale=125`);
  await page.getByRole("button", { name: "Search guide" }).click();
  const search = page.getByRole("dialog", { name: "Search guide" });
  await search.getByRole("searchbox").fill(".jsy-field--validate");
  await search.getByRole("link", { name: "Fields", exact: true }).click();
  await page.waitForURL("**/fields.html*");
  const demo = page.locator(".guide-demo").filter({ has: page.locator("#batch-size") });
  await demo.locator(".jsy-manual__heading button").press("Enter");
  await demo.locator(".guide-files > summary").press("Enter");
  assert.match(await demo.locator(".manual-markup code").innerText(), /data-jsy-scale="125"/);
  assert.ok(await demo.getByText("components/field.css", { exact: true }).isVisible());
  assert.equal(await page.locator(".guide-files[open]").count(), 1);
  await fits(page);
  await page.keyboard.press("Escape");
  await page.locator('[commandfor="example-source"]').click();
  await page.locator(".source a").click();
  await page.waitForURL("**/example-fields.html*");
  assert.equal(await page.locator("#sample").getAttribute("data-jsy-theme"), "blue");
  assert.ok(await page.locator("#report-title").isVisible());
}

async function stressControls(page, root) {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  await page.goto(`${root}example-choices.html?scale=200`);
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
    document.querySelector(".jsy-choice--card small").textContent =
      "NorthBasinObservationArchiveWithoutSpaces".repeat(2);
  });
  const first = page.locator(".jsy-choice--card").first();
  await fits(page);
  assert.ok(await first.evaluate((el) => el.scrollWidth <= el.clientWidth));
  await first.locator("input").press("Space");
  assert.ok(await first.locator("input:focus-visible").isChecked());

  await page.goto(`${root}example-answer-cards.html?scale=200`);
  const flip = page.locator('[data-card-set="flip"]');
  await flip.getByRole("radio").first().press("Space");
  assert.equal(await flip.locator(".jsy-question__result:visible").innerText(), "Correct");
  assert.equal(await flip.evaluate((el) => el.getAnimations().length), 0);
  await fits(page);

  await page.setViewportSize({ width: 720, height: 540 });
  await page.goto(`${root}example-dialogs.html`);
  await page.evaluate(() => {
    document.documentElement.style.zoom = "2";
    document.documentElement.dir = "rtl";
    document.querySelector("#preview-title").textContent =
      "Review the complete report for every station in the current selection";
  });
  const trigger = page.locator('[commandfor="report-preview"]');
  await trigger.press("Enter");
  const dialog = page.locator("#report-preview:modal");
  await dialog.waitFor();
  assert.ok(await dialog.locator(":focus").count());
  await fits(page);
  assert.ok(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth));
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "detached" });
  assert.ok(await trigger.evaluate((el) => document.activeElement === el));
}

async function touchGallery(page, root) {
  await page.goto(`${root}example-images.html`);
  const opener = page.locator(".jsy-gallery .jsy-media__expand").first();
  assert.equal(await opener.evaluate((el) => getComputedStyle(el).opacity), "1");
  await opener.tap();
  const viewer = page.getByRole("dialog", { name: "Coastal studies" });
  await viewer.waitFor();
  await viewer
    .locator("img")
    .first()
    .evaluate((el) => el.decode());
  await viewer.locator("[data-close]").tap();
  await viewer.waitFor({ state: "hidden" });
  assert.ok(await opener.evaluate((el) => document.activeElement === el));
}

// Exercise the actual export with no HTTP server, network or warmed cache.
export async function verifyOffline(browser, files) {
  const directory = await mkdtemp(join(tmpdir(), "jsy-guide-"));
  const root = `${pathToFileURL(directory).href}/`;
  const errors = [];
  try {
    await writeGuide(files, directory);
    for (const hasTouch of [false, true]) {
      const context = await browser.newContext({
        hasTouch,
        offline: true,
        viewport: hasTouch ? { width: 390, height: 844 } : { width: 1400, height: 940 },
      });
      try {
        context.setDefaultTimeout(5000);
        const page = await context.newPage();
        page.on("pageerror", (error) => errors.push(error.message));
        page.on("console", (message) => {
          if (["warning", "error"].includes(message.type())) errors.push(message.text());
        });
        page.on("request", (request) => {
          if (/^https?:/.test(request.url())) errors.push(request.url());
        });
        await page.goto(`${root}downloads/gauge-kit.html`);
        assert.equal(await page.locator("script[src], link[rel=stylesheet], img[src]").count(), 0);
        await page.locator('#overview [href="#route"]').click();
        await page.locator('[value="manual-plan"]').check();
        await page.locator('#route [href="#requirements"]').click();
        await page.locator("#ready").check();
        await page.locator('#requirements [href="#manual-plan"]').click();
        await page.locator("#kit-name").fill("Offline test");
        await page.locator("#open-disks").click();
        await page.locator("[data-return] a").click();
        assert.equal(await page.locator("#kit-name").inputValue(), "Offline test");
        assert.ok(await page.locator("#open-disks:focus").isVisible());
        if (hasTouch) await touchGallery(page, root);
        else {
          await findAndOpen(page, root);
          await stressControls(page, root);
        }
      } finally {
        await context.close();
      }
    }
    assert.deepEqual(errors, []);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
