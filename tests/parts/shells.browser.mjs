import assert from "node:assert/strict";
import { drawn, fits, focused, scroll, still, until } from "../still.mjs";

// The sign opens the search over the line. Its last sign empties it, closes it and leads back.
async function checkSearch(page, place) {
  const [sign, field, cross] = [".jsy-shell__find", "#find", ".jsy-search__clear"].map((one) =>
    page.locator(one),
  );
  const closed = async (how) => {
    assert.ok(await field.isHidden(), `${how} closes the search`);
    assert.equal(await field.inputValue(), "", `${how} empties it`);
    await focused(sign);
  };
  await page.addScriptTag({ url: new URL("example-header-search.js", page.url()).href });
  const line = await place(".jsy-shell__header");
  await sign.click();
  await focused(field);
  const [box, end] = [await place(".jsy-shell__search"), await place(".jsy-search__clear")];
  assert.ok(
    Math.abs(box.left - line.left) < 1 && Math.abs(box.right - line.right) < 1,
    `The search gets the line: ${box.right - box.left}`,
  );
  assert.ok(Math.abs(box.top - line.top) < 1 && Math.abs(box.bottom - line.bottom) < 1);
  assert.ok(end.right - end.left >= 44 && end.bottom - end.top >= 44, "Large enough for a finger");
  assert.ok(end.right <= end.width, "In the window");
  await cross.click();
  await closed("The cross of an empty field");
  await sign.press("Enter");
  await page.keyboard.type("Letters");
  await cross.click();
  await closed("The cross");
  await sign.click();
  await page.keyboard.type("Letters");
  await page.keyboard.press("Escape");
  await closed("Escape");
  // A press on the page leaves the search. What somebody typed stays in view.
  await sign.click();
  await page.keyboard.type("Letters");
  await page.locator("h1").click();
  const kept = await place("#find");
  assert.ok(kept.right - kept.left > 40, "What somebody typed stays in view");
  assert.ok(await sign.isHidden(), "The field takes the place of its sign");
  assert.ok((await place("h1")).top < 110, "Still one line");
  await cross.click();
  await closed("The cross in the line");
  // With room the field stands in the line and keeps the focus.
  await page.setViewportSize({ width: 1100, height: 800 });
  assert.ok(await sign.isHidden(), "With room the search needs no sign");
  await field.fill("Letters");
  await cross.click();
  assert.equal(await field.inputValue(), "");
  await focused(field);
  assert.ok(await cross.isHidden(), "An empty field has nothing to clear");
  // The focus stays with the search while the window changes.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".jsy-shell__find:focus").waitFor();
  await page.setViewportSize({ width: 1100, height: 800 });
  await page.locator("#find:focus").waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
}

// The window changes its width while the keyboard is in the menu, at its button or in the work.
async function checkFocus(page, address, chosen) {
  const wide = () => page.setViewportSize({ width: 1280, height: 900 });
  const narrow = () => page.setViewportSize({ width: 390, height: 844 });
  await wide();
  await page.goto(address);
  const menu = page.locator(".jsy-shell__sidebar");
  const link = menu.locator(`a[href="${chosen}"]`);
  const button = page.locator(".jsy-shell__menu");
  await link.focus();
  await narrow();
  await page.locator(".jsy-shell__menu:focus").waitFor();
  await drawn(page);
  assert.equal(await page.evaluate(() => scrollY), 0, "The page stays where it is");
  await wide();
  await menu.locator("a:focus").waitFor();
  // An open menu goes back to its place beside the work.
  await narrow();
  await button.click();
  await link.focus();
  await wide();
  await button.waitFor({ state: "hidden" });
  await until(() =>
    page.evaluate(() => !document.querySelector(".jsy-shell__sidebar:popover-open")),
  );
  await focused(link);
  const [side, work] = [await menu.boundingBox(), await page.locator("main").boundingBox()];
  assert.ok(side.x + side.width <= work.x + 1, "The menu stands beside the work");
  // Somebody who is elsewhere stays there.
  const other = page.locator("main .jsy-button:visible").first();
  await other.focus();
  const place = await other.elementHandle();
  await narrow();
  await button.waitFor();
  await wide();
  await button.waitFor({ state: "hidden" });
  await focused(place);
}

