import assert from "node:assert/strict";
import { drawn } from "../still.mjs";

// A bar that stays in view leaves no strip between itself and the edge in which the text goes on. It is put
// into every part that scrolls by itself and keeps space around its content.
const box = (part) => part.evaluate((el) => el.getBoundingClientRect().toJSON());
const rows = "<p>One more line of the list.</p>".repeat(80);
const bar = (end) =>
  `<div class="jsy-toolbar jsy-toolbar--sticky${end ? "-end" : ""}" data-bar><button class="jsy-button" type="button">Save</button></div>`;

async function edges(page, scroller, content, words) {
  for (const end of [false, true]) {
    await content.evaluate(
      (el, html) => {
        el.innerHTML = html;
      },
      end ? rows + bar(end) : bar(end) + rows,
    );
    await scroller.evaluate((el, end) => {
      // In the middle, where the bar has to hold on to its edge.
      el.scrollTop = (el.scrollHeight - el.clientHeight) / 2;
      // Its arrival is a movement of its own.
      for (const move of el.getAnimations({ subtree: true })) move.finish();
      return end;
    }, end);
    await drawn(page);
    const [outer, inner] = [await box(scroller), await box(content.locator("[data-bar]"))];
    const strip = end ? outer.bottom - inner.bottom : inner.top - outer.top;
    assert.ok(
      Math.abs(strip) <= 1,
      `${words}: ${strip} pixels ${end ? "below" : "above"} the bar show the text`,
    );
  }
}

export default async function (page, origin, scripts) {
  // Its parts are put together by a script.
  if (!scripts) return;
  await page.setViewportSize({ width: 1300, height: 800 });
  await page.goto(`${origin}/example-panes.html`);
  // A page loads only the styles of its own parts, and this one has no bar, no dialog and no popover.
  await page.addStyleTag({ url: `${origin}/all.css` });
  const content = page.locator("#sample .jsy-shell__content");
  assert.ok(await content.evaluate((el) => parseFloat(getComputedStyle(el).paddingTop) > 10));
  await edges(page, content, content, "The content of a window");
  await content.evaluate((el) => {
    el.innerHTML = `<dialog class="jsy-dialog jsy-dialog--scroll" aria-label="Values"><div class="jsy-dialog__body"></div></dialog>
      <dialog class="jsy-dialog" aria-label="All values"><div></div></dialog>
      <div class="jsy-popover" popover><div></div></div>`;
    el.querySelector("dialog").showModal();
  });
  const body = page.locator(".jsy-dialog__body");
  await edges(page, body, body, "A dialog whose middle scrolls");
  await page.keyboard.press("Escape");
  const whole = page.locator('[aria-label="All values"]');
  await whole.evaluate((el) => el.showModal());
  await edges(page, whole, whole.locator("> div"), "A dialog that scrolls as a whole");
  await page.keyboard.press("Escape");
  const popover = page.locator(".jsy-popover");
  await popover.evaluate((el) => el.showPopover());
  await edges(page, popover, popover.locator("> div"), "A popover");

  // Areas inside others. Each has its own space around it and not that of the area around it.
  const panes = (kind) =>
    `<div class="jsy-panel-layout jsy-panel-layout--${kind}"><div class="jsy-panel-layout__panes"><section class="jsy-panel-layout__list"></section><section class="jsy-panel-layout__detail"></section></div></div>`;
  const list = page.locator("#sample .jsy-panel-layout__list");
  const detail = page.locator("#sample .jsy-panel-layout__detail");
  const put = (part, html) =>
    part.evaluate((el, text) => {
      el.innerHTML = text;
    }, html);
  await put(content, panes("fill"));
  await edges(page, list, list, "A list that fills a window");
  await put(
    content,
    '<div class="jsy-popover jsy-inbox jsy-inbox--popover" popover><div></div></div>',
  );
  const inbox = page.locator(".jsy-inbox--popover");
  await inbox.evaluate((el) => el.showPopover());
  await edges(page, inbox, inbox.locator("> div"), "The messages from the bar");
  await put(page.locator("#sample"), panes("split"));
  await put(list, rows + rows);
  await edges(page, detail, detail, "Details that stay in view");
}
