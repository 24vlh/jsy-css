import assert from "node:assert/strict";
import { forces } from "./browser.mjs";
import { each, fonts, still } from "./still.mjs";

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

async function checkCardGuide(page, origin, scripts) {
  await page.goto(`${origin}/answer-cards.html`);
  await fonts(page);
  const examples = page.locator(".jsy-manual__stage > .jsy:not(#sample)");
  assert.equal(await examples.count(), 5);
  for (const card of await each(examples.locator("form.jsy-answer-card--pick"))) {
    await card.getByRole("radio").first().press("Space");
    if (scripts) {
      await card.locator(".jsy-question__option--correct").waitFor();
      await card.getByRole("button", { name: "Try again" }).press("Enter");
    } else await card.locator("summary").click();
  }
  const cards = page.locator("#sample form.jsy-answer-card--pick");
  const crest = cards.first();
  const tide = cards.last();
  const recall = page.locator('#sample [data-card-set="recall"]');
  assert.equal(await cards.count(), 2);
  for (const card of [crest, tide]) {
    assert.equal(await card.locator("fieldset").count(), 1);
    assert.equal(await card.getByRole("radio").count(), 2);
    assert.equal(await card.locator(".jsy-answer-card .jsy-answer-card").count(), 0);
    assert.equal(await card.locator("[data-explanation]").isVisible(), !scripts);
  }
  if (!scripts) {
    for (const [card, result] of [
      [crest, /B is the crest/],
      [tide, /A rises by 2 m/],
      [recall, /Tidal range/],
    ]) {
      if (card !== recall) await card.getByRole("radio").first().press("Space");
      const summary = card.locator("summary");
      await summary.press("Space");
      assert.match(await card.innerText(), result);
      await summary.press("Enter");
      assert.doesNotMatch(await card.innerText(), result);
    }
    return;
  }

  const low = crest.getByRole("radio").first();
  const high = crest.getByRole("radio").last();
  const rising = tide.getByRole("radio").first();
  const falling = tide.getByRole("radio").last();
  const results = (card) => card.locator(".jsy-question__result:visible").allTextContents();
  const sizes = () =>
    cards.evaluateAll((items) => items.map((item) => [item.offsetWidth, item.offsetHeight]));
  const before = await sizes();
  await low.press("Space");
  assert.deepEqual(await results(crest), ["Incorrect", "Correct"]);
  assert.deepEqual(await results(tide), []);
  assert.equal(await crest.evaluate((el) => el.getAnimations().length), 0);
  await page.keyboard.press("ArrowRight");
  assert.ok(await high.isChecked());
  assert.deepEqual(await results(crest), ["Correct"]);

  // Pause the card in the same event loop turn as selection, even on a busy runner.
  const selectAndPause = () =>
    tide.evaluate((card) => {
      card.querySelector("input").click();
      const animation = card
        .getAnimations()
        .find((item) => item.animationName === "jsy-answer-flip");
      animation.pause();
      animation.currentTime = animation.effect.getTiming().duration * 0.4;
      return animation.effect.target === card && getComputedStyle(card).transform !== "none";
    });
  assert.ok(await selectAndPause());
  assert.deepEqual(await results(tide), []);
  await rising.press("ArrowRight");
  assert.ok(await falling.isChecked());
  assert.deepEqual(await results(tide), []);
  await tide.evaluate((card) => card.getAnimations()[0].finish());
  assert.deepEqual(await results(tide), ["Correct", "Incorrect"]);
  assert.match(await tide.getByRole("status").textContent(), /A rises by 2 m/);
  assert.ok(await falling.evaluate((el) => el.matches(":focus")));
  assert.deepEqual(await sizes(), before);
  await tide.getByRole("button", { name: "Try again" }).press("Enter");
  assert.deepEqual(await results(tide), []);
  assert.ok(await rising.evaluate((el) => el.matches(":focus")));
  assert.ok(await high.isChecked());
  assert.ok(await selectAndPause());

  const card = recall.getByRole("button");
  assert.doesNotMatch(await card.ariaSnapshot(), /Tidal range/);
  await card.press("Enter");
  assert.ok(await card.evaluate((el) => el.matches(":focus-visible")));
  assert.match(await card.ariaSnapshot(), /Tidal range/);
  const turn = card.locator(".jsy-answer-card__turn");
  await still(turn);
  assert.equal(await turn.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m11), -1);
  await card.press("Space");
  assert.doesNotMatch(await card.ariaSnapshot(), /Tidal range/);

  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await cards.locator("input:checked").first().waitFor({ state: "detached" });
  assert.deepEqual(await results(crest), []);
  assert.deepEqual(await results(tide), []);
  assert.equal(await tide.evaluate((el) => el.getAnimations().length), 0);

  await page.emulateMedia({ reducedMotion: "reduce", forcedColors: "active" });
  try {
    await rising.press("Space");
    assert.deepEqual(await results(tide), ["Correct"]);
    assert.equal(await tide.evaluate((el) => el.getAnimations().length), 0);
    await card.click();
    assert.match(await card.ariaSnapshot(), /Tidal range/);
    assert.equal(await card.evaluate((el) => el.getAnimations({ subtree: true }).length), 0);
    // Both faces must use the same system ink as the button in forced colours.
    if (forces("both sides of a card"))
      assert.ok(
        await turn.evaluate((el) =>
          [...el.children].every(
            (face) => getComputedStyle(face).color === getComputedStyle(el.parentElement).color,
          ),
        ),
      );
    const diagram = tide.locator("svg");
    assert.ok(
      await diagram.evaluate(
        (el) =>
          getComputedStyle(el.querySelector("text")).fill !==
          getComputedStyle(el.querySelector("circle")).fill,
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
  await page.locator(".jsy-answer-card--pick input").first().press("Space");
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
  assert.match(
    await page.locator('.jsy-masthead [aria-current="page"]').textContent(),
    /^Tide chart practice/,
  );
  assert.equal(
    await page.locator(".jsy-footer [aria-current]").textContent(),
    "Tide chart practice",
  );
  await fonts(page);
  const first = page.locator("#north-basin");
  const second = page.locator("#south-quay");
  assert.equal(await first.getByRole("radio").count(), 4);
  assert.equal(await second.getByRole("checkbox").count(), 4);
  assert.equal(await page.locator("form[data-question] legend").count(), 3);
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