// A narrow window begins with the work: one line above it and the menu at the lower edge or folded.
async function checkNarrow(page) {
  const shell = (count, popover) => `<div class="jsy-shell jsy-shell--window">
    <header class="jsy-shell__header">
      <strong class="jsy-shell__title jsy-cluster"><svg class="jsy-icon" width="28" height="28"></svg> Folder Keeper</strong>
      <search class="jsy-shell__search" id="search" popover><form class="jsy-search"><div class="jsy-search__field"><svg class="jsy-icon" width="18" height="18"></svg><input class="jsy-search__input" id="find" placeholder="Find a folder or a disk" aria-label="Find"><button class="jsy-button jsy-button--quiet jsy-button--icon jsy-search__clear" type="reset" aria-label="Clear and close">x</button></div></form></search>
      <span class="jsy-cluster"><button class="jsy-button jsy-button--quiet jsy-button--icon jsy-shell__find" type="button" popovertarget="search" aria-label="Search">o</button><button class="jsy-button jsy-button--quiet jsy-button--icon" type="button" aria-label="Help">?</button>
      ${popover ? '<button class="jsy-button jsy-button--quiet jsy-button--icon jsy-shell__menu" type="button" popovertarget="places" aria-label="Menu">=</button>' : ""}</span>
    </header>
    <div class="jsy-shell__body">
      <div class="jsy-shell__sidebar" id="places" ${popover ? "popover" : ""}><nav class="jsy-navigation" aria-label="Places">${Array.from(
        { length: count },
        (_, i) => `<a class="jsy-navigation__item" href="#p${i}">Page ${i}</a>`,
      ).join("")}</nav></div>
      <main class="jsy-shell__content jsy-stack"><h1>Two folders need you</h1>
        ${Array.from({ length: 6 }, (_, i) => `<section><h2>Part ${i}</h2><p style="height:12rem"><a href="#x">Open</a></p></section>`).join("")}<p id="end">End</p></main>
    </div></div>`;
  const place = (selector) =>
    page.locator(selector).evaluate((el) => {
      const { top, bottom, left, right } = el.getBoundingClientRect();
      return { top, bottom, left, right, height: innerHeight, width: innerWidth };
    });
  const show = (html) =>
    page.evaluate((text) => {
      document.documentElement.style.scrollPaddingTop = "0";
      document.body.className = "jsy";
      document.body.innerHTML = text;
      scrollTo(0, 0);
    }, html);
  await page.setViewportSize({ width: 390, height: 844 });
  await show(shell(5, false));
  let [work, bar] = [await place("h1"), await place("#places")];
  assert.ok(work.top < 110, `The work begins at ${work.top}`);
  assert.ok(Math.abs(bar.bottom - bar.height) < 1, "Five pages stand at the lower edge");
  assert.ok(bar.bottom - bar.top < 80, "In one row");
  const [name, sign, help] = [
    await place(".jsy-shell__title"),
    await place(".jsy-shell__find"),
    await place("[aria-label=Help]"),
  ];
  assert.ok(sign.right - sign.left < 50, "Only the sign of the search");
  assert.ok(sign.left >= name.right && sign.right <= help.left, "In one line with the others");
  assert.ok(sign.bottom - sign.top < 50, "The sign has one line");
  await checkSearch(page, place);
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  assert.ok((await place("#end")).bottom <= (await place("#places")).top, "The end stays free");

  await show(shell(9, true));
  const menu = page.locator("#places");
  const button = page.getByRole("button", { name: "Menu" });
  assert.ok(await menu.isHidden(), "A longer menu is folded");
  assert.ok((await place("h1")).top < 110);
  await button.click();
  await menu.getByRole("link", { name: "Page 8" }).waitFor();
  await page.keyboard.press("Escape");
  await menu.waitFor({ state: "hidden" });
  await focused(button);
  await page.setViewportSize({ width: 1100, height: 800 });
  await menu.waitFor();
  assert.ok(await button.isHidden(), "With room the menu needs no button");
  bar = await place("#places");
  work = await place("main");
  assert.ok(bar.right <= work.left + 1 && Math.abs(bar.top - work.top) < 1, "Menu beside work");
  assert.ok(Math.abs(work.bottom - work.height) < 1, "The sheet reaches the lower edge");
  const apart = await page.evaluate(() => {
    const [one, two] = document.querySelectorAll("section");
    return two.getBoundingClientRect().top - one.getBoundingClientRect().bottom;
  });
  assert.equal(apart, 40, "Sections stand apart");
}

