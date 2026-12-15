import assert from "node:assert/strict";

async function checkCards(page) {
  const cards = page.locator(".jsy-answer-card");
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
  await page.locator(".jsy-answer-card summary").first().press("Space");
  await page.getByRole("button", { name: "Start over" }).press("Enter");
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
