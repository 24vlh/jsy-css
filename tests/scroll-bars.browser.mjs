import assert from "node:assert/strict";
import { isWebKit } from "./browser.mjs";
import { fonts } from "./still.mjs";

// Runs in the page. `opens` also opens everything that stands above the page.
function inspect(opens) {
  const html = document.documentElement;
  const faults = [];
  const room = html.clientWidth;
  const bar = innerWidth - room;
  if (html.scrollHeight > html.clientHeight && !bar)
    faults.push("This browser hides its scroll bar, so the check proves nothing");
  if (html.scrollWidth > room) faults.push(`The page is ${html.scrollWidth} wide in ${room}`);

  // A bar takes some room. Names what then scrolls in the other direction as well.
  const name = (el) => `${el.localName}${[...el.classList].map((part) => `.${part}`).join("")}`;
  const widest = bar || 17;
  const scrolls = (value) => value === "auto" || value === "scroll";
  const crossed = (root) =>
    [root, ...root.querySelectorAll("*")].flatMap((el) => {
      if (!el.checkVisibility()) return [];
      const { overflowX, overflowY } = getComputedStyle(el);
      const sideways = scrolls(overflowX) ? el.scrollWidth - el.clientWidth : 0;
      const down = scrolls(overflowY) ? el.scrollHeight - el.clientHeight : 0;
      if (sideways <= 0 || down <= 0) return [];
      if (sideways <= widest) return [`${name(el)} scrolls ${sideways} sideways beside its bar`];
      return down <= widest ? [`${name(el)} scrolls ${down} down above its bar`] : [];
    });
  faults.push(...crossed(document.body));

  // Whatever opens above the page leaves the page where it is. A menu opens from its button, and one
  // whose button is not there in this window cannot open.
  function above(el, open, close) {
    const height = html.scrollHeight;
    open();
    const what = el.id ? `#${el.id}` : name(el);
    if (html.clientWidth !== room)
      faults.push(
        `${what} moves the page by ${html.clientWidth - room}, ${height} to ${html.scrollHeight} high`,
      );
    faults.push(...crossed(el).map((fault) => `${what}: ${fault}`));
    close();
  }
  if (opens) {
    for (const el of document.querySelectorAll("dialog:not([open], [popover])"))
      above(
        el,
        () => el.showModal(),
        () => el.close(),
      );
    for (const el of document.querySelectorAll("[popover][id]:not(:popover-open)")) {
      const source = [...document.querySelectorAll(`[popovertarget="${el.id}"]`)].find((button) =>
        button.checkVisibility(),
      );
      if (source)
        above(
          el,
          () => el.showPopover({ source }),
          () => el.hidePopover(),
        );
    }
  }

  // When a list in an app window gets short, nothing beside it moves.
  for (const work of document.querySelectorAll(".jsy-shell--window .jsy-shell__content")) {
    if (!scrolls(getComputedStyle(work).overflowY)) continue;
    const wide = work.clientWidth;
    const parts = [...work.children];
    for (const part of parts) part.style.display = "none";
    if (work.clientWidth !== wide)
      faults.push(`The work area grows by ${work.clientWidth - wide} when its list gets short`);
    for (const part of parts) part.style.removeProperty("display");
  }
  return faults;
}

/**
 * With the scroll bars of a PC nothing scrolls sideways and nothing jumps. The script of an example expects
 * that its own buttons open a dialog, so dialogs and menus are opened without scripts.
 */
export async function checkScrollBars(page, origin, id, scripts) {
  const faults = [];
  for (const [width, height] of [
    [1366, 768],
    [1024, 700],
    [760, 600],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto(`${origin}/example-${id}.html`);
    await fonts(page);
    for (const fault of await page.evaluate(inspect, !scripts)) {
      if (isWebKit && /^This browser hides/.test(fault))
        console.log(`left out: what a scroll bar moves at ${width}, because it takes no room here`);
      else faults.push(`${width}: ${fault}`);
    }
  }
  assert.equal(faults.length, 0, `${faults.length} faults\n${faults.slice(0, 12).join("\n")}`);
}
