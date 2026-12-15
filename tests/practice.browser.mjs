import assert from "node:assert/strict";

async function checkCards(page) {
  const cards = page.locator("details.jsy-answer-card:has(.jsy-answer-card__stub)");
  assert.equal(await cards.count(), 3);
  const compact = cards.nth(1);
  const stub = compact.locator(".jsy-answer-card__stub");
  assert.equal(await stub.evaluate((el) => getComputedStyle(el).flexDirection), "column-reverse");
  await compact.evaluate((el) => (el.style.inlineSize = "16em"));
  assert.equal(await stub.evaluate((el) => getComputedStyle(el).flexDirection), "row");
  await compact.evaluate((el) => el.style.removeProperty("inline-size"));
  for (const card of [cards.first(), compact]) {
    const summary = card.locator("summary");
    const body = card.locator(".jsy-answer-card__body");
    assert.equal(await body.isVisible(), false);
    await summary.press("Enter");
    assert.equal(await body.isVisible(), true);
    assert.ok(await summary.evaluate((el) => el.matches(":focus")));
    assert.equal(await card.locator(".jsy-answer-card__reveal").isVisible(), false);
    assert.equal(await card.locator(".jsy-answer-card__hide").isVisible(), true);
    await summary.press("Space");
    assert.equal(await body.isVisible(), false);
  }
}

async function checkQuickCards(page, scripts) {
  const groups = page.locator("form[data-card-set]");
  const picks = groups.first();
  const pair = groups.nth(1);
  const recall = groups.last();
  assert.equal(await groups.count(), 3);
  if (!scripts) {
    for (const [index, result] of [
      /Incorrect/,
      /Correct/,
      /Correct/,
      /Incorrect/,
      /Tidal range/,
    ].entries()) {
      const ticket = groups.locator("details").nth(index);
      const summary = ticket.locator("summary");
      await summary.press("Space");
      assert.match(await ticket.innerText(), result);
      await summary.press("Enter");
      assert.doesNotMatch(await ticket.innerText(), result);
    }
    return;
  }

  const [low, high] = await picks.getByRole("button").all();
  const [rising, falling] = await pair.getByRole("button").all();
  const card = recall.getByRole("button");
  const expanded = (button) => button.getAttribute("aria-expanded");
  const heights = () => groups.evaluateAll((items) => items.map((item) => item.offsetHeight));
  const before = await heights();
  await low.press("Space");
  assert.equal(await low.getAttribute("aria-pressed"), "true");
  assert.match(await low.innerText(), /Incorrect/);
  assert.match(await high.innerText(), /Correct/);
  assert.equal(
    await high.evaluate((el) => el.classList.contains("jsy-answer-card--correct")),
    true,
  );
  await high.press("Enter");
  assert.equal(await low.getAttribute("aria-pressed"), "false");
  assert.doesNotMatch(await low.innerText(), /Incorrect/);
  assert.match(await picks.getByRole("status").textContent(), /Correct/);
  await high.press("Space");
  assert.equal(await picks.locator(".jsy-answer-card--correct").count(), 0);

  assert.doesNotMatch(await pair.ariaSnapshot(), /Incorrect/);
  await falling.press("Enter");
  assert.equal(await expanded(falling), "true");
  assert.equal(await expanded(rising), "false");
  assert.match(await falling.ariaSnapshot(), /Incorrect/);
  assert.match(await pair.getByRole("status").textContent(), /falls by 2 m/);
  await rising.press("Space");
  assert.equal(await expanded(falling), "false");
  assert.equal(await expanded(rising), "true");
  assert.match(await rising.ariaSnapshot(), /Correct/);
  assert.doesNotMatch(await card.ariaSnapshot(), /Tidal range/);
  await card.press("Enter");
  assert.ok(await card.evaluate((el) => el.matches(":focus-visible")));
  assert.match(await card.ariaSnapshot(), /Tidal range/);
  assert.equal(await expanded(rising), "true");
  assert.deepEqual(await heights(), before);
  const turn = card.locator(".jsy-answer-card__turn");
  await turn.evaluate((el) => Promise.all(el.getAnimations().map((effect) => effect.finished)));
  assert.equal(await turn.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m11), -1);
  await card.press("Space");
  assert.equal(await expanded(card), "false");
  assert.doesNotMatch(await card.ariaSnapshot(), /Tidal range/);
  await low.click();
  await card.click();
}

