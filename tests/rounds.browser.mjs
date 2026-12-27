import assert from "node:assert/strict";
import { phone, plays } from "./browser.mjs";
import { each, focused, fonts } from "./still.mjs";

async function dates(page, enhanced) {
  const departure = page.getByRole("form", { name: "Departure" });
  const visit = departure.locator('[name="start"]');
  const time = departure.locator('[name="time"]');
  const check = departure.locator("[data-check]");
  const result = departure.locator("output");
  const period = page.getByRole("form", { name: "Report period" });
  const first = period.locator('[name="start"]');
  const last = period.locator('[name="end"]');
  const days = period.locator("output");
  const submit = period.locator("[data-check]");
  assert.ok(await page.locator("#sample [readonly]").evaluate((el) => el.readOnly));
  assert.ok(await page.locator('#sample input[type="time"]:disabled').isVisible());
  assert.equal(await check.isVisible(), enhanced);
  await visit.fill("2028-02-29");
  await time.fill("00:00");
  await departure.locator('[type="reset"]').click();
  assert.equal(await visit.inputValue(), "");
  assert.equal(await time.inputValue(), "");
  if (!enhanced) return;

  await check.press("Enter");
  await focused(visit);
  assert.equal(await visit.getAttribute("aria-invalid"), "true");
  await visit.fill("2028-02-29");
  assert.ok(await departure.locator('[role="alert"]').isHidden());
  await check.click();
  assert.match(await result.innerText(), /Time undecided/);
  await time.evaluate((el) => {
    el.value = "12:10:25";
  });
  await check.click();
  await focused(time);
  assert.equal(await time.getAttribute("aria-invalid"), "true");
  await time.fill("00:00");
  await check.click();
  const midnight = await result.innerText();
  assert.doesNotMatch(midnight, /undecided/);
  assert.match(midnight, /2028/);
  await time.fill("13:05");
  assert.equal(await result.textContent(), "");
  await check.click();
  assert.notEqual(await result.innerText(), midnight);
  await submit.click();
  await focused(first);
  await first.fill("2026-03-07");
  await submit.click();
  await focused(last);
  await last.fill("2026-03-06");
  await submit.click();
  assert.equal(await last.getAttribute("aria-invalid"), "true");
  assert.match(await period.locator('[role="alert"]').innerText(), /on or after/);
  await last.fill("2026-03-07");
  await submit.click();
  assert.match(await days.innerText(), /1 day$/);
  await last.fill("2026-03-09");
  await submit.click();
  assert.match(await days.innerText(), /3 days$/);
  await period.locator('[type="reset"]').click();
  assert.equal(await first.inputValue(), "");
  assert.equal(await last.inputValue(), "");
  assert.equal(await visit.inputValue(), "2028-02-29");
  assert.doesNotMatch(await page.locator(".source code").textContent(), /2028-02-29/);
}

async function drag(page, from, to, cancel = false) {
  const handles = page.locator(".jsy-reorder__handle");
  const start = await handles.nth(from).boundingBox();
  const end = await handles.nth(to).boundingBox();
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, { steps: 6 });
  assert.ok(
    await page.locator(from < to ? ".jsy-reorder__after" : ".jsy-reorder__before").isVisible(),
  );
  if (cancel) await page.keyboard.press("Escape");
  await page.mouse.up();
  assert.equal(
    await page.locator(".jsy-reorder__moving, .jsy-reorder__before, .jsy-reorder__after").count(),
    0,
  );
}

