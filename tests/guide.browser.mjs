import assert from "node:assert/strict";
import { once } from "node:events";
import { previewServer } from "../scripts/dev.mjs";
import { compositions, guideFiles, pages } from "../scripts/guide.mjs";
import { verifyAdministration } from "./administration.browser.mjs";
import { verifyCards } from "./cards.browser.mjs";
import { verifyCatalogue, verifyDestinations } from "./catalogue.browser.mjs";
import { verifyData } from "./data.browser.mjs";
import { verifyDesk } from "./desk.browser.mjs";
import { verifyDesktopTools } from "./desktop-tools.browser.mjs";
import { verifyDeveloper } from "./developer.browser.mjs";
import { verifyDeviceOperations } from "./device-operations.browser.mjs";
import { verifyEquipment } from "./equipment.browser.mjs";
import { verifyExplorer } from "./explorer.browser.mjs";
import { verifyFeedback } from "./feedback.browser.mjs";
import { verifyGuideDemos } from "./guide-demos.browser.mjs";
import { verifyGuideHeader } from "./guide-header.browser.mjs";
import { verifyOffline } from "./guide-offline.browser.mjs";
import { verifyPortable } from "./guide-portable.browser.mjs";
import { presentation } from "./guide-presentation.mjs";
import { verifyImages } from "./images.browser.mjs";
import { verifyInspection } from "./inspection.browser.mjs";
import { verifyInvitations } from "./invitations.browser.mjs";
import { verifyJourneys } from "./journeys.browser.mjs";
import { verifyNavigation } from "./navigation.browser.mjs";
import { verifyOperations } from "./operations.browser.mjs";
import { verifyPageDirectory } from "./page-directory.browser.mjs";
import { verifyPlaces } from "./places.browser.mjs";
import { verifyPlans } from "./plans.browser.mjs";
import { verifyPractice } from "./practice.browser.mjs";
import { verifyPublications } from "./publications.browser.mjs";
import { verifyPublishing } from "./publishing.browser.mjs";
import { verifyReading } from "./reading.browser.mjs";
import { verifyReadingJourney } from "./reading-journey.browser.mjs";
import { verifyRecovery } from "./recovery.browser.mjs";
import { verifyRounds } from "./rounds.browser.mjs";
import { verifySelection } from "./selection.browser.mjs";
import { verifyShell } from "./shell.browser.mjs";
import { verifySite } from "./site.browser.mjs";
import { verifyTheatre } from "./theatre.browser.mjs";
import { verifyVideo } from "./video.browser.mjs";

async function checkPage(page, url, title) {
  const response = await page.goto(url);
  assert.equal(response.status(), 200);
  assert.equal(await page.title(), `${title} · JSY CSS`);
  assert.equal(await page.locator("#sample").isVisible(), true);
  assert.equal(
    await page.locator("vite-error-overlay,webpack-dev-server-client-overlay").count(),
    0,
  );
  await page.evaluate(() => document.fonts.ready);
  await fits(page);
}

async function fits(page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.equal(overflow, 0, `Horizontal overflow on ${page.url()}`);
}

