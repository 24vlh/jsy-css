import assert from "node:assert/strict";
import { each, focused, fonts } from "./still.mjs";

const example = (page, heading) =>
  page.locator(".guide-demo", { has: page.getByRole("heading", { name: heading, exact: true }) });

// The guide shows each part in a stage. Its width stands for the window of an application.
async function stage(page, heading, width = "") {
  const root = example(page, heading).locator(".jsy-manual__stage > .jsy");
  await root.evaluate((el, size) => {
    el.style.inlineSize = size;
  }, width);
  return root;
}
const box = (locator) => locator.boundingBox();
const fits = (root) => root.evaluate((el) => el.scrollWidth <= el.clientWidth);

async function shells(page) {
  const name = "Pages in one row";
  for (const [width, words] of [
    ["50rem", true],
    ["20rem", false],
  ]) {
    const root = await stage(page, name, width);
    const activity = root.getByRole("link", { name: "Activity" });
    // The words leave the screen in a narrow shell. The name for screen readers stays.
    assert.equal((await box(activity.locator(".jsy-shell__label"))).width > 1, words);
    assert.ok((await box(activity)).height >= 44);
    assert.ok(await fits(root));
    const pages = root.getByRole("navigation", { name: "Pages" });
    const tops = await pages
      .getByRole("link")
      .evaluateAll((links) => links.map((link) => link.offsetTop));
    assert.equal(new Set(tops).size, 1, "The pages stay in one row");
    const line = (link) =>
      pages
        .getByRole("link", { name: link })
        .evaluate((el) => getComputedStyle(el, "::before").content !== "none");
    assert.ok(await line("Home"));
    assert.ok(!(await line("Schedule")));
  }
  const banner = await stage(page, "Wait for a lost connection", "50rem");
  const position = await banner
    .locator(".jsy-shell__banner")
    .evaluate((el) => getComputedStyle(el).position);
  assert.equal(position, "sticky");
  const task = await stage(page, "One task on the page", "50rem");
  const form = await box(task.locator("form"));
  const shell = await box(task.locator(".jsy-shell"));
  assert.ok(form.width <= 440.5);
  const middle = (part) => part.x + part.width / 2;
  assert.ok(Math.abs(middle(form) - middle(shell)) < 1);
}

async function status(page) {
  const name = "How everything is doing";
  for (const [width, beside] of [
    ["50rem", true],
    ["20rem", false],
  ]) {
    const root = await stage(page, name, width);
    const text = await box(root.locator(".jsy-health__text"));
    const action = await box(root.getByRole("link"));
    assert.equal(action.x >= text.x + text.width, beside);
    assert.equal(action.y >= text.y + text.height, !beside);
    assert.equal((await box(root.locator(".jsy-health__sign"))).width, 44);
    assert.ok(await fits(root));
  }
}

async function progress(page) {
  const root = await stage(page, "Steps of one task", "30rem");
  const steps = root.getByRole("listitem");
  assert.equal(await steps.count(), 4);
  const boxes = [];
  for (const step of await each(steps)) boxes.push(await box(step));
  for (let i = 1; i < boxes.length; i++)
    assert.ok(boxes[i].y >= boxes[i - 1].y + boxes[i - 1].height);
  // The words of all steps start at the same place and the signs stay in their own column.
  const words = await steps.evaluateAll((items) =>
    items.map((item) => item.querySelector("span").getBoundingClientRect().x),
  );
  assert.equal(new Set(words.map(Math.round)).size, 1);
  assert.ok(words[0] >= boxes[0].x + 28);
  const running = steps.nth(1);
  assert.equal(await running.getAttribute("aria-current"), "step");
  assert.ok(await running.getByRole("progressbar", { name: "Copy the readings" }).isVisible());
  const weight = (step) => step.evaluate((el) => getComputedStyle(el).fontWeight);
  assert.equal(await weight(running), "600");
  assert.equal(await weight(steps.first()), "400");
}

async function notices(page) {
  const name = "Words and button in one row";
  for (const [width, beside] of [
    ["50rem", true],
    ["20rem", false],
  ]) {
    const root = await stage(page, name, width);
    const title = await box(root.locator(".jsy-notice__title"));
    const action = await box(root.getByRole("link", { name: "Install" }));
    assert.equal(action.x >= title.x + title.width, beside);
    assert.ok(await fits(root));
  }
}

