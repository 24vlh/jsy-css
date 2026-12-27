import assert from "node:assert/strict";
import { fits, focused, later, still, watch } from "../still.mjs";

// The name of the entry that Enter would open.
const active = (input) =>
  input.evaluate((field) => {
    const id = field.getAttribute("aria-activedescendant");
    return id ? document.getElementById(id).querySelector(".jsy-search__title").textContent : null;
  });

async function suggestions(page) {
  const input = page.locator("#sample #find");
  const panel = page.locator("#sample #find-panel");
  const area = panel.locator(".jsy-state");
  const options = panel.locator('[role="option"]:visible');
  const answer = page.locator('#sample [name="answer"]');
  const state = (name) => panel.locator(`.jsy-state[data-jsy-state="${name}"]`).waitFor();
  const type = async (words) => {
    await input.fill(words);
    await state("ready");
  };
  // Passing by with Tab opens nothing.
  await input.focus();
  await panel.waitFor({ state: "hidden" });
  await input.press("ArrowDown");
  assert.ok(await panel.isVisible());
  assert.equal(await input.getAttribute("aria-expanded"), "true");
  assert.equal(await active(input), "tide chart");
  await type("SOUTH q");
  assert.equal(await active(input), null, "Typing chooses nothing");
  assert.equal(await options.locator(".jsy-search__title").first().textContent(), "South quay");
  assert.deepEqual(await options.first().locator("mark").allTextContents(), ["South", "q"]);
  assert.match(await panel.locator("xpath=..").locator("output").textContent(), /^\d entries$/);
  await input.press("ArrowDown");
  assert.equal(await active(input), "South quay");
  await input.press("ArrowUp");
  assert.equal(await active(input), null, "The typed words are a stop too");
  await focused(input);
  // Typed code is only text.
  await input.fill("<img src=x>");
  await state("no-match");
  assert.match(await area.locator(":visible").first().textContent(), /<img src=x>/);
  assert.ok(await area.getByRole("link", { name: "Show all six stations" }).isVisible());

  // An unfinished letter of a composed word starts no search.
  await type("pier");
  // The quotation marks close around the words.
  assert.equal(await panel.locator("[data-all]").innerText(), "All results for “pier”");
  assert.equal(await panel.locator("[data-all] > *").count(), 1);
  const before = await options.count();
  await watch(page);
  await input.evaluate((field) => {
    field.value = "pierか";
    field.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
  });
  await later(page, 5000);
  assert.equal(await options.count(), before);
  // A late answer to older words is ignored.
  await answer.selectOption("slow");
  await input.fill("north");
  await answer.selectOption("quick");
  await type("nadia");
  await later(page, 5000);
  assert.equal(await options.count(), 1);
  assert.match(await options.textContent(), /Nadia Berg/);
  await answer.selectOption("fail");
  await input.fill("quay");
  await state("failed");
  await panel.getByRole("button", { name: "Try again" }).click();
  await state("ready");
  await focused(input);
  assert.equal(await input.inputValue(), "quay");

  await input.press("Escape");
  await panel.waitFor({ state: "hidden" });
  assert.equal(await input.inputValue(), "quay");
  await input.press("Escape");
  assert.equal(await input.inputValue(), "");
  await input.click();
  await panel.getByText("south quay", { exact: true }).click();
  assert.equal(await input.inputValue(), "south quay");
  await page.locator("#sample #find ~ [data-clear]").click();
  await panel.getByRole("button", { name: "Clear recent searches" }).click();
  assert.equal(await panel.getByText("Recent searches", { exact: true }).count(), 0);
  await focused(input);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  // The panel closes when the focus leaves.
  await panel.waitFor({ state: "hidden" });
}

