import assert from "node:assert/strict";
import { once } from "node:events";
import { readdir, readFile } from "node:fs/promises";
import { compositions, guideFiles, pages } from "../scripts/guide.mjs";
import { iconSets } from "../scripts/icons.mjs";
import { previewServer } from "../scripts/serve.mjs";
import { verifyAdministration } from "./administration.browser.mjs";
import { checkInApplication } from "./application.browser.mjs";
import { isWebKit, permissions, phone, saysOfItself } from "./browser.mjs";
import { verifyCards } from "./cards.browser.mjs";
import { verifyCatalogue } from "./catalogue.browser.mjs";
import { verifyData } from "./data.browser.mjs";
import { verifyDesk } from "./desk.browser.mjs";
import { verifyDesktopTools } from "./desktop-tools.browser.mjs";
import { verifyDeveloper } from "./developer.browser.mjs";
import { verifyDeviceOperations } from "./device-operations.browser.mjs";
import { verifyEquipment } from "./equipment.browser.mjs";
import { verifyExplorer } from "./explorer.browser.mjs";
import { verifyFeedback } from "./feedback.browser.mjs";
import { copied, verifyCopied, verifyGuideDemos } from "./guide-demos.browser.mjs";
import { verifyGuideHeader } from "./guide-header.browser.mjs";
import { verifyOffline } from "./guide-offline.browser.mjs";
import { verifyCopies, verifyPortable, verifyReference } from "./guide-portable.browser.mjs";
import { presentation, samePresentation } from "./guide-presentation.mjs";
import { verifyImages } from "./images.browser.mjs";
import { verifyInspection } from "./inspection.browser.mjs";
import { verifyInvitations } from "./invitations.browser.mjs";
import { verifyJourneys } from "./journeys.browser.mjs";
import { checkKeyboard } from "./keyboard.browser.mjs";
import { checkLargeText } from "./large-text.browser.mjs";
import { onPage, styledBy, unstyled } from "./last-look.mjs";
import { lateAnswers, lateScroll } from "./late.mjs";
import { lists, verifyLongList, verifyManyRows, verifyNested } from "./long-lists.browser.mjs";
import { checkDirection, checkLooks, checkTouch } from "./looks.browser.mjs";
import { verifyNavigation } from "./navigation.browser.mjs";
import { verifyNeutral } from "./neutral.browser.mjs";
import { verifyOperations } from "./operations.browser.mjs";
import { verifyCodeWords, verifyOwnPage } from "./own-page.browser.mjs";
import { verifyPageDirectory } from "./page-directory.browser.mjs";
import { verifyPanelParts } from "./panel-parts.browser.mjs";
import verifyAccents from "./parts/accents.browser.mjs";
import verifyButtonGround from "./parts/button-ground.browser.mjs";
import verifyButtonPlaces from "./parts/button-places.browser.mjs";
import verifyCardParts from "./parts/cards.browser.mjs";
import verifyDocument from "./parts/document.browser.mjs";
import verifyShare from "./parts/exact-share.browser.mjs";
import verifyLateDrawing from "./parts/late-drawing.browser.mjs";
import verifyLateFont from "./parts/late-font.browser.mjs";
import verifyPeople from "./parts/people.browser.mjs";
import verifySpots from "./parts/picture-spots.browser.mjs";
import verifyScene from "./parts/scene.browser.mjs";
import verifySecondButton from "./parts/second-button.browser.mjs";
import verifyShorter from "./parts/shorter-pages.browser.mjs";
import verifyTicks from "./parts/table-selection.browser.mjs";
import { verifyPlaces } from "./places.browser.mjs";
import { verifyPlans } from "./plans.browser.mjs";
import { plantedSteps } from "./planted.browser.mjs";
import { verifyPractice } from "./practice.browser.mjs";
import { verifyPublications } from "./publications.browser.mjs";
import { verifyPublishing } from "./publishing.browser.mjs";
import { verifyReading } from "./reading.browser.mjs";
import { verifyReadingJourney } from "./reading-journey.browser.mjs";
import { verifyRecovery } from "./recovery.browser.mjs";
import { verifyRounds } from "./rounds.browser.mjs";
import { checkScrollBars } from "./scroll-bars.browser.mjs";
import { verifySelection } from "./selection.browser.mjs";
import { verifyShell } from "./shell.browser.mjs";
import { verifySite } from "./site.browser.mjs";
import { checkStays } from "./stays.browser.mjs";
import { runSteps } from "./steps.mjs";
import {
  drawn,
  each,
  fits,
  focused,
  fonts,
  held,
  keepsNoPromise,
  opensWhole,
  settled,
  shows,
  until,
} from "./still.mjs";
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
  await fonts(page);
  await fits(page);
}

