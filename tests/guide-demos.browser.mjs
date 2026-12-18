import assert from "node:assert/strict";
import { profiles } from "../scripts/places.mjs";
import { presentation } from "./guide-presentation.mjs";

async function checkRelationships(page) {
  const issues = await page.evaluate(() => {
    const ids = [...document.querySelectorAll("[id]")].map((el) => el.id);
    const missing = ids.filter((id, i) => ids.indexOf(id) !== i);
    for (const attr of ["for", "aria-describedby", "aria-labelledby"]) {
      for (const el of document.querySelectorAll(`[${attr}]`)) {
        for (const id of el.getAttribute(attr).split(/\s+/)) {
          if (!ids.includes(id)) missing.push(id);
        }
      }
    }
    for (const link of document.querySelectorAll('a[href^="#"]')) {
      if (!ids.includes(link.hash.slice(1))) missing.push(link.hash);
    }
    for (const input of document.querySelectorAll("input")) {
      if (!input.labels.length) missing.push(input.name);
    }
    return missing;
  });
  assert.deepEqual(issues, []);
}

async function checkDemos(page, consumer, scripts, count) {
  const demos = page.locator(".guide-demo");
  assert.equal(await demos.count(), count);
  for (const demo of await demos.all()) {
    const live = demo.locator(".jsy-manual__stage > .jsy");
    await demo.locator(":scope > .jsy-manual__heading button").click();
    const toolbar = demo.locator(".manual-document");
    await toolbar.locator("summary").click();
    const code = toolbar.locator("code");
    const copy = toolbar.locator("[data-copy]");
    assert.equal(await copy.isVisible(), scripts);
    assert.ok(await code.isVisible());
    const markup = await code.textContent();
    assert.match(markup, /^<!doctype html>/);
    assert.match(markup, /href="\.\/(?:developer|foundation)\.css"/);
    assert.doesNotMatch(markup, /guide[.-]|preview\.js|\?theme=|https?:\/\//);
    if (scripts) {
      await page.bringToFront();
      await copy.click();
      await toolbar.locator("output").filter({ hasText: "Copied" }).waitFor();
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), markup);
      assert.match(markup, /data-jsy-scale="125"/);
    }
    await page.keyboard.press("Escape");
    assert.ok(await code.isHidden());
    // Compare resting styles. The pointer can still be over a control after
    // opening the code or submitting the previous copy in the same viewport.
    await page.mouse.move(0, 0);
    // Opening the code scrolls past a long article. Compare its initial reading
    // position with the freshly loaded copy, including the active contents link.
    if (scripts && (await live.locator(".jsy-document__layout").count())) {
      await live.evaluate((root) => root.scrollIntoView({ block: "start" }));
      await live.locator('.jsy-contents li:first-child a[aria-current="location"]').waitFor({
        state: "attached",
      });
    }
    const width = await live.evaluate((el) => getComputedStyle(el).inlineSize);
    const expected = await presentation(page, null, live);
    const full = markup
      .replace(/\.\/(?:foundation|developer)\.css/, "./all.css")
      .replaceAll(/<link rel="stylesheet" href="\.\/(?:components|patterns)\/[\w-]+\.css">/g, "");
    for (const html of [markup, full]) {
      await consumer.mouse.move(0, 0);
      await consumer.setContent(html);
      await consumer.evaluate(() => document.fonts.ready);
      const root = consumer.locator("body > .jsy");
      await checkRelationships(consumer);
      assert.deepEqual(await presentation(consumer, width, root), expected, await consumer.title());
      if (scripts) {
        const selected = (node) =>
          node.locator("input:checked").evaluateAll((els) => els.map((el) => el.value));
        assert.deepEqual(await selected(root), await selected(live));
      }
      for (const media of await root.locator("img, video").all()) {
        assert.ok(await media.evaluate((el) => el.naturalWidth || el.videoWidth));
      }
      if ((await root.locator("#export-format").count()) && scripts) {
        await root.locator('[value="csv"]').check();
        await root.locator('[type="submit"]').click();
        assert.equal(await root.locator("output").textContent(), "CSV selected.");
      }
    }
  }
}