async function fields(page, enhanced) {
  const root = await stage(page, "Password", "20rem");
  const input = root.locator("input");
  const button = root.locator("[data-show-password]");
  await input.fill("salt marsh");
  assert.equal(await input.getAttribute("type"), "password");
  assert.equal(await button.isVisible(), enhanced);
  if (enhanced) {
    const inside = await box(button);
    const field = await box(root.locator(".jsy-field__group"));
    assert.ok(inside.x > field.x && inside.x + inside.width <= field.x + field.width);
    assert.ok(inside.y >= field.y && inside.y + inside.height <= field.y + field.height);
    await button.press("Enter");
    assert.equal(await input.getAttribute("type"), "text");
    assert.equal(await button.getAttribute("aria-pressed"), "true");
    await button.click();
    assert.equal(await input.getAttribute("type"), "password");
    assert.equal(await input.inputValue(), "salt marsh");
  }
  const code = (await stage(page, "Code with six digits")).locator("input");
  await code.fill("012345");
  assert.ok(await code.evaluate((el) => el.checkValidity() && el.scrollWidth <= el.clientWidth));
  // 22.5rem is the space inside a side panel. Larger text needs the whole width for each field.
  for (const [scale, beside] of [
    ["100", true],
    ["150", false],
  ]) {
    const row = await stage(page, "Two short fields in one row", "22.5rem");
    await row.evaluate((el, value) => el.setAttribute("data-jsy-scale", value), scale);
    const password = await box(row.getByLabel("Password"));
    const digits = row.getByLabel("Code from your app");
    const next = await box(digits);
    assert.equal(next.x >= password.x + password.width, beside);
    assert.equal(next.y >= password.y + password.height, !beside);
    await digits.fill("012345");
    assert.ok(await digits.evaluate((el) => el.scrollWidth <= el.clientWidth));
    assert.ok(await fits(row));
  }
}

async function code(page, enhanced) {
  const root = await stage(page, "A value to copy", "20rem");
  const button = root.locator("[data-copy-value]");
  assert.equal(await button.isVisible(), enhanced);
  if (!enhanced) return;
  const value = await root.locator("code").textContent();
  await page.evaluate(() => {
    window.copied = [];
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async (text) => window.copied.push(text) },
    });
  });
  await button.press("Enter");
  await button.getByText("Copied", { exact: true }).waitFor();
  assert.deepEqual(await page.evaluate(() => window.copied), [value]);
  await focused(button);
  assert.ok(await fits(root));
  // Without permission the value is selected, so it can be copied by hand.
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
  });
  await button.click();
  await button.getByText("Press Ctrl+C").waitFor();
  assert.equal(await page.evaluate(() => getSelection().toString().trim()), value);
}

// The second line of a state is quiet and starts below the words, with a marker or a drawn sign.
async function secondLines(page) {
  const root = await stage(page, "One row for each thing", "60rem");
  const measure = (state) =>
    state.evaluate((el) => {
      const words = document.createRange();
      words.selectNodeContents(el.querySelector(".jsy-status").lastChild);
      const line = el.querySelector("small");
      const muted = document.createElement("span");
      muted.style.color = "var(--jsy-color-text-muted)";
      el.append(muted);
      const color = getComputedStyle(muted).color;
      muted.remove();
      return {
        apart: Math.abs(words.getBoundingClientRect().x - line.getBoundingClientRect().x),
        quiet: getComputedStyle(line).color === color,
      };
    });
  const state = root.locator(".jsy-record__state").first();
  const marker = await measure(state);
  await state.evaluate((el) => {
    const sign = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    sign.setAttribute("class", "jsy-icon");
    el.querySelector(".jsy-status").prepend(sign);
  });
  for (const found of [marker, await measure(state)]) {
    assert.ok(found.apart < 1, `The second line starts ${found.apart}px beside the words`);
    assert.ok(found.quiet);
  }
}

async function lists(page) {
  await secondLines(page);
  const root = await stage(page, "Several lists with the same columns", "50rem");
  const states = await root
    .locator(".jsy-record__state")
    .evaluateAll((parts) => parts.map((part) => Math.round(part.getBoundingClientRect().x)));
  assert.equal(states.length, 2);
  assert.equal(new Set(states).size, 1, "Both lists share the state column");
  assert.equal(await root.getByRole("list", { name: "Air" }).count(), 1);
  assert.ok(await fits(await stage(page, "Several lists with the same columns", "20rem")));
  await openPanel(page);
}

// On a phone an open panel is the whole page. On a tablet that lies on its side, 64rem, the panel
// stands beside the list and the page keeps its header.
async function openPanel(page) {
  for (const [width, whole] of [
    ["64rem", false],
    ["20rem", true],
  ]) {
    const root = await stage(page, "An open panel in an application", width);
    const shown = (name) => root.locator(name).isVisible();
    assert.equal(await shown(".jsy-shell__header"), !whole);
    assert.equal(await shown(".jsy-navigation--top"), !whole);
    assert.equal(await shown(".jsy-panel-layout__list"), !whole);
    assert.equal(await shown(".jsy-side-panel__close"), !whole);
    assert.equal(await shown(".jsy-side-panel__back"), whole);
    assert.ok(await fits(root));
    if (!whole) continue;
    const panel = await box(root.locator(".jsy-side-panel"));
    const shell = await box(root.locator(".jsy-shell"));
    assert.ok(panel.y - shell.y <= 1 && shell.width - panel.width <= 2);
  }
}

export async function verifyPanelParts(page, origin, enhanced) {
  for (const [id, test] of [
    ["shells", shells],
    ["status", status],
    ["progress", progress],
    ["notices", notices],
    ["fields", fields],
    ["code", code],
    ["panel-layout", lists],
  ]) {
    await page.setViewportSize({ width: 1360, height: 940 });
    await page.goto(`${origin}/${id}.html`);
    await fonts(page);
    await test(page, enhanced);
  }
}