async function checkCardGuide(page, origin, scripts) {
  await page.goto(`${origin}/answer-cards.html`);
  await page.evaluate(() => document.fonts.ready);
  await checkQuickCards(page, scripts);
  if (!scripts) return;
  const active = page.locator('[data-card-set] :is([aria-pressed="true"], [aria-expanded="true"])');
  assert.equal(await active.count(), 3);
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await active.first().waitFor({ state: "detached" });
  await page.emulateMedia({ reducedMotion: "reduce", forcedColors: "active" });
  try {
    const card = page.locator("button.jsy-answer-card--recall");
    await card.click();
    assert.match(await card.ariaSnapshot(), /Tidal range/);
    assert.equal(await card.evaluate((el) => el.getAnimations({ subtree: true }).length), 0);
    await page.locator('[data-card-set="highlight"] button').first().click();
    const letters = page.locator(".jsy-answer-card__letter");
    assert.ok(
      await letters.evaluateAll((items) =>
        items.every((item) => {
          const style = getComputedStyle(item);
          return (
            style.color !== style.backgroundColor &&
            style.color === getComputedStyle(item.nextElementSibling).color
          );
        }),
      ),
    );
  } finally {
    await page.emulateMedia({ reducedMotion: "no-preference", forcedColors: "none" });
  }
}

async function checkAnswers(page, first, second) {
  const progress = page.locator("#checked");
  const check = first.locator("[type=submit]");
  const radios = first.getByRole("radio");
  assert.equal(await progress.getAttribute("max"), "3");
  await check.press("Enter");
  await first.locator(".jsy-notice--warning").waitFor();
  assert.equal(await progress.getAttribute("value"), "0");
  await radios.first().press("Space");
  await page.keyboard.press("ArrowRight");
  assert.ok(await radios.nth(1).isChecked());
  assert.equal(await first.locator(".jsy-notice").isVisible(), false);
  await check.press("Enter");
  await first.locator(".jsy-notice--error").waitFor();
  assert.equal(await progress.getAttribute("value"), "1");
  await first.getByRole("button", { name: "Try again" }).press("Enter");
  assert.ok(await radios.first().evaluate((el) => el.matches(":focus")));
  assert.equal(await first.locator("input:checked").count(), 0);
  assert.equal(await progress.getAttribute("value"), "0");
  await radios.nth(2).press("Space");
  await check.press("Enter");
  await first.locator(".jsy-notice--success").waitFor();
  assert.match(await first.getByRole("status").innerText(), /12 hours/);
  const choices = second.getByRole("checkbox");
  const submit = second.locator("[type=submit]");
  await choices.first().press("Space");
  await choices.nth(1).press("Space");
  assert.equal(await second.locator(".jsy-question__result:visible").count(), 0);
  await submit.press("Enter");
  assert.deepEqual(await second.locator(".jsy-question__result:visible").allTextContents(), [
    "Correct",
    "Incorrect",
    "Missed answer",
  ]);
  assert.equal(await progress.getAttribute("value"), "2");
  await choices.nth(1).press("Space");
  assert.equal(await second.locator(".jsy-question__result:visible").count(), 0);
  assert.equal(await progress.getAttribute("value"), "1");
  await submit.press("Enter");
  await second.locator(".jsy-notice--error").waitFor();
  await choices.last().press("Space");
  await submit.press("Enter");
  await second.locator(".jsy-notice--success").waitFor();
  const last = page.locator("#outer-pier");
  await last.getByRole("radio").first().press("Space");
  await last.locator("[type=submit]").press("Enter");
  await last.locator("[type=submit]").press("Enter");
  assert.equal(await progress.getAttribute("value"), "3");
  assert.equal(await page.locator(".jsy-notice--success:visible").count(), 3);
  await page.locator("summary:has(.jsy-answer-card__stub)").first().press("Space");
  await page.locator("button.jsy-answer-card--recall").press("Space");
  assert.equal(await progress.getAttribute("value"), "3");
  await page.getByRole("button", { name: "Start over" }).press("Enter");
  assert.equal(await page.locator('[data-card-set] [aria-expanded="true"]').count(), 0);
  assert.equal(
    await page.locator("main input:checked, main details[open], main .jsy-notice:visible").count(),
    0,
  );
  assert.equal(await progress.getAttribute("value"), "0");
  assert.ok(await first.evaluate((el) => el.matches(":focus")));
}