async function reorder(page, enhanced) {
  const form = page.locator("[data-order]");
  const labels = form.locator("li strong");
  const original = await labels.allTextContents();
  assert.equal(original.length, 6);
  assert.equal(await form.locator("button:visible").count(), enhanced ? 13 : 0);
  if (!enhanced) return;
  await form.evaluate((el) => el.scrollIntoView());
  const up = form.getByRole("button", { name: "Move Harbour entrance up" });
  const down = form.getByRole("button", { name: "Move Harbour entrance down" });
  await up.press("Enter");
  assert.equal(await labels.first().innerText(), "Harbour entrance");
  assert.ok(await up.isDisabled());
  await focused(down);
  assert.match(
    await form.locator("output").innerText(),
    /Harbour entrance moved to position 1 of 6/,
  );
  await down.press("Space");
  await focused(down);
  assert.deepEqual(await labels.allTextContents(), original);
  await form.evaluate((el) => {
    el.addEventListener(
      "reorder",
      (event) => {
        event.preventDefault();
        el.dataset.request = JSON.stringify(event.detail);
      },
      { once: true },
    );
  });
  await down.click();
  assert.deepEqual(JSON.parse(await form.getAttribute("data-request")), {
    id: "harbour-entrance",
    from: 1,
    to: 2,
  });
  assert.deepEqual(await labels.allTextContents(), original);
  await drag(page, 0, 2, true);
  assert.deepEqual(await labels.allTextContents(), original);
  await drag(page, 0, 2);
  assert.equal(await labels.nth(2).innerText(), "North basin");
  await drag(page, 2, 0);
  assert.deepEqual(await labels.allTextContents(), original);
  await drag(page, 1, 5);
  assert.ok(await down.isDisabled());
  await focused(up);
  await form.locator('[type="reset"]').click();
  assert.deepEqual(await labels.allTextContents(), original);
  assert.deepEqual(await form.locator(".jsy-reorder__position").allTextContents(), [
    "1",
    "2",
    "3",
    "4",
    "5",
    "6",
  ]);
}

async function notifications(page, enhanced) {
  const region = page.locator('.jsy-toast-region[aria-label="Report notifications"]');
  const shown = region.locator(".jsy-notice:visible");
  const post = page.locator("[data-post]");
  assert.equal(await shown.count(), enhanced ? 0 : 4);
  if (!enhanced) {
    assert.equal(await region.locator("button:visible").count(), 0);
    assert.ok(await page.locator("#export-issue").isVisible());
    return;
  }
  await page.locator("[data-pause]").check();
  for (const button of await each(post)) await button.click();
  await focused(post.last());
  assert.equal(await shown.count(), 3);
  assert.match(await region.locator("[data-overflow]").innerText(), /1 waiting/);
  assert.match(await region.getByRole("alert").textContent(), /Export failed/);
  assert.match(await region.getByRole("status").textContent(), /Two readings/);
  await post.last().click();
  assert.equal(await shown.count(), 3);
  await region.locator("#reading button").press("Enter");
  await focused(region.locator("#saved button"));
  assert.equal(await shown.count(), 3);
  assert.ok(await region.locator("[data-overflow]").isHidden());
  assert.ok(await region.locator("#failed").isVisible());
  await region.getByRole("link", { name: "Review problem" }).click();
  await focused(page.locator("#export-issue"));
  await region.locator("#failed button").press("Enter");
  assert.ok(await page.locator("#export-issue").isVisible());
  await focused(region.locator("#late button"));
  await page.locator("[data-posts] [type=reset]").click();
  assert.equal(await shown.count(), 0);
  assert.ok(await page.locator("#export-issue").isVisible());
  await post.first().click();
  await region.locator("#reading button").press("Enter");
  await focused(post.first());
}

async function rounds(page, enhanced) {
  const departure = page.locator("[data-date-time]");
  const submit = departure.locator("[data-check]");
  assert.equal(await submit.isVisible(), enhanced);
  // The order can always be read. Only changing it needs scripts.
  assert.equal(await page.locator("[data-order] [data-visit]:visible").count(), 6);
  if (!enhanced) return;
  const preview = page.locator("[data-preview]");
  const message = page.locator("#ready");
  const move = page.getByRole("button", { name: "Move Harbour entrance up" });
  await move.click();
  await submit.click();
  assert.ok(await preview.isHidden());
  assert.ok(await message.isHidden());
  await departure.locator("[name=start]").fill("2028-02-29");
  await submit.click();
  await focused(submit);
  assert.match(await message.innerText(), /starting at Harbour entrance/);
  assert.equal(await preview.locator("li").first().innerText(), "Harbour entrance");
  await message.getByRole("link").press("Enter");
  await focused(preview.locator("h2"));
  await message.locator("button").press("Enter");
  await focused(submit);
  assert.ok(await preview.isVisible());
  await departure.locator("[name=time]").fill("08:45");
  assert.ok(await preview.isHidden());
  await submit.click();
  await page.locator("[data-order] [type=reset]").click();
  assert.ok(await message.isHidden());
  assert.ok(await preview.isHidden());
  await submit.click();
  await move.click();
  assert.ok(await message.isHidden());
  assert.ok(await preview.isHidden());
  await submit.click();
  await departure.locator("[type=reset]").click();
  assert.ok(await preview.isHidden());
  assert.ok(await message.isHidden());
}

