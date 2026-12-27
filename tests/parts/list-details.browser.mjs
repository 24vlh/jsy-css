import assert from "node:assert/strict";
import { drawn, focused, until } from "../still.mjs";

// A reader gives the list or the details more room, and the page keeps the choice.
export default async function (page, origin, scripts) {
  await page.setViewportSize({ width: 1280, height: 800 });
  const url = `${origin}/example-list-details.html`;
  await page.goto(url);
  const divider = page.locator("#sample .jsy-panel-layout__divider");
  const list = page.locator("#environment-list");
  const detail = page.locator("#sample .jsy-panel-layout__detail");
  const panes = page.locator("#sample .jsy-panel-layout__panes");
  const box = (part) => part.evaluate((el) => el.getBoundingClientRect().toJSON());
  const share = async () => Math.round((100 * (await box(list)).width) / (await box(panes)).width);
  if (!scripts) {
    // Nothing promises a width that cannot be changed.
    assert.equal(await divider.isVisible(), false);
    assert.ok((await box(list)).right < (await box(detail)).left);
    return;
  }
  await divider.waitFor();
  assert.equal(await share(), 36);
  const target = await box(divider);
  assert.ok(target.width >= 24, `The divider is ${target.width} wide`);
  assert.ok(target.height > 200);

  const drag = async (by) => {
    const { left, top, width } = await box(divider);
    const from = left + width / 2;
    await page.mouse.move(from, top + 60);
    await page.mouse.down();
    await page.mouse.move(from + by / 2, top + 80);
    await page.mouse.move(from + by, top + 80);
  };
  const whole = (await box(panes)).width;
  await drag(whole / 10);
  await until(share, 46, "The list follows the pointer");
  await page.mouse.up();
  assert.equal(await share(), 46);
  assert.equal(await divider.getAttribute("aria-valuenow"), "46");
  assert.equal(await page.evaluate(() => String(getSelection())), "", "A drag marks no words");
  // It never takes all the room from the details. The pointer stays inside the window: a button that a
  // test lets go outside never comes up in Firefox, and the drag would go on.
  await drag((await box(panes)).right - (await box(divider)).right);
  await page.mouse.up();
  assert.equal(await share(), 60);
  await drag(-whole / 5);
  await until(share, 40);
  await page.keyboard.press("Escape");
  await until(share, 60, "Escape ends the drag without a change");
  await page.mouse.up();
  assert.equal(await share(), 60);

  // The choice is there again after the page was closed.
  await page.goto(url);
  await divider.waitFor();
  assert.equal(await share(), 60);

  await divider.focus();
  for (const [key, width] of [
    ["ArrowLeft", 58],
    ["Home", 28],
    ["ArrowRight", 30],
    ["End", 60],
    ["Enter", 36],
  ]) {
    await page.keyboard.press(key);
    assert.equal(await share(), width, key);
  }
  // One press is enough for a reader who cannot drag.
  for (const width of [48, 60, 28, 36]) {
    await divider.click({ position: { x: 16, y: 40 } });
    assert.equal(await share(), width, `One press leads to ${width}`);
  }

  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  await drawn(page);
  assert.ok((await box(list)).left > (await box(detail)).right, "The list is on the right");
  await drag(-whole / 10);
  await until(share, 46, "From right to left the list grows to the left");
  await page.mouse.up();
  await page.evaluate(() => {
    document.documentElement.dir = "ltr";
  });

  // In a narrow space there is nothing to divide. The focus stays in the list.
  await divider.focus();
  await page.setViewportSize({ width: 500, height: 800 });
  await divider.waitFor({ state: "hidden" });
  await focused(list.locator('[aria-current="true"]'));
  assert.ok((await box(detail)).top >= (await box(list)).bottom);

  // A finger or a mouse that only moves up or down over the divider scrolls, and is no press.
  await page.setViewportSize({ width: 1280, height: 800 });
  await divider.waitFor();
  await divider.press("Enter");
  const middle = await box(divider);
  await page.mouse.move(middle.left + 8, middle.top + 40);
  await page.mouse.down();
  await page.mouse.move(middle.left + 8, middle.top + 90);
  await page.mouse.up();
  assert.equal(await share(), 36, "A way up or down chooses no width");
  assert.match(await divider.evaluate((el) => getComputedStyle(el).touchAction), /pan-y/);
  // Escape takes back a drag. A dialog around the list hears nothing of it.
  await page.evaluate(() => {
    addEventListener("keydown", (event) => {
      window.used = event.defaultPrevented;
    });
  });
  await drag(whole / 10);
  await page.keyboard.press("Escape");
  await page.mouse.up();
  assert.equal(await page.evaluate(() => window.used), true, "This Escape is used up");

  // Beside a longer list the details stay in view. Another record begins at its top and moves neither the page
  // nor the focus.
  await page.setViewportSize({ width: 1280, height: 600 });
  for (const [id, records] of [
    ["list-details", "#environment-list .jsy-collection__item"],
    ["record-inspector", "#records .jsy-collection__item"],
    ["inspection", "#rows .jsy-collection__item"],
  ]) {
    await page.goto(`${origin}/example-${id}.html`);
    if (id === "inspection") await page.locator("#run").click();
    await divider.waitFor();
    await page.addStyleTag({
      content:
        ".jsy-panel-layout__list { padding-block-start: 1500px } .jsy-panel-layout__detail::after { content: ''; display: block; block-size: 1500px }",
    });
    const record = page.locator(records).nth(1);
    await record.scrollIntoViewIfNeeded();
    await detail.evaluate((el) => {
      el.scrollTop = 300;
    });
    assert.equal(await detail.evaluate((el) => el.scrollTop), 300, `${id}: long details scroll`);
    const place = await page.evaluate(() => scrollY);
    assert.ok(place > 500, `${id}: the page is scrolled`);
    await record.click();
    assert.equal(await record.getAttribute("aria-current"), "true");
    assert.equal(await detail.evaluate((el) => el.scrollTop), 0, `${id}: it begins at its top`);
    assert.equal(await page.evaluate(() => scrollY), place, `${id}: the page stays`);
    assert.equal(
      await detail.evaluate((el) => el.contains(document.activeElement)),
      false,
      `${id}: the focus stays with the list`,
    );
  }

  // Every page with a list and its details gives the same choice.
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const [id, most] of [
    ["inspection", 54],
    ["record-inspector", 54],
    ["desktop", 60],
  ]) {
    // The desktop opens with its overview.
    await page.goto(`${origin}/example-${id}.html${id === "desktop" ? "#environments" : ""}`);
    if (id === "inspection") await page.locator("#run").click();
    await divider.waitFor();
    const other = page.locator("#sample .jsy-panel-layout__list").filter({ visible: true }).first();
    const part = async () =>
      Math.round((100 * (await box(other)).width) / (await box(divider.locator(".."))).width);
    for (const [key, width] of [
      ["End", most],
      ["Home", 28],
    ]) {
      await divider.press(key);
      assert.equal(await part(), width, `${id}: ${key}`);
    }
    // Where nothing is left to divide, the focus goes to the open record. A mark on the row can't take it.
    await page.setViewportSize({ width: 500, height: 800 });
    await divider.waitFor({ state: "hidden" });
    await focused(other.locator(':is(a, button)[aria-current="true"]'));
    await page.setViewportSize({ width: 1280, height: 800 });
  }
}