async function checkManual(page, origin, scripts) {
  for (const id of ["buttons", "links", "figures"]) {
    await page.goto(`${origin}/${id}.html?appearance=contrast&scale=200`);
    await fits(page);
    const examples = page.locator(".jsy-manual__example");
    // As many as its source has, so an example that the guide loses is missed.
    const source = await readFile(new URL(`../docs/pages/${id}.html`, import.meta.url), "utf8");
    const written = source.split("<template data-example=").length - 1;
    assert.equal(await examples.count(), written, `Examples on ${id}`);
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
      await held(page, async () => {
        await prepare.click();
        await page.locator('[data-export] button[aria-busy="true"]:disabled').waitFor();
      });
      const link = page.locator("[data-export] a[href]");
      await link.waitFor();
      assert.equal(await link.getAttribute("download"), "readings.csv");
      assert.match(decodeURIComponent(await link.getAttribute("href")), /06:00,2.0/);
    }
    for (const example of await each(examples)) {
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
      await focused(trigger);
    }
  }
}

async function checkExample(page, origin, id, title) {
  const separate = await page.context().newPage();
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
  await settled(page);
  const combined = await presentation(page);
  // The guide shows the question about consent at the end of the example, not at the edge of the window.
  const framed = async () => {
    await fonts(separate);
    if (id === "consent")
      await separate.addStyleTag({
        content: ".jsy-consent { position: static !important; max-block-size: none !important }",
      });
    // Styles that arrive after the first drawing start every change of colour.
    await settled(separate);
    return presentation(separate, width, undefined, combined);
  };
  await checkPage(separate, target, title);
  assert.equal(await separate.locator('link[href="./guide.css"]').count(), 0);
  samePresentation(await framed(), combined, `Standalone example differs on ${id}`);
  const markup = await page.locator(".source code").textContent();
  const entry = ["developer", "project", "installation", "tool-reference"].includes(id)
    ? "developer"
    : "foundation";
  assert.ok(markup.includes(`href="./${entry}.css"`));
  assert.match(markup, /data-jsy-scale="125"/);
  // An address that is only shown ends in .example or belongs to example.org.
  const shown = markup.replace(
    /https:\/\/(?:[\w-]+\.example\b|example\.(?:org|com)\b|(?!\w))/g,
    "",
  );
  assert.doesNotMatch(shown, /(?:file|https?):\/\//, "Examples must keep relative paths");
  // Exercise the exact copyable source without the guide or preview scripts.
  const document = markup.startsWith("<!doctype html>")
    ? markup
    : `<!doctype html><html lang="en"><title>Consumer</title>${markup}</html>`;
  await shows(separate, document);
  samePresentation(await framed(), combined, `Copied HTML differs on ${id}`);
  if (entry === "developer" || markup.includes("./components/")) {
    const full = document
      .replace(`./${entry}.css`, "./all.css")
      .replaceAll(/<link rel="stylesheet" href="\.\/(?:components|patterns)\/[\w-]+\.css">/g, "");
    assert.doesNotMatch(full, /\.\/(?:components|patterns)\//);
    await shows(separate, full);
    samePresentation(await framed(), combined, `Complete stylesheet differs on ${id}`);
  }
  await separate.close();
}

// Pages run side by side and share one system clipboard, so each reads back what it wrote itself.
// Windows ends the lines of copied text with CRLF.
function plainClipboard() {
  // A frame without its own origin has no clipboard.
  if (!globalThis.Clipboard) return;
  const { readText, writeText } = Clipboard.prototype;
  let own;
  Clipboard.prototype.writeText = async function (text) {
    await writeText.call(this, text);
    own = String(text);
  };
  Clipboard.prototype.readText = async function () {
    return own ?? (await readText.call(this)).replaceAll("\r\n", "\n");
  };
}

async function checkAppearance(page, origin) {
  await checkPage(page, `${origin}/start.html?appearance=dark&theme=blue`, pages.start);
  const radio = (name) => page.getByRole("radio", { name, exact: true });
  const body = page.locator("body");
  const sample = page.locator("#sample");
  const colour = (locator) =>
    locator.evaluate(async (el) => {
      await Promise.allSettled(el.getAnimations().map((animation) => animation.finished));
      return getComputedStyle(el).backgroundColor;
    });
  const action = sample.locator(".jsy-button--primary").first();
  const swatch = () =>
    page
      .locator(".accents label:has(:checked)")
      .evaluate((el) => getComputedStyle(el, "::before").backgroundColor);
  // Verify each click before the next control can apply a stale setting.
  async function expectAppearance(mode, [canvas, box]) {
    await until(() =>
      page.evaluate((value) => document.body.dataset.jsyAppearance === value, mode),
    );
    assert.equal(new URL(page.url()).searchParams.get("appearance"), mode);
    assert.equal(await sample.getAttribute("data-jsy-appearance"), mode);
    assert.equal(await colour(body), canvas);
    assert.equal(await colour(sample), box, "A box has a ground of its own");
    assert.match(
      await page.locator(".source code").textContent(),
      new RegExp(`data-jsy-appearance="${mode}"`),
    );
    assert.ok(
      (await page.locator(".source a").getAttribute("href")).includes(`appearance=${mode}`),
    );
  }
  const light = ["rgb(255, 255, 255)", "rgb(246, 247, 245)"];
  const dark = ["rgb(27, 28, 26)", "rgb(18, 19, 17)"];
  await expectAppearance("dark", dark);
  await radio("Light").click();
  await expectAppearance("light", light);
  const blue = await colour(action);
  assert.equal(blue, await swatch());
  await radio("Violet").click();
  await until(() => page.evaluate(() => document.body.dataset.jsyTheme === "violet"));
  assert.notEqual(await colour(action), blue);
  assert.equal(await colour(action), await swatch());
  await radio("Dark").click();
  await expectAppearance("dark", dark);
  assert.equal(await colour(action), await swatch());
  // Somebody tries one look after the other, and every press counts. A page that is drawn as a picture
  // while it changes takes no press, and such a change would take longer here than this check waits.
  const slow = await page.addStyleTag({
    content: "::view-transition-group(root) { animation-duration: 120s !important; }",
  });
  const places = [];
  for (const name of ["Light", "Dark"]) {
    const { x, y, width, height } = await radio(name).boundingBox();
    places.push([name.toLowerCase(), x + width / 2, y + height / 2]);
  }
  for (const [mode, x, y] of places) {
    await page.mouse.click(x, y);
    await until(
      () => page.evaluate(() => document.body.dataset.jsyAppearance),
      mode,
      `A press on ${mode} is lost`,
    );
  }
  await slow.evaluate((el) => el.remove());
  await radio("Dark").focus();
  await page.keyboard.press("ArrowRight");
  await expectAppearance("contrast", ["rgb(0, 0, 0)", "rgb(0, 0, 0)"]);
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
  await checkPage(page, `${origin}/colour.html`, pages.colour);
  const action = page.locator(".swatches li", { hasText: /^Action/ }).locator("small");
  assert.equal(await action.textContent(), "#A93E11");
  for (const name of ["Dark", "Blue", "Compact"]) {
    await page.getByRole("radio", { name, exact: true }).check();
  }
  await page.getByRole("combobox", { name: "Example text size" }).selectOption("150");
  assert.equal(await action.textContent(), "#8CBFFA");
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
  }
  await page.reload();
  assert.equal(
    await page.locator("#sample").evaluate((el) => getComputedStyle(el).fontSize),
    "24px",
  );
  await page.locator('[commandfor="example-source"]').click();
  await page.locator(".source summary").click();
  await page.locator(".source [data-copy]").click();
  await until(() =>
    page.evaluate(() => document.querySelector(".source output").textContent === "Copied"),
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
  // WebKit reads the page to its end without waiting for the styles.
  await page.waitForLoadState();
  assert.deepEqual(
    await page
      .locator("#sample select")
      .evaluateAll((items) => items.map((el) => getComputedStyle(el).minHeight)),
    ["36px", "44px"],
  );
  await page.getByRole("button", { name: "Reset" }).click();
  await until(() =>
    page.evaluate(() => document.getElementById("sample").dataset.jsyDensity === "regular"),
  );
  assert.equal(await page.locator("#sample").getAttribute("data-jsy-scale"), "100");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".guide-browse").click();
  await page.getByRole("link", { name: "Accessibility", exact: true }).click();
  // The new page has its styles once it has loaded.
  await page.waitForURL("**/accessibility.html*");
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
  assert.deepEqual(await visibleHeights(), [44, 36]);
  if (javaScriptEnabled) {
    const display = page.locator(".guide-display");
    if (await display.isVisible()) await display.click();
    await page.getByRole("radio", { name: "Compact", exact: true }).click();
    assert.deepEqual(await visibleHeights(), [36, 36]);
    await page.getByRole("button", { name: "Reset" }).click();
    assert.equal(await comparison.getAttribute("open"), null);
    assert.deepEqual(await visibleHeights(), [44]);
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
  await page.locator("#stations").waitFor({ state: "hidden" });
  assert.ok(await page.getByRole("button", { name: "Publish" }).isDisabled());

  await page.goto(`${origin}/metrics.html`);
  const facts = page.locator(".jsy-facts--actions");
  const original = page.viewportSize();
  for (const width of [320, 1366]) {
    await page.setViewportSize({ width, height: original.height });
    await fonts(page);
    // Measure both cells in one layout pass so a responsive transition cannot split the sample.
    const { value, details, passive } = await facts.evaluate((list) => {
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
  await drawn(page);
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
  // Without a script the error of the last answer stays until the form is sent again.
  assert.equal(await page.locator("#limit-error").isHidden(), javaScriptEnabled);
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
    assert.doesNotMatch(markup, /Test title|Test note/);
    assert.doesNotMatch(decodeURIComponent(page.url()), /Test/);
    // The code of an example without a script keeps the values that somebody chose.
    const small = page.locator(".guide-demo").filter({ has: page.locator("#batch-size") });
    await page.locator("#batch-size").fill("6");
    await page.keyboard.press("Tab");
    assert.match(
      await small.locator(".manual-markup code").textContent(),
      /id="batch-size"[^>]+value="6"/,
    );
    const unit = page.locator(".guide-demo").filter({ hasText: "Select one option" }).first();
    await unit.locator(".jsy-manual__stage select").selectOption("Centimetres");
    assert.match(
      await unit.locator(".manual-markup code").textContent(),
      /<option selected="">Centimetres<\/option>/,
    );
  }
  await page.getByRole("button", { name: "Restore defaults" }).click();
  assert.equal(await page.locator("#notes").inputValue(), "");
  assert.equal(await page.locator("#interval").inputValue(), "Every 15 minutes");
  assert.equal(await limit.inputValue(), "36");
  assert.ok(await page.locator("#limit-error").isVisible());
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
  assert.equal(
    await page.locator("#sample > section svg.jsy-icon").count(),
    new Set(Object.values(iconSets).flatMap(Object.keys)).size,
  );
}

async function checkPanel(page, origin) {
  await page.goto(`${origin}/panel.html`);
  await page.locator("#delayed").check();
  assert.equal(await page.locator(".stations details:visible").count(), 2);
  await page.getByRole("button", { name: "Clear filter" }).click();
  assert.equal(await page.locator(".stations details:visible").count(), 6);
  await page.locator("#delayed").check();
  await page.locator(".stations summary:visible").first().click();
  await page.getByRole("link", { name: "View curve" }).click();
  assert.equal(await page.locator(":target").getAttribute("id"), "plot-2");
  await page
    .locator(".jsy-footer")
    .getByRole("link", { name: /How to read/ })
    .click();
  const data = page.locator("article details").filter({ hasText: "About the data" });
  await data.locator("summary").click();
  assert.equal(await data.locator("p").isVisible(), true);
}

// Every page at 320 pixels with the largest text and high contrast.
async function checkNarrow(page, origin, id, title) {
  await page.setViewportSize({ width: 320, height: 740 });
  await checkPage(page, `${origin}/${id}.html?scale=200&appearance=contrast`, title);
  if (!(id in pages)) return;
  // Parts that load late take their size while the page moves to the button. A person presses after that.
  await page.locator('[commandfor="example-source"]').scrollIntoViewIfNeeded();
  await drawn(page);
  await page.locator('[commandfor="example-source"]').click();
  await page.locator("#example-source .manual-markup").waitFor();
  await page.locator(".source summary").click();
  await fits(page);
}

async function checkWithoutScripts(page, origin) {
  await checkPage(page, origin, pages.index);
  assert.equal(await page.locator("#options").isVisible(), false);
  await page.locator('[commandfor="example-source"]').click();
  await page.locator(".source summary").click();
  assert.equal(await page.locator(".source code").isVisible(), true);
  await page.keyboard.press("Escape");
  await page.locator(".sidebar").getByRole("link", { name: "Layout", exact: true }).click();
  await page.waitForURL("**/layout.html*");
  assert.equal(
    await page.locator("#sample").evaluate((el) => getComputedStyle(el).display),
    "grid",
  );
}

// The areas of the guide. Each check gets (page, origin, scripts) and runs with and without scripts.
const areas = {
  "guide demos": verifyGuideDemos,
  developer: verifyDeveloper,
  "desktop tools": verifyDesktopTools,
  administration: verifyAdministration,
  "device operations": verifyDeviceOperations,
  inspection: verifyInspection,
  components: checkComponentExamples,
  feedback: verifyFeedback,
  selection: verifySelection,
  rounds: verifyRounds,
  desk: verifyDesk,
  navigation: verifyNavigation,
  data: verifyData,
  shell: verifyShell,
  "panel parts": verifyPanelParts,
  operations: verifyOperations,
  plans: verifyPlans,
  explorer: verifyExplorer,
  recovery: verifyRecovery,
  cards: verifyCards,
  images: verifyImages,
  video: verifyVideo,
  theatre: verifyTheatre,
  reading: verifyReading,
  "reading journey": verifyReadingJourney,
  publishing: verifyPublishing,
  site: verifySite,
  publications: verifyPublications,
  places: verifyPlaces,
  journeys: verifyJourneys,
  invitations: verifyInvitations,
  equipment: verifyEquipment,
  practice: verifyPractice,
  "page directory": verifyPageDirectory,
  catalogue: verifyCatalogue,
  "control panel": checkPanel,
};

// Each new part has its own file in tests/parts. Adding one needs no change here. A file that measures
// time says so with `alone`.
async function partChecks() {
  const folder = new URL("./parts/", import.meta.url);
  const names = (await readdir(folder)).filter((name) => name.endsWith(".browser.mjs")).sort();
  return Promise.all(
    names.map(async (name) => {
      const { default: verify, alone } = await import(new URL(name, folder));
      return [
        `part ${name.replace(".browser.mjs", "")}`,
        async (page, ...rest) => {
          await page.setViewportSize({ width: 1280, height: 900 });
          await verify(page, ...rest);
        },
        alone,
      ];
    }),
  );
}

/** The guide on a server of its own, with all of its checks and a way to open a page for each of them. */
async function checkServer(origin) {
  assert.equal((await fetch(`${origin}/package.json`)).status, 404);
  assert.equal((await fetch(`${origin}/favicon.ico`)).status, 204);
  assert.equal((await fetch(origin, { method: "POST" })).status, 405);
}

export async function openGuide(browser, barred, packageDir) {
  const files = await guideFiles(packageDir);
  const known = styledBy(String(files.get("all.css")));
  assert.ok(known.size > 500, "The complete stylesheet names its classes");
  const server = previewServer(() => files);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = `http://127.0.0.1:${server.address().port}`;

  const late = Number(process.env.LATE) || 0;
  async function open({ scripts, bars, touch }) {
    const context = await (bars ? barred : browser).newContext({
      javaScriptEnabled: scripts,
      permissions,
      ...(touch && {
        ...phone,
        reducedMotion: "reduce",
        viewport: { width: 390, height: 844 },
      }),
    });
    const errors = [];
    // The end of all patience, not a wait. A busy computer needs longer for the same answer.
    context.setDefaultTimeout(20_000);
    // How fast a page loads is a check of its own. Beside others it only has to arrive.
    context.setDefaultNavigationTimeout(30_000);
    await context.addInitScript(plainClipboard);
    if (late) await context.addInitScript(lateAnswers, late);
    if (late && isWebKit) await context.addInitScript(lateScroll);
    context.on("page", opensWhole);
    context.on("weberror", (e) => {
      const { message } = e.error();
      const url = e.page()?.url() ?? "";
      // A busy browser skips the movement between two pages and says so. The next page simply appears.
      if (message === "Transition was skipped" && url.includes("/frame-station")) return;
      errors.push(`${message} (${url})`);
    });
    context.on("console", (message) => {
      if (["error", "warning"].includes(message.type()) && !saysOfItself(message.text()))
        errors.push(message.text());
    });
    context.on("response", (response) => {
      if (!response.ok()) errors.push(`${response.status()} ${response.url()}`);
    });
    await context.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (late && /\.(css|woff2)$/.test(url.pathname))
        await new Promise((done) => setTimeout(done, late));
      if (url.origin === origin) return route.continue();
      errors.push("Unexpected external request");
      return route.abort();
    });
    const look = async () => {
      for (const page of context.pages()) {
        // The last step of a check can open another page. Its styles belong to it, so they have to be there.
        await page.waitForLoadState("load");
        for (const name of unstyled(await page.evaluate(onPage), known))
          errors.push(`${name} has no styles on ${page.url()}`);
      }
    };
    const page = await context.newPage();
    if (!scripts) keepsNoPromise(page);
    return { page, errors, look, close: () => context.close() };
  }

  const titles = Object.entries({ ...pages, ...compositions });
  const narrow = async (page, at) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await checkManual(page, origin, at);
  };
  const steps = [
    { name: "preview server", scripts: true, run: () => checkServer(origin) },
    { name: "offline", scripts: true, run: () => verifyOffline(browser, files) },
    { name: "copies", scripts: true, run: (page) => verifyCopies(page, origin) },
    { name: "class reference", scripts: true, run: (page) => verifyReference(page, origin, files) },
    { name: "appearance", scripts: true, run: (page) => checkAppearance(page, origin) },
    { name: "own page", scripts: true, run: (page) => verifyOwnPage(page, origin) },
    { name: "code words", scripts: true, run: (page) => verifyCodeWords(page, origin) },
    { name: "guide header", scripts: true, run: (page) => verifyGuideHeader(page, origin) },
    { name: "controls", scripts: true, run: (page) => checkControls(page, origin) },
    { name: "plain guide", scripts: false, run: (page) => checkWithoutScripts(page, origin) },
  ];
  const checks = [...Object.entries(areas), ...(await partChecks())];
  for (const scripts of [true, false]) {
    const add = (name, run, alone) =>
      steps.push({ name: scripts ? name : `${name} without scripts`, scripts, run, alone });
    add("manual", (page) => narrow(page, scripts));
    for (const [name, verify, alone] of checks)
      add(name, (page) => verify(page, origin, scripts), alone);
    for (const [id, title] of titles)
      add(`narrow ${id}`, (page) => checkNarrow(page, origin, id, title));
    for (const id of Object.keys(copied))
      add(`copied ${id}`, (page) => verifyCopied(page, origin, id, scripts));
  }
  for (const [id] of titles) {
    const run = (page) => checkInApplication(page, origin, id);
    steps.push({
      name: `portable ${id}`,
      scripts: true,
      run: (page) => verifyPortable(page, origin, id, files),
    });
    steps.push({
      name: `large text ${id}`,
      scripts: true,
      run: (page) => checkLargeText(page, origin, id),
    });
    steps.push({ name: `looks ${id}`, scripts: true, run: (page) => checkLooks(page, origin, id) });
    steps.push({
      name: `touch ${id}`,
      scripts: true,
      touch: true,
      run: (page) => checkTouch(page, origin, id),
    });
    steps.push({
      name: `right to left ${id}`,
      scripts: true,
      run: (page) => checkDirection(page, origin, id),
    });
    steps.push({ name: `stays ${id}`, scripts: true, run: (page) => checkStays(page, origin, id) });
    steps.push({
      name: `keyboard ${id}`,
      scripts: true,
      run: (page) => checkKeyboard(page, origin, id),
    });
    steps.push({ name: `application ${id}`, scripts: true, run });
    for (const scripts of [true, false])
      steps.push({
        name: `scroll bars ${id}${scripts ? "" : " without scripts"}`,
        scripts,
        bars: true,
        run: (page) => checkScrollBars(page, origin, id, scripts),
      });
  }
  for (const [id, title] of Object.entries(pages)) {
    const run = (page) => checkExample(page, origin, id, title);
    steps.push({ name: `example ${id}`, scripts: true, run });
  }
  for (const [id, title] of Object.entries(compositions)) {
    const run = async (page) => {
      await checkPage(page, `${origin}/${id}.html`, title);
      assert.equal(await page.locator(".masthead .brand").getAttribute("href"), "./index.html");
    };
    steps.push({ name: `page ${id}`, scripts: true, run });
  }
  for (const name of Object.keys(lists))
    steps.push({
      name: `long list ${name}`,
      scripts: true,
      run: (page) => verifyLongList(page, origin, name),
    });
  // Both compare times, so nothing runs beside them.
  for (const [name, verify] of [
    ["many rows", verifyManyRows],
    ["nested parts", verifyNested],
  ])
    steps.push({ name, scripts: true, alone: true, run: (page) => verify(page, origin) });
  const general = {
    "long list": (page, at) => verifyLongList(page, at, "tiles"),
    "long list of a table": (page, at) => verifyLongList(page, at, "table"),
    "many rows": verifyManyRows,
    "nested parts": verifyNested,
    looks: checkLooks,
    touch: checkTouch,
    "large text": checkLargeText,
    "right to left": checkDirection,
    narrow: (page, at, id) => checkNarrow(page, at, id, pages[id]),
    manual: (page) => narrow(page, true),
    example: (page, at, id) => checkExample(page, at, id, pages[id]),
    "scroll bars": (page, at, id) => checkScrollBars(page, at, id, false),
    application: checkInApplication,
    keyboard: checkKeyboard,
    stays: checkStays,
    portable: (page, at, id) => verifyPortable(page, at, id, files),
    copied: verifyCopied,
    "own page": verifyOwnPage,
    "code words": verifyCodeWords,
    "neutral button": verifyNeutral,
    cards: verifyCardParts,
    accents: verifyAccents,
    "words on a picture": verifyScene,
    "exact share": verifyShare,
    "late font": verifyLateFont,
    "late drawing": verifyLateDrawing,
    "picture spots": verifySpots,
    document: verifyDocument,
    people: verifyPeople,
    "shorter pages": verifyShorter,
    ticks: verifyTicks,
    "second button": verifySecondButton,
    "button ground": verifyButtonGround,
    "button places": verifyButtonPlaces,
  };
  steps.push(...plantedSteps(origin, general, open));
  return { origin, steps, open, close: () => server.close() };
}

/** `more` are checks that need no guide. They stand in the same list, so ONLY finds them and none ends the run. */
export async function verifyGuide(browser, barred, packageDir, more = []) {
  const { steps, open, close } = await openGuide(browser, barred, packageDir);
  try {
    await runSteps([...more, ...steps], open);
  } finally {
    close();
  }
}