export default async function (page, origin, scripts) {
  await page.setViewportSize({ width: 1100, height: 800 });
  await page.goto(`${origin}/shells.html`);
  const nav = page.locator(".jsy-navigation--bottom");
  const measure = () =>
    nav.evaluate((el) => {
      const rect = (node) => node.getBoundingClientRect();
      const items = [...el.children].map((item) => ({
        width: rect(item).width,
        height: rect(item).height,
        top: rect(item).top,
      }));
      return {
        top: rect(el).top,
        bottom: rect(el).bottom,
        content: rect(el.nextElementSibling).top,
        end: rect(el.nextElementSibling).bottom,
        items,
      };
    });
  assert.equal(await page.evaluate(() => scrollY), 0, "The page itself starts at its top");
  let seen = await measure();
  assert.ok(seen.bottom <= seen.content + 1, "With room the row stands below the header");
  await page.setViewportSize({ width: 390, height: 800 });
  seen = await measure();
  assert.ok(seen.top >= seen.end - 1, "On a phone the row follows the content");
  assert.ok(seen.items.every((item) => item.height >= 44));
  const widths = seen.items.map((item) => item.width);
  assert.ok(Math.max(...widths) - Math.min(...widths) < 2, "Equal columns");
  // Large text: the row grows and no word is cut.
  await page.goto(`${origin}/shells.html?scale=200`);
  assert.ok(
    await nav.evaluate((el) =>
      [...el.children].every((item) => item.scrollWidth <= item.clientWidth + 1),
    ),
  );
  await fits(page);
  await page.emulateMedia({ media: "print" });
  await nav.waitFor({ state: "hidden" });
  await page.emulateMedia({ media: "screen" });
  if (!scripts) return;
  await checkFocus(page, `${origin}/example-desktop.html`, "#storage");
  await checkFocus(page, `${origin}/example-panel.html`, "#height-trend");
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto(`${origin}/shells.html`);
  await checkNarrow(page);

  // A page without a shell. The bar stays at the bottom and hides neither the end nor the focus.
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto(`${origin}/shells.html`);
  await page.evaluate(() => {
    document.documentElement.style.scrollPaddingTop = "0";
    document.body.className = "jsy";
    document.body.innerHTML = `<header>Harbour</header>
      <nav class="jsy-navigation jsy-navigation--bottom" aria-label="Pages"><a class="jsy-navigation__item" href="#a" aria-current="page">Today</a><a class="jsy-navigation__item" href="#b">Readings</a></nav>
      <main>${Array.from({ length: 30 }, (_, i) => `<p><label>Reading ${i} <input></label></p>`).join("")}<p id="end">The end</p></main>`;
  });
  const free = (id) =>
    page.evaluate((name) => {
      const bar = document.querySelector("nav").getBoundingClientRect();
      const node = name ? document.querySelector(name) : document.activeElement;
      return { bar: innerHeight - bar.bottom, gap: bar.top - node.getBoundingClientRect().bottom };
    }, id);
  assert.ok(Math.abs((await free("#end")).bar) < 1, "The bar stands at the bottom");
  await page.locator("input").first().focus();
  for (let i = 0; i < 29; i++) {
    await page.keyboard.press("Tab");
    // Safari scrolls a moment after the key.
    await until(
      async () => (await free()).gap,
      (gap) => gap >= 0,
      `Field ${i + 1} lies behind the bar`,
    );
  }
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  assert.ok((await free("#end")).gap >= 0, "The end of the page lies behind the bar");
  await page.setViewportSize({ width: 1000, height: 800 });
  await page.evaluate(() => scrollTo(0, 0));
  assert.ok((await free("main")).gap < 0, "At 1000 pixels the row stands above the page");

  // A long row starts at its current page and then scrolls freely.
  await page.setViewportSize({ width: 360, height: 800 });
  await page.evaluate(() => {
    const names = ["Today", "Readings", "Events", "People", "Reports", "Schedule", "Archive"];
    document.body.innerHTML = `<nav class="jsy-navigation jsy-navigation--top" aria-label="Pages">${names
      .map(
        (name) =>
          `<a class="jsy-navigation__item" href="#x"${name === "Archive" ? ' aria-current="page"' : ""}>${name}</a>`,
      )
      .join("")}</nav><div style="height:2000px"></div>`;
  });
  const row = page.locator("nav");
  await until(
    () => row.evaluate((el) => el.scrollLeft),
    (left) => left > 100,
    "The current page is in view",
  );
  // Somebody goes back to the first page, and the row stays there. The current page has let go of the row by then.
  await still(row);
  await row.hover();
  await scroll(row, () => page.mouse.wheel(-1000, 0));
  const left = await row.evaluate((el) => el.scrollLeft);
  assert.equal(left, 0, `The row stays at its first page and not at ${left}`);
  assert.equal(await page.evaluate(() => scrollY), 0);
}
