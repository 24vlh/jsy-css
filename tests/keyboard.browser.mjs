import assert from "node:assert/strict";
import { isWebKit } from "./browser.mjs";
import { drawn, fonts } from "./still.mjs";

// What a person can operate without a pointer. A group of round buttons is one stop for all of them.
function stops() {
  const seen = new Set();
  return [
    ...document.querySelectorAll(
      "a[href], button, input, select, textarea, summary, iframe, audio[controls], video[controls], [tabindex]",
    ),
  ].filter((el) => {
    if (el.tabIndex < 0 || el.matches(":disabled") || el.closest("[inert]")) return false;
    if (!el.checkVisibility({ visibilityProperty: true })) return false;
    if (el.type !== "radio" || !el.name) return true;
    const group = `${el.name} ${[...document.forms].indexOf(el.form)}`;
    return !seen.has(group) && seen.add(group);
  });
}

/** Runs in the page. Keeps the stops, and gives back how many there are and what moves by itself. */
function begin(find) {
  const list = new Function(`return (${find})()`)();
  window.waiting = new Set(list);
  window.lines = (part) =>
    [null, "::before", "::after"].filter((pseudo) => {
      const { outlineStyle, outlineWidth, outlineColor } = getComputedStyle(part, pseudo);
      return (
        outlineStyle !== "none" &&
        Number.parseFloat(outlineWidth) >= 1 &&
        !/rgba\(.*, 0\)|transparent/.test(outlineColor)
      );
    }).length;
  // A line that is there without the focus is no sign of it.
  window.resting = new Map(
    [...document.querySelectorAll("*")].map((el) => [el, window.lines(el)]).filter(([, n]) => n),
  );
  const moving = document
    .getAnimations()
    .filter(
      ({ playState, timeline, effect }) =>
        playState === "running" &&
        timeline === document.timeline &&
        effect.getComputedTiming().endTime > 100,
    )
    .map(({ effect }) => `moves by itself: ${effect.target.localName}.${effect.target.className}`);
  return { count: list.length, moving: [...new Set(moving)] };
}

/**
 * Runs in the page after each press of Tab. Says what is wrong with the place that has the focus now. WebKit
 * scrolls to it in a task of its own after the press, so the look comes once the browser has drawn.
 */
async function arrive() {
  await new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
  const el = document.activeElement;
  // A film and a field for a date have several places inside. The browser marks those by itself.
  const again = el === window.last;
  window.last = el;
  if (again || !el || el === document.body) return [];
  const faults = [];
  const name = `${el.localName}.${el.className} "${(el.textContent || el.value || "").trim().replace(/\s+/g, " ").slice(0, 40)}"`;
  for (const other of window.waiting)
    if (other === el || (el.type === "radio" && other.name === el.name && other.form === el.form))
      window.waiting.delete(other);
  const near = [el, ...(el.labels ?? []), ...el.parentElement.children];
  for (let up = el.parentElement, i = 0; up && i < 5; up = up.parentElement, i++) near.push(up);
  const drawn = near.some((part) => window.lines(part) > (window.resting.get(part) ?? 0));
  // A frame shows the focus inside itself.
  if (!drawn && el.localName !== "iframe") faults.push(`no sign of the focus: ${name}`);
  const box = el.getBoundingClientRect();
  const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
  for (let over = hit; over && !over.contains(el); over = over.parentElement)
    if (/fixed|sticky/.test(getComputedStyle(over).position) && !el.contains(over)) {
      const [top, edge] = [box, over.getBoundingClientRect()].map(({ y }) => Math.round(y));
      faults.push(
        `below ${over.localName}.${over.className}: ${name}, at ${top} with the bar at ${edge}, scrolled by ${Math.round(scrollY)}`,
      );
      break;
    }
  return faults;
}

const nameless =
  /^\s*- '?(button|link|checkbox|radio|switch|combobox|textbox|searchbox|spinbutton|slider|tab|menuitem\w*|iframe)\b(?! ["/])/;

/** One example with the keyboard alone, in a wide window and in a narrow one. */
export async function checkKeyboard(page, origin, id) {
  const faults = new Set();
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [width, height] of [
    [1366, 800],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto(`${origin}/example-${id}.html`);
    await fonts(page);
    await drawn(page);
    const { count, moving } = await page.evaluate(begin, String(stops));
    for (const fault of moving) faults.add(`${width}: ${fault}`);
    const lines = (await page.locator("body").ariaSnapshot()).split("\n");
    for (const line of lines)
      if (nameless.test(line)) faults.add(`${width}: no name: ${line.trim()}`);
    // A date or a film has several places inside, so there are more presses than stops.
    for (let press = 0; press < count * 3 + 20; press++) {
      await page.keyboard.press("Tab");
      for (const fault of await page.evaluate(arrive)) faults.add(`${width}: ${fault}`);
      if (!(await page.evaluate(() => window.waiting.size))) break;
    }
    // Tab passes the native choice of a colour in WebKit on Linux, on a bare page too.
    const passed = isWebKit ? 'input[type="color"]' : ":not(*)";
    const missed = await page.evaluate(
      (passed) =>
        [...window.waiting]
          .filter((el) => !el.matches(passed))
          .map((el) => `${el.localName}.${el.className} "${el.textContent.trim().slice(0, 40)}"`),
      passed,
    );
    for (const name of missed) faults.add(`${width}: Tab never comes to ${name}`);
  }
  const list = [...faults];
  assert.equal(list.length, 0, `${list.length} faults\n${list.slice(0, 40).join("\n")}`);
}
