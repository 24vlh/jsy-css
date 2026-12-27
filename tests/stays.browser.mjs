import assert from "node:assert/strict";
import { drawn, fonts } from "./still.mjs";

/** Runs in the page. Makes the content beside or after each part long, scrolls, and looks where the part is. */
async function probe(opened) {
  const faults = [];
  let tried = 0;
  const painted = () =>
    new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  const root = opened ? document.querySelector("[data-opened]") : document.body;
  const style = (el) => getComputedStyle(el);
  const parts = [root, ...root.querySelectorAll("*")].filter(
    (el) =>
      style(el).position === "sticky" &&
      (style(el).top !== "auto" || style(el).bottom !== "auto") &&
      // The head of a table is measured with its table.
      !el.closest("table") &&
      el.checkVisibility() &&
      (opened || !el.closest("dialog, [popover]")),
  );
  for (const el of parts) {
    const { top, bottom } = style(el);
    const end = top === "auto";
    const parent = el.parentElement;
    let area = parent;
    while (area && !/auto|scroll|hidden/.test(style(area).overflowY)) area = area.parentElement;
    const page = !area || area === document.body || area === document.documentElement;
    const name = `${el.localName}.${el.className}`;
    // Nobody can scroll an area that only hides what is too long, and a part never leaves it.
    if (!page && style(area).overflowY === "hidden") {
      faults.push(`${name} is shut in ${area.localName}.${area.className}`);
      continue;
    }
    const scroller = page ? document.scrollingElement : area;
    const edge = () => {
      const from = page ? 0 : area.getBoundingClientRect().top + area.clientTop;
      return end ? from + (page ? innerHeight : area.clientHeight) : from;
    };
    const place = () => el.getBoundingClientRect()[end ? "bottom" : "top"];
    const me = el.getBoundingClientRect();
    const beside = [...parent.children].find((other) => {
      const box = other.getBoundingClientRect();
      return (
        other !== el &&
        box.height > 0 &&
        (box.right <= me.left + 1 || box.left >= me.right - 1) &&
        box.top < me.bottom &&
        box.bottom > me.top
      );
    });
    const long = document.createElement("div");
    long.style.cssText = "block-size: 2400px; flex: none";
    const before = beside?.style.minBlockSize;
    if (beside) beside.style.minBlockSize = "2400px";
    else if (end) el.before(long);
    else parent.append(long);
    // Where it would be without holding on. From there the page moves on by 300 pixels.
    el.style.position = "static";
    await painted();
    scroller.scrollTop += place() - edge() + (end ? -300 : 300);
    el.style.position = "";
    await painted();
    // A part keeps its distance from the padding of the area, not from the edge itself.
    const padding = page ? 0 : Number.parseFloat(style(area)[end ? "paddingBottom" : "paddingTop"]);
    const wanted = padding + Number.parseFloat(end ? bottom : top);
    const away = Math.round((end ? edge() - place() : place() - edge()) - wanted);
    if (Math.abs(away) > 1)
      faults.push(`${name} in ${parent.localName}.${parent.className} is ${away} pixels away`);
    tried++;
    if (beside) beside.style.minBlockSize = before;
    long.remove();
    scroller.scrollTop = 0;
    await painted();
  }
  return { faults, tried };
}

/**
 * Runs in the page. Shows every bar that waits for a change or a choice, makes the page long and looks at its
 * middle: no two parts that stay in view may lie on each other.
 */
async function crowd() {
  const bars = document.querySelectorAll(".jsy-toolbar--sticky-end, .jsy-selection__bar");
  for (const bar of bars) if (!bar.closest("dialog, [popover]")) bar.hidden = false;
  const stays = (el) => {
    const { position, top, bottom } = getComputedStyle(el);
    if (position === "fixed") return true;
    return position === "sticky" && (top !== "auto" || bottom !== "auto");
  };
  const parts = [...document.body.querySelectorAll("*")].filter(
    (el) =>
      stays(el) &&
      el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
      !el.closest("table, dialog, [popover]"),
  );
  for (const bar of [...bars, ...parts]) {
    if (getComputedStyle(bar).bottom === "auto" || !bar.checkVisibility()) continue;
    const long = document.createElement("div");
    long.style.cssText = "block-size: 1600px; flex: none";
    bar.before(long);
  }
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  const faults = [];
  const { scrollHeight, clientHeight } = document.scrollingElement;
  for (let down = 0; down <= scrollHeight - clientHeight + 400; down += 400) {
    document.scrollingElement.scrollTop = down;
    await new Promise((done) => requestAnimationFrame(done));
    const boxes = parts.map((el) => [el, el.getBoundingClientRect()]);
    for (const [i, [one, a]] of boxes.entries())
      for (const [other, b] of boxes.slice(i + 1)) {
        if (one.contains(other) || other.contains(one)) continue;
        const wide = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const high = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (wide > 1 && high > 1 && a.top < innerHeight && a.bottom > 0)
          faults.push(
            `${one.localName}.${one.className} and ${other.localName}.${other.className} lie on each other`,
          );
      }
  }
  return { faults: [...new Set(faults)] };
}

/** Every part of an example that should stay in view does, on the page and in everything that opens. */
export async function checkStays(page, origin, id) {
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
    const note = ({ faults: here }) => {
      for (const fault of here) faults.add(`${width}: ${fault}`);
    };
    note(await page.evaluate(probe, false));
    const count = await page.locator("dialog, [popover]").count();
    // Here they open without the button that they know, so the script of the page hears nothing of it.
    await page.evaluate(() => {
      for (const name of ["beforetoggle", "toggle", "cancel", "close"])
        addEventListener(name, (event) => event.stopImmediatePropagation(), true);
    });
    for (let i = 0; i < count; i++) {
      const opens = await page
        .locator("dialog, [popover]")
        .nth(i)
        .evaluate((el) => {
          if (el.checkVisibility() || el.parentElement?.closest("dialog, [popover]")) return false;
          el.dataset.opened = "";
          if (el.localName === "dialog") el.showModal();
          else el.showPopover();
          return true;
        });
      if (!opens) continue;
      await drawn(page);
      note(await page.evaluate(probe, true));
      await page.locator("[data-opened]").evaluate((el) => {
        delete el.dataset.opened;
        if (el.localName === "dialog") el.close();
        else el.hidePopover();
      });
    }
    note(await page.evaluate(crowd));
  }
  const list = [...faults];
  assert.equal(list.length, 0, `${list.length} faults\n${list.slice(0, 40).join("\n")}`);
}