async function commands(page) {
  const sample = page.locator("#sample");
  const dialog = sample.locator("#go");
  const input = dialog.locator("input");
  const opener = sample.locator('[data-open="go"]');
  await opener.focus();
  await page.keyboard.press("Control+k");
  await sample.locator("#go:modal").waitFor();
  await focused(input);
  assert.equal(await active(input), "Control panel", "Enter opens the first entry");
  await input.press("ArrowUp");
  assert.equal(await active(input), "Pause alerts for one hour");
  await input.fill("night");
  assert.equal(await active(input), "Switch between light and dark");
  await input.press("Enter");
  await dialog.waitFor({ state: "hidden" });
  await focused(opener);
  assert.equal(await sample.getAttribute("data-jsy-appearance"), "dark");
  await page.keyboard.press("Alt+l");
  assert.equal(await sample.getAttribute("data-jsy-appearance"), "light");
  await page.keyboard.press("Control+k");
  assert.equal(await input.inputValue(), "", "The dialog starts empty");
  const height = (await dialog.boundingBox()).height;
  await input.fill("zzz");
  assert.equal((await dialog.boundingBox()).height, height, "The dialog keeps its height");
  assert.match(await dialog.locator("output").textContent(), /Nothing found/);
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
}

// Several groups are one list for the keyboard, and each says how much it holds.
async function groups(page, origin) {
  await page.goto(`${origin}/search.html`);
  const form = page.locator("form.jsy-search--inline");
  const input = form.locator("input");
  const options = form.locator('[role="option"]:visible');
  const titles = () => options.locator(".jsy-search__title").allTextContents();
  const numbers = () => form.locator(".jsy-search__heading:visible .jsy-count").allTextContents();
  assert.deepEqual(await numbers(), ["3", "6", "5"]);
  assert.equal(await options.count(), 11);
  await input.focus();
  const passed = [];
  for (let i = 0; i < 11; i++) {
    await input.press("ArrowDown");
    passed.push(await active(input));
  }
  assert.deepEqual(passed, await titles());
  await input.press("ArrowDown");
  assert.equal(await active(input), null);
  // Show all goes on at the first entry that was not there before.
  for (let i = 0; i < 7; i++) await input.press("ArrowDown");
  assert.equal(await active(input), "Show all 6");
  await input.press("Enter");
  assert.equal(await active(input), "Report sent");
  assert.equal(await options.count(), 13);
  await focused(input);
  await input.fill("station");
  assert.deepEqual(await numbers(), ["1", "3", "3"]);
  assert.equal(await form.locator(".jsy-search__all:visible").count(), 0);
  await input.press("Escape");
  assert.equal(await options.count(), 11);
  // The frame of a picture keeps its size, also without the picture.
  const frame = form.locator(".jsy-search__picture").first();
  const size = () => frame.evaluate((element) => [element.offsetWidth, element.offsetHeight]);
  assert.deepEqual(await size(), [64, 48]);
  await frame.locator("img").evaluate((image) => {
    image.src = "data:image/png,none";
    return new Promise((resolve) => image.addEventListener("error", resolve));
  });
  assert.deepEqual(await size(), [64, 48]);
}

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/example-search.html`);
  const input = page.locator("#sample #find");
  if (scripts) {
    await suggestions(page);
    await commands(page);
    await groups(page, origin);
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(`${origin}/example-search.html?scale=200`);
    await input.click();
    await input.fill("harbour");
    const panel = page.locator("#sample #find-panel .jsy-state");
    await panel.waitFor();
    await still(panel);
    assert.ok(await panel.evaluate((element) => element.scrollWidth <= element.clientWidth));
    await fits(page);
    await input.press("Escape");
    await page.keyboard.press("Control+k");
    const dialog = page.locator("#sample #go");
    assert.ok(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth));
    assert.equal((await dialog.boundingBox()).width, 360);
    await page.keyboard.press("Escape");
    await page.goto(`${origin}/example-search.html`);
  } else {
    await page.locator("#sample #find-panel").waitFor({ state: "hidden" });
    await page.locator("#sample [data-open]").waitFor({ state: "hidden" });
    assert.ok(await page.locator("#sample [data-submit]").isVisible());
  }
  // With and without a script Enter leads to the results.
  await input.fill("pier");
  await input.press("Enter");
  await page.waitForURL(/search-results\.html\?q=pier$/);
}
