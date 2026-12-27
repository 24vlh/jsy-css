import assert from "node:assert/strict";
import { fits, scroll, until } from "../still.mjs";

const box = (locator) => locator.evaluate((el) => el.getBoundingClientRect().toJSON());

export default async function (page, origin) {
  await page.setViewportSize({ width: 1300, height: 800 });
  await page.goto(`${origin}/example-panes.html`);
  const shell = page.locator("#sample .jsy-shell--window");
  const [menu, content, notes] = [
    ".jsy-shell__sidebar",
    ".jsy-shell__content",
    ".jsy-shell__aside",
  ].map((name) => shell.locator(name));
  let [a, b, c] = [await box(menu), await box(content), await box(notes)];
  assert.ok(a.right <= b.left + 1 && b.right <= c.left + 1, "Three columns");
  assert.ok(Math.abs(a.top - c.top) < 1);
  // The keyboard scrolls the content. The page, the menu and the notes keep their place.
  await content.focus();
  await scroll(content, () => page.keyboard.press("End"));
  const end = await content.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop);
  assert.ok(end < 1, `End leads to the end: ${end} pixels are left`);
  assert.equal(await page.evaluate(() => scrollY), 0);
  assert.equal(await notes.evaluate((el) => el.scrollTop), 0);
  assert.ok(Math.abs((await box(menu)).top - a.top) < 1);
  // A link in the list brings its picture to the top of the pane.
  await menu.getByRole("link", { name: "Outer pier" }).click();
  await until(
    async () => (await box(page.locator("#view-pier"))).top - (await box(content)).top,
    (way) => way >= -1 && way < 60,
    "The picture is at the top of the pane",
  );
  // The browser itself marks the picture in view.
  if (await page.evaluate(() => CSS.supports("selector(:target-current)")))
    await until(
      () =>
        menu
          .locator("a")
          .evaluateAll((all) =>
            all.filter((a) => a.matches(":target-current")).map((a) => a.textContent),
          ),
      ["Outer pier"],
    );
  // Between the two widths the notes lie below the content.
  await page.setViewportSize({ width: 900, height: 800 });
  [a, b, c] = [await box(menu), await box(content), await box(notes)];
  assert.ok(a.right <= b.left + 1 && c.top >= b.bottom - 1 && c.left >= a.right - 1, "Notes below");
  // On a phone the work comes first. The list opens over it and closes with a choice.
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await menu.isVisible(), false);
  const first = await box(page.locator("#view-north"));
  assert.ok(first.top < 200, `The first picture begins at ${first.top}`);
  await page.getByRole("button", { name: "Stations" }).click();
  await menu.getByRole("link", { name: "South quay" }).waitFor();
  await page.getByRole("button", { name: "Close the stations" }).click();
  await menu.waitFor({ state: "hidden" });
  await page.setViewportSize({ width: 900, height: 800 });
  // The class counts the same on a frame inside the page and on the page itself.
  const shares = () => content.evaluate((el) => el.offsetHeight / el.parentElement.offsetHeight);
  assert.ok(
    Math.abs((await shares()) - 0.6) < 0.02,
    "Three parts for the content, two for the notes",
  );
  await shell.evaluate((el) => {
    el.classList.add("jsy");
    el.style.setProperty("--jsy-shell-height", "100dvh");
    document.body.replaceChildren(el);
    el.id = "sample";
  });
  const root = page.locator("#sample.jsy.jsy-shell--window");
  const own = await root.evaluate((el) => {
    const [work, side] = [
      el.querySelector(".jsy-shell__content"),
      el.querySelector(".jsy-shell__aside"),
    ];
    return {
      share: work.offsetHeight / work.parentElement.offsetHeight,
      scrolls: work.scrollHeight > work.clientHeight,
      notes: side.clientHeight,
    };
  });
  assert.ok(
    Math.abs(own.share - 0.6) < 0.02 && own.scrolls && own.notes > 100,
    JSON.stringify(own),
  );
  await page.goto(`${origin}/example-panes.html`);
  // On a phone everything is one page.
  await page.setViewportSize({ width: 360, height: 800 });
  [a, b, c] = [await box(menu), await box(content), await box(notes)];
  assert.ok(a.bottom <= b.top + 1 && b.bottom <= c.top + 1, "One column");
  assert.ok(await content.evaluate((el) => el.scrollHeight <= el.clientHeight + 1));
  await fits(page);
  // Paper shows the whole content and leaves the menu out.
  await page.setViewportSize({ width: 1300, height: 800 });
  await page.emulateMedia({ media: "print" });
  await menu.waitFor({ state: "hidden" });
  assert.ok(await content.evaluate((el) => el.scrollHeight <= el.clientHeight + 1), "Nothing cut");
  await page.emulateMedia({ media: "screen" });
}