async function checkLayouts(page, origin) {
  await page.goto(`${origin}/layout.html?appearance=light&theme=blue&density=regular`);
  const tool = page.locator("#sample summary").first();
  const table = page.locator("#sample .jsy-table-scroll");
  const layout = () =>
    page.locator("#sample .jsy-grid").evaluate((grid) => {
      const [tools, region] = grid.children;
      const row = region.querySelector("td");
      return {
        sideBySide: tools.offsetTop === region.offsetTop,
        gap: getComputedStyle(grid).gap,
        tool: getComputedStyle(tools.querySelector("summary")).paddingBlockStart,
        table: getComputedStyle(row).paddingBlockStart,
        size: getComputedStyle(row).fontSize,
      };
    });
  const normal = { sideBySide: true, gap: "22px", tool: "15px", table: "9px", size: "16px" };
  assert.deepEqual(await layout(), normal);
  const borders = await page.locator("#admin .jsy-disclosure").evaluate((el) => {
    const table = el.previousElementSibling;
    const next = el.cloneNode(true);
    const edges = () => [
      getComputedStyle(el).borderTopWidth,
      getComputedStyle(el).borderBottomWidth,
    ];
    const attached = edges();
    table.hidden = true;
    el.after(next);
    const consecutive = edges();
    next.hidden = true;
    const standalone = edges();
    next.remove();
    table.hidden = false;
    return { attached, consecutive, standalone };
  });
  assert.deepEqual(borders, {
    attached: ["0px", "1px"],
    consecutive: ["1px", "0px"],
    standalone: ["1px", "1px"],
  });
  await page.getByRole("radio", { name: "Compact", exact: true }).click();
  assert.deepEqual(await layout(), { ...normal, gap: "14px" });
  await tool.click();
  assert.equal(await tool.evaluate((el) => el.parentElement.open), true);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  assert.ok(await table.evaluate((el) => el.matches(":focus-visible")));
  assert.equal(await table.evaluate((el) => getComputedStyle(el).outlineWidth), "3px");
  assert.equal(await table.evaluate((el) => getComputedStyle(el).outlineStyle), "solid");
  await page.locator('#options select[name="scale"]').selectOption("200");
  assert.deepEqual(await layout(), { ...normal, sideBySide: false, gap: "14px", size: "32px" });
  assert.equal(await tool.evaluate((el) => el.parentElement.open), true);
  await page.emulateMedia({ forcedColors: "active" });
  const panel = page.locator("#panel .jsy-manual__stage > .jsy");
  assert.deepEqual(await panel.locator("dd").allTextContents(), [
    "Harbour gauge",
    "2.4 m at 10:30",
    "No sample",
    "0",
    "Outcome unknown",
  ]);
  const mark = page.locator("#admin .jsy-status--positive");
  assert.ok(
    await mark.evaluate((el) => {
      const dot = getComputedStyle(el, "::before");
      return dot.backgroundColor === dot.borderColor;
    }),
  );
  await page.emulateMedia({ forcedColors: "none" });
  await page.setViewportSize({ width: 320, height: 740 });
  assert.ok(await table.evaluate((el) => el.scrollWidth === el.clientWidth));
  await page.setViewportSize({ width: 1400, height: 900 });
}