async function checkManual(page, origin, scripts) {
  for (const id of ["buttons", "links", "figures"]) {
    await page.goto(`${origin}/${id}.html?appearance=contrast&scale=200`);
    await fits(page);
    const examples = page.locator(".jsy-manual__example");
    assert.equal(await examples.count(), 5, id);
    const headings = await page.locator(".jsy-manual__body > h2").allTextContents();
    assert.deepEqual(headings.slice(0, 3), [
      "Quick implementation",
      "Full implementation",
      "Class reference",
    ]);
    const html = await page.locator(".manual-page code").textContent();
    assert.match(html, /^<!doctype html>/);
    const paths = await page
      .locator(".manual-resources:has(+ .manual-page) a[download]")
      .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
    const required = Array.from(html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g), ([, path]) => path);
    assert.deepEqual(paths, [...new Set(required)]);
    for (const selector of [".manual-quick", ".manual-page"]) {
      const listing = page.locator(selector);
      const copy = listing.locator("[data-copy]");
      assert.equal(await copy.isVisible(), scripts);
      if (scripts) {
        await copy.click();
        await listing.locator("output").getByText("Copied").waitFor();
        assert.equal(
          await page.evaluate(() => navigator.clipboard.readText()),
          await listing.locator("code").textContent(),
        );
      }
    }
    if (id === "buttons" && scripts) {
      const prepare = page.getByRole("button", { name: "Prepare file" });
      await prepare.click();
      await page.locator('[data-export] button[aria-busy="true"]:disabled').waitFor();
      const link = page.getByRole("link", { name: "Download", exact: true });
      await link.waitFor();
      assert.equal(await link.getAttribute("download"), "readings.csv");
      assert.match(decodeURIComponent(await link.getAttribute("href")), /06:00,2.0/);
    }
    for (const example of await examples.all()) {
      const trigger = example.getByRole("button", { name: /^Code for / });
      await trigger.click();
      const dialog = example.locator(".jsy-manual__source:modal");
      await dialog.waitFor();
      const listing = dialog.locator(".manual-markup code");
      const source = await listing.textContent();
      assert.ok((await dialog.locator(".manual-document code").textContent()).includes(source));
      assert.ok(await dialog.locator(".guide-download > p").first().isHidden());
      if (scripts) {
        await dialog.locator(".manual-markup [data-copy]").click();
        await dialog.locator(".manual-markup output").getByText("Copied").waitFor();
        assert.equal(await page.evaluate(() => navigator.clipboard.readText()), source);
      }
      await dialog.locator(".manual-document summary").click();
      await dialog.locator(".guide-download > summary").click();
      assert.ok(
        await dialog
          .locator(".jsy-dialog__body")
          .evaluate((el) => el.clientWidth >= el.scrollWidth - 1),
      );
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      assert.ok(await trigger.evaluate((el) => el === document.activeElement));
    }
  }
}