export async function verifyPractice(page, origin, scripts) {
  const wide = { width: 1280, height: 800 };
  await page.setViewportSize(wide);
  await checkCardGuide(page, origin, scripts);
  await page.goto(`${origin}/article.html?theme=blue`);
  await page.getByRole("link", { name: /Test your chart reading/ }).press("Enter");
  await page.waitForURL("**/practice.html*");
  if (scripts) assert.equal(new URL(page.url()).search, "?theme=blue");
  assert.equal(await page.locator(".jsy-masthead [aria-current]").textContent(), "Article");
  assert.equal(
    await page.locator(".jsy-footer [aria-current]").textContent(),
    "Tide chart practice",
  );
  await page.evaluate(() => document.fonts.ready);
  const first = page.locator("#north-basin");
  const second = page.locator("#south-quay");
  assert.equal(await first.getByRole("radio").count(), 4);
  assert.equal(await second.getByRole("checkbox").count(), 4);
  assert.equal(await page.locator("main legend").count(), 3);
  const context = first.locator("figure");
  const form = first.locator("form");
  const chart = await context.boundingBox();
  assert.ok(chart.x + chart.width <= (await form.boundingBox()).x);
  await first.evaluate((el) => (el.style.inlineSize = "22em"));
  const small = await context.boundingBox();
  assert.ok(small.y + small.height <= (await form.boundingBox()).y);
  await first.evaluate((el) => el.style.removeProperty("inline-size"));
  await context.locator("summary").press("Space");
  assert.match(await context.locator("details").innerText(), /06:00/);
  await checkCards(page);
  await page.setViewportSize({ width: 360, height: 740 });
  assert.equal(await page.locator("#checked").isVisible(), scripts);
  assert.equal(await first.locator("[type=submit]").isVisible(), scripts);
  assert.equal(await first.locator("[data-explanation]").isVisible(), !scripts);
  if (scripts) {
    await checkAnswers(page, first, second);
  } else {
    await first.getByRole("radio").first().press("Space");
    await first.locator("[data-explanation] summary").press("Enter");
    assert.match(await first.locator("[data-explanation]").innerText(), /12 hours/);
    await first.getByRole("button", { name: "Clear choices" }).press("Enter");
    assert.equal(await first.locator("input:checked").count(), 0);
  }
  await second.getByRole("link", { name: /Watch South quay/ }).press("Enter");
  await page.waitForURL("**/gallery.html*#film-south-quay");
  await page.locator("video:target").waitFor();
  await page.setViewportSize(wide);
  if (scripts) {
    await page.goto(`${origin}/multiple-choice.html`);
    await second.getByRole("checkbox").first().check();
    await second.locator("[type=submit]").click();
    await second.locator(".jsy-notice--error").waitFor();
    await page.getByRole("button", { name: "Reset", exact: true }).click();
    await second.locator(".jsy-notice").waitFor({ state: "hidden" });
    assert.equal(await second.locator("input:checked").count(), 0);
  }
}