export async function verifyGuideDemos(page, origin, scripts) {
  const initial = page.viewportSize();
  await page.setViewportSize({ width: 1400, height: 900 });
  const consumer = await page.context().newPage();
  // Fluid headings depend on the viewport as well as the example width.
  await consumer.setViewportSize(page.viewportSize());
  // Give the clean documents the same relative asset base as the export.
  await consumer.goto(`${origin}/example-choices.html`);
  const query = scripts ? "?appearance=dark&theme=blue&density=compact&scale=125" : "";
  await page.goto(`${origin}/manual.html${query}`);
  await checkDemos(page, consumer, scripts, 2);
  const html = page.locator('#sample [commandfor="meter-source"]');
  await html.press("Enter");
  await page.locator("#meter-source:modal").waitFor();
  assert.ok(await page.locator("#example-source").isHidden());
  await page.keyboard.press("Escape");
  assert.ok(await html.evaluate((el) => el.matches(":focus")));
  await page.goto(`${origin}/icons.html${query}`);
  await checkDemos(page, consumer, scripts, 4);
  for (const id of [
    "files",
    "inspection",
    "developer",
    "project",
    "installation",
    "tool-reference",
    "launcher",
    "record-inspector",
    "setup-manager",
    "project-disks",
    "administration",
    "activity-reports",
    "device-operations",
    "theatre",
    "reading-journey",
  ]) {
    await page.goto(`${origin}/${id}.html${query}`);
    await checkDemos(page, consumer, scripts, 3);
  }
  await page.goto(`${origin}/layout.html${query}`);
  await checkDemos(page, consumer, scripts, 6);
  for (const demo of await page
    .locator(".jsy-manual__examples .guide-demo:not(:has(#sample))")
    .all()) {
    const content = demo.locator(".jsy-manual__stage > .jsy");
    const summary = content.locator("summary").filter({ hasText: "Check reading" });
    await summary.press("Space");
    assert.ok(await content.locator(".jsy-disclosure__body").isVisible());
    assert.ok(await demo.locator(".jsy-manual__heading button").isVisible());
  }
  if (scripts) await checkLayouts(page, origin);
  await page.goto(`${origin}/choices.html${query}`);
  await page.locator('#single [value="newest"]').press("ArrowDown");
  assert.ok(await page.locator('#single [value="oldest"]').isChecked());
  await page.locator('#multiple [value="labels"]').press("Space");
  assert.equal(await page.locator("#multiple :checked").count(), 2);
  await page.locator("#cards small").last().click();
  assert.ok(await page.locator('[value="weekly"]').isChecked());
  assert.ok(await page.locator("#disabled input").last().isDisabled());
  assert.ok(await page.locator('#sample [value="summary"]').isChecked());
  const form = page.locator("#export-format");
  await form.locator('[type="submit"]').click();
  assert.ok(await form.locator("input:invalid:focus").isVisible());
  if (scripts) {
    await form.locator('[value="pdf"]').check();
    await form.locator('[type="submit"]').click();
    assert.equal(await form.locator("output").textContent(), "PDF selected.");
    await form.locator('[type="reset"]').click();
    assert.equal(await form.locator("output").textContent(), "");
  } else {
    // The exported no-script source is the authored default, independent of user input.
    await page.goto(`${origin}/choices.html`);
  }
  await checkDemos(page, consumer, scripts, 6);
  if (scripts) {
    await page.locator(".guide-reset").click();
    assert.ok(await page.locator('#single [value="newest"]').isChecked());
    assert.equal(await page.locator("#multiple :checked").count(), 1);
    assert.ok(await page.locator('[value="daily"]').isChecked());
    assert.equal(await page.locator('.jsy-manual__stage > [data-jsy-scale="100"]').count(), 6);
  }
  await page.goto(`${origin}/detail-pages.html${query}`);
  for (const { slug, lesson } of Object.values(profiles)) {
    const group = lesson ? "#film" : "#reading";
    assert.equal(await page.locator(`${group} nav a[href="./${slug}.html${query}"]`).count(), 1);
  }
  await checkDemos(page, consumer, scripts, 3);
  await consumer.close();
  await page.locator("#film .jsy-disclosure summary").press("Space");
  assert.ok(await page.locator("#film .jsy-video__transcript").isVisible());
  await page.locator('#sample a[href="#tide"]').press("Enter");
  await page.locator("#tide:target:focus").waitFor();
  await page.setViewportSize({ width: 320, height: 720 });
  for (const path of ["choices", "detail-pages", "layout"]) {
    await page.goto(`${origin}/${path}.html?appearance=contrast&scale=200`);
    await page.locator('.guide-intro a[href^="#"]').click();
    await page.locator("h2:target").waitFor();
    assert.equal(await page.locator("h2:target:focus").count(), 0);
    await page.keyboard.press("Tab");
    assert.ok(
      await page
        .locator("h2:target")
        .evaluate((el) =>
          Boolean(
            el.compareDocumentPosition(document.activeElement) & Node.DOCUMENT_POSITION_FOLLOWING,
          ),
        ),
    );
    assert.ok(await page.locator(":focus-visible").isVisible());
    for (const trigger of await page.locator(".jsy-manual__heading button").all()) {
      await trigger.click();
      await page.locator(".manual-document:visible summary").click();
      await page.keyboard.press("Escape");
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
  }
  await page.setViewportSize(initial);
}
