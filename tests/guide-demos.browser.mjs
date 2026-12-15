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
    const live = demo.locator(":scope > .jsy");
    const toolbar = demo.locator(".guide-code");
    const code = toolbar.locator("code");
    const copy = toolbar.locator(".copy");
    assert.equal(await copy.isVisible(), scripts);
    assert.ok(await code.isHidden());
    const markup = await code.textContent();
    assert.match(markup, /^<!doctype html>/);
    assert.match(markup, /href="\.\/foundation\.css"/);
    assert.doesNotMatch(markup, /guide[.-]|preview\.js|\?theme=|https?:\/\//);
    if (scripts) {
      await page.bringToFront();
      await copy.click();
      await toolbar.locator("output").filter({ hasText: "Copied" }).waitFor();
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), markup);
      assert.match(markup, /data-jsy-scale="125"/);
    }
    await toolbar.locator("summary").press("Enter");
    assert.ok(await code.isVisible());
    // Compare resting styles. The pointer can still be over a control after
    // opening the code or submitting the previous copy in the same viewport.
    await page.mouse.move(0, 0);
    const width = await live.evaluate((el) => getComputedStyle(el).inlineSize);
    const expected = await presentation(page, null, live);
    const full = markup
      .replace("./foundation.css", "./all.css")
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
    await toolbar.locator("summary").press("Enter");
  }
}

export async function verifyGuideDemos(page, origin, scripts) {
  const initial = page.viewportSize();
  await page.setViewportSize({ width: 1400, height: 900 });
  const consumer = await page.context().newPage();
  // Give the clean documents the same relative asset base as the export.
  await consumer.goto(`${origin}/example-choices.html`);
  const query = scripts ? "?appearance=dark&theme=blue&density=compact&scale=125" : "";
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
    assert.equal(await page.locator('.guide-demo > [data-jsy-scale="100"]').count(), 6);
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
  for (const path of ["choices", "detail-pages"]) {
    await page.goto(`${origin}/${path}.html?appearance=contrast&scale=200`);
    for (const summary of await page.locator(".guide-code summary").all()) await summary.click();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
  }
  await page.setViewportSize(initial);
}