async function checkExamples(page, origin) {
  const separate = await page.context().newPage();
  for (const [id, title] of Object.entries(pages)) {
    const url = `${origin}/${id}.html?theme=blue&appearance=dark&density=compact&scale=125`;
    await checkPage(page, url, title);
    assert.equal(await page.locator("h1").textContent(), title);
    assert.equal(await page.locator(".sidebar nav [aria-current]").count(), 1);
    assert.ok(
      await page.locator(".sidebar nav [aria-current]").evaluate((el) => {
        const { top, bottom } = el.getBoundingClientRect();
        return top >= 0 && bottom <= innerHeight;
      }),
      `Current page off screen: ${id}`,
    );
    const target = await page.locator(".source a").evaluate((el) => el.href);
    const width = await page.locator("#sample").evaluate((el) => getComputedStyle(el).inlineSize);
    const combined = await presentation(page);
    await checkPage(separate, target, title);
    assert.equal(await separate.locator('link[href="./guide.css"]').count(), 0);
    assert.deepEqual(
      await presentation(separate, width),
      combined,
      `Standalone example differs on ${id}`,
    );
    const markup = await page.locator(".source code").textContent();
    const entry = ["developer", "project", "installation", "tool-reference"].includes(id)
      ? "developer"
      : "foundation";
    assert.ok(markup.includes(`href="./${entry}.css"`));
    assert.match(markup, /data-jsy-scale="125"/);
    assert.doesNotMatch(markup, /(?:file|https?):\/\//, "Examples must keep relative paths");
    // Exercise the exact copyable source without the guide or preview scripts.
    const document = markup.startsWith("<!doctype html>")
      ? markup
      : `<!doctype html><html lang="en"><title>Consumer</title>${markup}</html>`;
    await separate.setContent(document);
    await separate.evaluate(() => document.fonts.ready);
    assert.deepEqual(await presentation(separate, width), combined, `Copied HTML differs on ${id}`);
    if (entry === "developer" || markup.includes("./components/")) {
      const full = document
        .replace(`./${entry}.css`, "./all.css")
        .replaceAll(/<link rel="stylesheet" href="\.\/(?:components|patterns)\/[\w-]+\.css">/g, "");
      assert.doesNotMatch(full, /\.\/(?:components|patterns)\//);
      await separate.setContent(full);
      await separate.evaluate(() => document.fonts.ready);
      assert.deepEqual(
        await presentation(separate, width),
        combined,
        `Complete stylesheet differs on ${id}`,
      );
    }
  }
  await separate.close();
}

async function checkAppearance(page, origin) {
  await checkPage(page, `${origin}/start.html?appearance=dark&theme=blue`, pages.start);
  const radio = (name) => page.getByRole("radio", { name, exact: true });
  const body = page.locator("body");
  const sample = page.locator("#sample");
  const colour = (locator) => locator.evaluate((el) => getComputedStyle(el).backgroundColor);
  const action = sample.locator(".jsy-button--primary").first();
  const swatch = () =>
    page
      .locator(".accents label:has(:checked)")
      .evaluate((el) => getComputedStyle(el, "::before").backgroundColor);
  // Verify each click before the next control can apply a stale setting.
  async function expectAppearance(mode, canvas) {
    await page.waitForFunction((value) => document.body.dataset.jsyAppearance === value, mode);
    assert.equal(new URL(page.url()).searchParams.get("appearance"), mode);
    assert.equal(await sample.getAttribute("data-jsy-appearance"), mode);
    assert.equal(await colour(body), canvas);
    assert.equal(await colour(sample), canvas);
    assert.match(
      await page.locator(".source code").textContent(),
      new RegExp(`data-jsy-appearance="${mode}"`),
    );
    assert.ok(
      (await page.locator(".source a").getAttribute("href")).includes(`appearance=${mode}`),
    );
  }
  const light = "rgb(255, 255, 255)";
  const dark = "rgb(21, 32, 31)";
  await expectAppearance("dark", dark);
  await radio("Light").click();
  await expectAppearance("light", light);
  const blue = await colour(action);
  assert.equal(blue, await swatch());
  await radio("Violet").click();
  await page.waitForFunction(() => document.body.dataset.jsyTheme === "violet");
  assert.notEqual(await colour(action), blue);
  assert.equal(await colour(action), await swatch());
  await radio("Dark").click();
  await expectAppearance("dark", dark);
  assert.equal(await colour(action), await swatch());
  await page.keyboard.press("ArrowRight");
  await expectAppearance("contrast", "rgb(0, 0, 0)");
  assert.ok(await page.locator(".contrast-note").isVisible());
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await radio("System").click();
  await expectAppearance("system", light);
  assert.ok(await page.locator(".contrast-note").isHidden());
  await page.emulateMedia({ colorScheme: "dark" });
  await expectAppearance("system", dark);
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
}

async function checkControls(page, origin) {
  await checkPage(page, origin, pages.index);
  assert.equal(await page.locator(".swatches small").first().textContent(), "#B83D24");
  for (const name of ["Dark", "Blue", "Compact", "Semibold 600"]) {
    await page.getByRole("radio", { name, exact: true }).check();
  }
  await page.getByRole("combobox", { name: "Example text size" }).selectOption("150");
  assert.equal(await page.locator(".swatches small").first().textContent(), "#9DCFFF");
  assert.equal(await page.locator("#network").getAttribute("data-jsy-appearance"), "light");
  for (const selector of [".source a", ".sidebar a", ".jsy-manual__body > a"]) {
    const state = new URL(
      await page
        .locator(selector)
        .first()
        .evaluate((el) => el.href),
    ).searchParams;
    assert.equal(state.get("theme"), "blue");
    assert.equal(state.get("appearance"), "dark");
    assert.equal(state.get("density"), "compact");
    assert.equal(state.get("scale"), "150");
    assert.equal(state.get("weight"), "600");
  }
  await page.reload();
  assert.equal(
    await page.locator(".letters").evaluate((el) => getComputedStyle(el).fontWeight),
    "600",
  );
  assert.equal(
    await page.locator("#sample").evaluate((el) => getComputedStyle(el).fontSize),
    "24px",
  );
  await page.locator('[commandfor="example-source"]').click();
  await page.locator(".source summary").click();
  await page.locator(".source [data-copy]").click();
  await page.waitForFunction(
    () => document.querySelector(".source output").textContent === "Copied",
  );
  assert.equal(
    await page.evaluate(() => navigator.clipboard.readText()),
    await page.locator(".source code").textContent(),
  );
  await page.keyboard.press("Escape");
  await page.locator(".sidebar").getByRole("link", { name: "Spacing", exact: true }).click();
  // The deferred preview script applies the selected density after the HTML is parsed.
  await page.waitForURL("**/spacing.html*", { waitUntil: "domcontentloaded" });
  assert.equal(await page.locator("#sample").getAttribute("data-jsy-density"), "compact");
  assert.deepEqual(
    await page
      .locator("#sample select")
      .evaluateAll((items) => items.map((el) => getComputedStyle(el).minHeight)),
    ["38px", "46px"],
  );
  await page.getByRole("button", { name: "Reset" }).click();
  await page.waitForFunction(
    () => document.getElementById("sample").dataset.jsyDensity === "regular",
  );
  assert.equal(await page.locator("#sample").getAttribute("data-jsy-scale"), "100");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".guide-browse").click();
  await page.getByRole("link", { name: "Accessibility", exact: true }).click();
  const summary = page.locator("#sample summary");
  await summary.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  assert.equal(await page.locator("#sample input").isChecked(), true);
  assert.equal(
    await page.locator("#sample input").evaluate((el) => getComputedStyle(el).outlineStyle),
    "solid",
  );
}

async function checkComponentExamples(page, origin, javaScriptEnabled) {
  await checkPage(page, `${origin}/start.html`, pages.start);
  const comparison = page.locator("#sample details");
  assert.equal(await comparison.getAttribute("open"), null);
  await comparison.locator("summary").focus();
  await page.keyboard.press("Enter");
  const visibleHeights = () =>
    page
      .getByRole("link", { name: "View buttons", exact: true })
      .evaluateAll((buttons) => buttons.map((el) => el.getBoundingClientRect().height));
  assert.deepEqual(await visibleHeights(), [46, 38]);
  if (javaScriptEnabled) {
    const display = page.locator(".guide-display");
    if (await display.isVisible()) await display.click();
    await page.getByRole("radio", { name: "Compact", exact: true }).click();
    assert.deepEqual(await visibleHeights(), [38, 38]);
    await page.getByRole("button", { name: "Reset" }).click();
    assert.equal(await comparison.getAttribute("open"), null);
    assert.deepEqual(await visibleHeights(), [46]);
  }

  await page.goto(`${origin}/buttons.html`);
  const discard = page.getByRole("button", { name: "Discard title edits" });
  const draft = page.locator("form:has(.jsy-button--negative) input");
  await draft.fill("New title");
  await discard.click();
  assert.equal(await draft.inputValue(), "Morning readings");
  const trigger = page.getByRole("button", { name: "Show stations" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  assert.ok(await page.locator("#stations").isVisible());
  await page.keyboard.press("Escape");
  assert.ok(await page.locator("#stations").isHidden());
  assert.ok(await page.getByRole("button", { name: "Publish" }).isDisabled());

  await page.goto(`${origin}/metrics.html`);
  const facts = page.locator(".jsy-facts--actions");
  const original = page.viewportSize();
  for (const width of [320, 1366]) {
    await page.setViewportSize({ width, height: original.height });
    // Measure both cells in one layout pass so a responsive transition cannot split the sample.
    const { value, details, passive } = await facts.evaluate(async (list) => {
      await document.fonts.ready;
      const box = (el) => el.getBoundingClientRect().toJSON();
      return {
        value: box(list.querySelector(".jsy-facts__value")),
        details: box(list.querySelector("button")),
        passive: box([...list.querySelectorAll("dd")].at(-1)),
      };
    });
    // A wrapping value can occupy its own line on a narrow phone.
    assert.ok(value.right <= details.x + 1 || (width === 320 && value.bottom <= details.y));
    assert.ok(passive.height < details.height);
    assert.ok(await facts.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
  }
  await page.goto(`${origin}/cards.html`);
  const panel = page.locator(".jsy-card--panel");
  for (const width of [1366, 320]) {
    await page.setViewportSize({ width, height: 768 });
    assert.ok(
      await page
        .locator(".jsy-shell__title")
        .evaluate((el) => parseFloat(getComputedStyle(el).fontSize) < 30),
    );
    const menu = page.locator(".jsy-shell__sidebar");
    await menu.locator("summary").press("Enter");
    assert.ok(await menu.getByRole("link", { name: "Trends" }).isVisible());
    await menu.locator("summary").press("Enter");
    assert.ok(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
    const passive = panel.locator("dl > div").first();
    assert.ok(
      (await passive.locator("dt").boundingBox()).y ===
        (await passive.locator("dd").boundingBox()).y,
    );
  }
  await page.setViewportSize({ width: 520, height: 400 });
  await page.goto(`${origin}/dialogs.html`);
  const edit = page.locator('[commandfor="reading-editor"]');
  await edit.press("Enter");
  const editor = page.locator("#reading-editor");
  const footer = editor.locator("footer");
  const before = await footer.boundingBox();
  assert.ok(before.y + before.height <= 400);
  const notes = editor.getByLabel("Notes");
  await notes.fill("Revised");
  await notes.scrollIntoViewIfNeeded();
  assert.ok(await editor.locator("form").evaluate((el) => el.scrollTop > 0));
  assert.deepEqual(await footer.boundingBox(), before);
  await editor.getByRole("button", { name: "Discard edits" }).press("Enter");
  assert.equal(await notes.inputValue(), "Calm water");
  await editor.getByRole("button", { name: "Close" }).press("Enter");
  assert.ok(await edit.evaluate((el) => el.matches(":focus")));
  await page.setViewportSize({ width: 390, height: 320 });
  await page.goto(`${origin}/drawers.html`);
  await page.locator('[commandfor="quay-details"]').press("Enter");
  const schedule = page.locator("#quay-details");
  assert.ok(
    await schedule.locator(".jsy-dialog__body").evaluate((el) => el.clientHeight < el.scrollHeight),
  );
  assert.ok(
    await schedule
      .locator(".jsy-table-scroll")
      .evaluate((el) => el.clientHeight === el.scrollHeight),
  );
  await schedule.getByRole("button", { name: "Done" }).press("Enter");
  await page.locator('[commandfor="route-list"]').press("Enter");
  const drawer = page.locator("#route-list");
  await drawer.getByRole("link").last().focus();
  assert.ok(
    await drawer.evaluate(
      (el) => el.clientHeight === el.scrollHeight && el.querySelector("nav").scrollTop > 0,
    ),
  );
  await drawer.getByRole("button", { name: "Done" }).press("Enter");
  await page.setViewportSize(original);
  await page.goto(`${origin}/fields.html`);
  const limit = page.locator("#threshold");
  assert.ok(await page.locator("#limit-error").isVisible());
  await limit.fill("12");
  assert.ok(await page.locator("#limit-error").isHidden());
  await page.locator("#report-title").fill("");
  await page.keyboard.press("Tab");
  assert.ok(await page.locator("#report-title:user-invalid").count());
  await page.locator("#report-title").fill("Test title");
  assert.ok(!(await page.locator("#station").isEditable()));
  assert.ok(await page.locator("#sync").isDisabled());
  await page.locator("#notes").fill("Test note");
  await page.locator("#interval").selectOption("Every hour");
  await page.locator("#opacity").focus();
  await page.keyboard.press("ArrowRight");
  assert.equal(await page.locator("#opacity").inputValue(), "76");
  if (javaScriptEnabled) {
    const markup = await page.locator(".source code").textContent();
    assert.match(markup, /<option selected="">Every hour<\/option>/);
    assert.match(markup, /id="threshold"[^>]+value="12"/);
    assert.match(markup, /id="opacity"[^>]+value="76"/);
    assert.doesNotMatch(markup, /Test title|Test note/);
    assert.doesNotMatch(decodeURIComponent(page.url()), /Test/);
  }
  await page.getByRole("button", { name: "Restore defaults" }).click();
  assert.equal(await page.locator("#notes").inputValue(), "");
  assert.equal(await page.locator("#interval").inputValue(), "Every 15 minutes");
  assert.equal(await limit.inputValue(), "36");
  assert.ok(await page.locator("#limit-error").isVisible());
  if (javaScriptEnabled) {
    await page.waitForFunction(() =>
      document
        .querySelector(".source code")
        .textContent.includes('<option selected="">Every 15 minutes</option>'),
    );
  }

  await page.goto(`${origin}/choices.html`);
  await page.locator('[value="summary"]').focus();
  await page.keyboard.press("ArrowRight");
  assert.ok(await page.locator('[value="detail"]').isChecked());
  assert.ok(await page.locator('[value="local"]').isChecked());
  assert.ok(await page.locator('[value="archive"]').isDisabled());
  await page.getByText("Shift notes", { exact: true }).click();
  assert.ok(await page.locator('[name="notes"]').isChecked());
  await page.getByRole("button", { name: "Restore defaults" }).click();
  assert.ok(await page.locator('[value="summary"]').isChecked());
  assert.ok(!(await page.locator('[name="notes"]').isChecked()));

  await page.goto(`${origin}/links.html`);
  await page.getByRole("link", { name: "Next page, icons" }).click();
  assert.equal(await page.locator("#sample > section svg.jsy-icon").count(), 144);
}

async function checkCompositions(page, origin) {
  for (const [id, title] of Object.entries(compositions)) {
    await checkPage(page, `${origin}/${id}.html`, title);
    assert.equal(await page.locator(".masthead .brand").getAttribute("href"), "./index.html");
  }
  await page.goto(`${origin}/panel.html`);
  await page.locator("#delayed").check();
  assert.equal(await page.locator(".stations details:visible").count(), 2);
  await page.getByRole("button", { name: "Clear filter" }).click();
  assert.equal(await page.locator(".stations details:visible").count(), 6);
  await page.locator("#delayed").check();
  await page.locator(".stations summary:visible").first().click();
  await page.getByRole("link", { name: "View curve" }).click();
  assert.equal(await page.locator(":target").getAttribute("id"), "plot-2");
  await page.getByRole("link", { name: "Article", exact: true }).click();
  const data = page.locator("article details").filter({ hasText: "About the data" });
  await data.locator("summary").click();
  assert.equal(await data.locator("p").isVisible(), true);
}

export async function verifyGuide(browser, packageDir) {
  const files = await guideFiles(packageDir);
  await verifyDestinations(files);
  await verifyOffline(browser, files);
  const server = previewServer(() => files);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = `http://127.0.0.1:${server.address().port}`;
  const errors = [];
  try {
    assert.equal((await fetch(`${origin}/package.json`)).status, 404);
    assert.equal((await fetch(`${origin}/favicon.ico`)).status, 204);
    assert.equal((await fetch(origin, { method: "POST" })).status, 405);
    for (const javaScriptEnabled of [true, false]) {
      const context = await browser.newContext({
        javaScriptEnabled,
        permissions: ["clipboard-read", "clipboard-write"],
      });
      context.setDefaultTimeout(5000);
      context.on("weberror", (e) => errors.push(e.error().message));
      context.on("console", (message) => {
        if (["error", "warning"].includes(message.type())) errors.push(message.text());
      });
      context.on("response", (response) => {
        if (!response.ok()) errors.push(response.status());
      });
      await context.route("**/*", (route) => {
        if (new URL(route.request().url()).origin === origin) return route.continue();
        errors.push("Unexpected external request");
        return route.abort();
      });
      const page = await context.newPage();
      if (javaScriptEnabled) {
        await verifyPortable(page, origin, files);
        await checkExamples(page, origin);
        await checkAppearance(page, origin);
        await verifyGuideHeader(page, origin);
        await checkControls(page, origin);
      } else {
        await checkPage(page, origin, pages.index);
        assert.equal(await page.locator("#options").isVisible(), false);
        await page.locator('[commandfor="example-source"]').click();
        await page.locator(".source summary").click();
        assert.equal(await page.locator(".source code").isVisible(), true);
        await page.keyboard.press("Escape");
        await page.locator(".sidebar").getByRole("link", { name: "Layout", exact: true }).click();
        assert.equal(
          await page.locator("#sample").evaluate((el) => getComputedStyle(el).display),
          "grid",
        );
      }
      await verifyGuideDemos(page, origin, javaScriptEnabled);
      await verifyDeveloper(page, origin, javaScriptEnabled);
      await verifyDesktopTools(page, origin, javaScriptEnabled);
      await verifyAdministration(page, origin, javaScriptEnabled);
      await verifyDeviceOperations(page, origin, javaScriptEnabled);
      await verifyInspection(page, origin, javaScriptEnabled);
      await checkComponentExamples(page, origin, javaScriptEnabled);
      await verifyFeedback(page, origin, javaScriptEnabled);
      await verifySelection(page, origin, javaScriptEnabled);
      await verifyRounds(page, origin, javaScriptEnabled);
      await verifyDesk(page, origin, javaScriptEnabled);
      await verifyNavigation(page, origin, javaScriptEnabled);
      await verifyData(page, origin, javaScriptEnabled);
      await verifyShell(page, origin, javaScriptEnabled);
      await verifyOperations(page, origin, javaScriptEnabled);
      await verifyPlans(page, origin, javaScriptEnabled);
      await verifyExplorer(page, origin, javaScriptEnabled);
      await verifyRecovery(page, origin, javaScriptEnabled);
      await verifyCards(page, origin, javaScriptEnabled);
      await verifyImages(page, origin, javaScriptEnabled);
      await verifyVideo(page, origin, javaScriptEnabled);
      await verifyTheatre(page, origin, javaScriptEnabled);
      await verifyReading(page, origin, javaScriptEnabled);
      await verifyReadingJourney(page, origin, javaScriptEnabled);
      await verifyPublishing(page, origin, javaScriptEnabled);
      await verifySite(page, origin, javaScriptEnabled);
      await verifyPublications(page, origin, javaScriptEnabled);
      await verifyPlaces(page, origin, javaScriptEnabled);
      await verifyJourneys(page, origin, javaScriptEnabled);
      await verifyInvitations(page, origin, javaScriptEnabled);
      await verifyEquipment(page, origin, javaScriptEnabled);
      await verifyPractice(page, origin, javaScriptEnabled);
      await verifyPageDirectory(page, origin, javaScriptEnabled);
      await verifyCatalogue(page, origin, javaScriptEnabled);
      await checkCompositions(page, origin);
      await page.setViewportSize({ width: 320, height: 740 });
      await checkManual(page, origin, javaScriptEnabled);
      for (const [id, title] of Object.entries({ ...pages, ...compositions })) {
        await checkPage(page, `${origin}/${id}.html?scale=200&appearance=contrast`, title);
        if (id in pages) {
          await page.locator('[commandfor="example-source"]').click();
          assert.ok(await page.locator("#example-source .manual-markup").isVisible());
          await page.locator(".source summary").click();
          await fits(page);
        }
      }
      await context.close();
    }
    assert.deepEqual(errors, []);
    console.log(
      "HTML guide passed with installed CSS, standalone and copied examples, with and without scripts",
    );
  } finally {
    server.close();
  }
}