// Use a separate context so the simulated clock cannot affect other examples.
async function timers(browser, origin) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 940 } });
  try {
    page.setDefaultTimeout(5000);
    await page.clock.install();
    await page.goto(`${origin}/example-notifications.html`);
    await page.bringToFront();
    const reading = page.locator("#reading");
    const post = page.locator('[data-post="reading"]');
    const pause = page.locator("[data-pause]");
    await post.click();
    // Let the intersection observer see the card before advancing the clock.
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))),
        ),
    );
    await page.clock.fastForward(2500);
    await reading.locator("button").focus();
    await page.clock.fastForward(10000);
    assert.ok(await reading.isVisible());
    await reading.hover();
    await post.focus();
    await page.clock.fastForward(10000);
    assert.ok(await reading.isVisible());
    await pause.check();
    await page.clock.fastForward(10000);
    assert.ok(await reading.isVisible());
    await pause.uncheck();
    await page.clock.fastForward(3000);
    assert.ok(await reading.isVisible());
    await page.clock.fastForward(3500);
    assert.ok(await reading.isHidden());
    await page.locator('[data-post="late"]').click();
    await page.clock.fastForward(60000);
    assert.ok(await page.locator("#late").isVisible());
  } finally {
    await page.close();
  }
}

async function touch(browser, origin) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    ...phone,
  });
  try {
    page.setDefaultTimeout(5000);
    await page.goto(`${origin}/rounds.html?density=compact`);
    await fonts(page);
    const list = page.locator("#sample .jsy-reorder");
    await list.evaluate((el) => el.scrollIntoView());
    const handles = list.locator(".jsy-reorder__handle");
    const labels = list.locator("strong");
    await page.getByRole("button", { name: "Move North basin down" }).tap();
    assert.equal(await labels.nth(1).innerText(), "North basin");
    if (!plays("rounds, a finger that drags a row")) return;
    const from = await handles.nth(1).boundingBox();
    const to = await handles.nth(3).boundingBox();
    assert.ok(from.height >= 44 && from.width >= 44);
    const session = await page.context().newCDPSession(page);
    const send = (type, box) =>
      session.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: box ? [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }] : [],
      });
    for (const end of ["touchCancel", "touchEnd"]) {
      await send("touchStart", from);
      await send("touchMove", to);
      await send(end);
      assert.equal(await labels.nth(end === "touchCancel" ? 1 : 3).innerText(), "North basin");
    }
    await page.getByRole("button", { name: "Move North basin up" }).tap();
    assert.equal(await labels.nth(2).innerText(), "North basin");
    assert.ok(await list.locator(".jsy-reorder__moving").isHidden());
  } finally {
    await page.close();
  }
}

export async function verifyRounds(page, origin, enhanced) {
  if (enhanced) {
    const browser = page.context().browser();
    await touch(browser, origin);
    await timers(browser, origin);
  }
  for (const [file, check] of [
    ["date-time", dates],
    ["reorder", reorder],
    ["notifications", notifications],
    ["rounds", rounds],
  ]) {
    await page.setViewportSize({ width: 1320, height: 1080 });
    await page.goto(`${origin}/${file}.html`);
    await fonts(page);
    await check(page, enhanced);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
}
