import assert from "node:assert/strict";

export async function verifyReadingJourney(source, origin, scripts) {
  const page = await source.context().newPage();
  const el = (selector) => page.locator(selector);
  const click = (selector) => el(selector).click();
  const focused = (selector) => el(selector).evaluate((node) => node === document.activeElement);
  const text = (selector) => el(selector).textContent();
  const open = async (selector) => {
    if (!(await el(selector).evaluate((node) => node.open))) await click(`${selector} > summary`);
  };
  if (scripts) {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "share", {
        value: async (data) => {
          window.shared = data;
          throw new DOMException("Cancelled", "AbortError");
        },
      });
      Object.defineProperty(navigator, "clipboard", { value: undefined });
    });
  }
  await page.setViewportSize({ width: 1420, height: 940 });
  await page.goto(`${origin}/journal.html`);
  await click('#sample a[href*="reading-journey.html"]');
  await page.waitForURL("**/reading-journey.html*");
  const headings = await el("#sample [data-passage]").allTextContents();
  assert.equal(headings.length, 7);
  assert.deepEqual(await el(".jsy-contents nav a").allTextContents(), headings);
  assert.equal(await el("#sample video").count(), 0);
  await click('#sample .jsy-cover a[href="#morning"]');
  await click("#second-citation");
  await click('a[href="#second-citation"]');
  assert.ok(await focused("#second-citation"));
  await click("#evening-excerpt");
  await click('#evening + p ~ p a[href="#evening-excerpt"]');
  assert.ok(await focused("#evening-excerpt"));
  const answer = el('.jsy-answer-card input[value="2"]');
  await answer.check();
  await click('a[href="#finish"]:first-of-type:has-text("Skip")');
  assert.ok(await focused("#finish"));
  assert.equal(await el("dialog[open]").count(), 0);
  await click('#finish + nav + div a[href="#crest"]');
  assert.ok(await answer.isChecked());
  assert.equal(await el("#offer").isVisible(), scripts);
  if (!scripts) {
    assert.match(await el("#replay").getAttribute("href"), /theatre.html#watch-south-quay-4/);
    await open("[data-explanation]");
    assert.match(await text("[data-explanation]"), /B/);
    await page.close();
    return;
  }
  const filter = el("#find-passage");
  await filter.fill("evening");
  const result = '.jsy-contents a[href="#evening"]';
  await click(result);
  await el(`${result}[aria-current="location"]`).waitFor({ state: "attached" });
  await click("#evening ~ .jsy-document__markers button");
  await click("#evening ~ .jsy-document__markers a");
  assert.ok(await focused(result));
  assert.equal(await filter.inputValue(), "evening");
  await open("#share-story");
  const scope = el("#scope");
  const link = el("#share-story input");
  await scope.selectOption("passage");
  assert.match(await link.inputValue(), /higher-tide#evening$/);
  for (const [i, portrait] of [true, false].entries()) {
    const figure = el(".jsy-gallery .jsy-media").nth(i);
    const expand = figure.locator("a");
    await figure.locator("img").click();
    assert.equal(await el("dialog[open]").count(), 0);
    await expand.press("Enter");
    await el(".jsy-viewer img").waitFor();
    assert.equal(
      await el(".jsy-viewer img").evaluate((image) => image.naturalWidth < image.naturalHeight),
      portrait,
    );
    await page.keyboard.press("Escape");
    assert.ok(await expand.evaluate((node) => document.activeElement === node));
  }
  const video = el("#clip video");
  async function at(second) {
    await video.evaluate((node, time) => {
      node.pause();
      node.currentTime = time;
    }, second);
    await page.waitForFunction((time) => {
      const node = document.querySelector("#clip video");
      return (
        !node.seeking &&
        Math.floor(node.currentTime) === time &&
        !document.getElementById("save-time").disabled
      );
    }, second);
  }
  await click("#replay");
  await el("#save-time:enabled").waitFor();
  await at(4);
  await click("#save-time");
  await click("#link-time");
  await page.keyboard.press("Escape");
  await el("#replay:focus").waitFor();
  assert.ok(await answer.isChecked());
  assert.match(await text('.jsy-answer-card [role="status"]'), /^Correct/);
  assert.match(await link.inputValue(), /south-quay\?t=4$/);
  await open("#places");
  assert.match(await text("#recent"), /off/);
  assert.match(await text("#bookmarks"), /0:04/);
  await el("#remember").check();
  await click("#bookmarks [data-place]");
  await el("#save-time:enabled").waitFor();
  await at(11);
  await click('#clip [data-clip="North basin"]');
  assert.equal(await scope.inputValue(), "article");
  await el("#save-time:enabled").waitFor();
  await at(3);
  await click("#link-time");
  await click("#clip form button");
  await el("#bookmarks button:focus").waitFor();
  assert.match(await text("#recent"), /0:11/);
  assert.match(await link.inputValue(), /north-basin\?t=3$/);
  assert.match(await text("#link-title"), /North basin/);
  await scope.selectOption("film");
  assert.match(await link.inputValue(), /films\/north-basin$/);
  assert.match(await text("#link-title"), /Two equal peaks/);
  await click("#forget");
  assert.equal(await el("#recent button").count(), 0);
  assert.match(await text("#bookmarks"), /0:04/);
  await el("#remember").uncheck();
  for (const [state, reason, count] of [
    ["offline", /unknown/, 0],
    ["missing", /removed/, 1],
    ["revised", /revised/, 1],
    ["current", /0:04/, 2],
  ]) {
    await el("#availability").selectOption(state);
    assert.match(await text("#bookmarks"), reason);
    assert.equal(await el("#bookmarks :is([data-place],a)").count(), count);
  }
  await open("#places details");
  await click("#review-copy");
  await click("#cancel-copy");
  assert.match(await text("#club-list"), /0 bookmarks/);
  await click("#review-copy");
  await click("#morning ~ .jsy-document__markers button");
  assert.ok(await el("#copy-plan").isHidden());
  await click("#review-copy");
  await click("#confirm-copy");
  await click("#review-copy");
  assert.match(await text("#copy-plan"), /0 new · 3 already/);
  assert.ok(await el("#confirm-copy").isDisabled());
  await click("#cancel-copy");
  await el("#availability").selectOption("missing");
  await page.getByRole("button", { name: "Remove bookmark · Evening on the steps" }).click();
  assert.equal(await text("#evening ~ .jsy-document__markers button"), "Save passage");
  assert.match(await text("#bookmarks"), /0:04/);
  assert.match(await text("#club-list"), /3 bookmarks/);
  await el("#availability").selectOption("current");
  await scope.selectOption("programme");
  await click("#share-story [data-send]");
  assert.deepEqual(await page.evaluate(() => window.shared), {
    title: "Coastal films · Full programme",
    url: "https://example.org/films",
  });
  assert.match(await text("#share-story [role=status]"), /cancelled/);
  await click("#share-story [data-copy-link]");
  const selected = (field) =>
    field.evaluate(
      (node) =>
        node.selectionStart === 0 &&
        node.selectionEnd === node.value.length &&
        node.value.length > 0,
    );
  assert.ok(await selected(link));
  await open("#feedback");
  await el("#note").fill("The upper ring was dry.");
  await el("#lookup-failure").check();
  await click("#preview-note");
  await click("#copy-note");
  const draft = el("#draft textarea");
  assert.match(await draft.inputValue(), /unavailable\nThe upper ring was dry/);
  assert.ok(await selected(draft));
  await el("#note").fill("A second observation");
  assert.ok(await draft.isHidden());
  await click("#offer");
  await click("#preview-edition");
  await page.keyboard.press("Escape");
  await el("#offer:focus").waitFor();
  await click("#offer");
  assert.ok(await el("#proposal").isHidden());
  await el("#edition").selectOption("club");
  await click("#preview-edition");
  assert.match(await text("#proposal"), /€4 monthly/);
  await el("#topic").selectOption({ index: 1 });
  assert.ok(await el("#proposal").isHidden());
  await click("#preview-edition");
  await el("#fail-once").check();
  await click("#apply-edition");
  await el('#apply-edition:has-text("Retry")').waitFor();
  assert.match(await text("#edition-status"), /unchanged/);
  await click("#apply-edition");
  await el('#edition-status:has-text("Sample updated")').waitFor();
  assert.match(await text("#edition-status"), /Tide charts/);
  await click("#preferences form button:has-text('Back')");
  await click('.jsy-invitation a[href="#finish"]');
  assert.ok(await focused("#finish"));
  assert.equal(await filter.inputValue(), "evening");
  assert.ok(await answer.isChecked());

  await page.setViewportSize({ width: 720, height: 370 });
  await page.goto(`${origin}/reading-journey.html?scale=200&appearance=contrast`);
  await open(".jsy-contents");
  await click('.jsy-contents a[href="#finish"]');
  await el('.jsy-contents a[href="#finish"][aria-current="location"]').waitFor({
    state: "attached",
  });
  assert.ok(
    await el("#finish").evaluate((node) => {
      const top = node.getBoundingClientRect().top;
      return (
        top >= document.querySelector(".masthead").getBoundingClientRect().bottom &&
        top < innerHeight
      );
    }),
  );
  await click("#finish ~ .jsy-document__markers a");
  assert.ok(await focused('.jsy-contents a[href="#finish"]'));
  await page.close();
}
