import assert from "node:assert/strict";
import { drawn, focused, scroll, until } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/picture-strip.html`);
  const sample = page.locator("#sample");
  const strip = sample.locator(".jsy-strip");
  const current = strip.locator("[aria-current]");
  assert.equal(await strip.getByRole("link").count(), 18);
  assert.equal(await sample.getByRole("button", { name: "Next" }).isVisible(), scripts);
  assert.ok(await strip.evaluate((el) => el.scrollWidth > el.clientWidth), "The strip scrolls");
  if (!scripts) {
    assert.match(await strip.getByRole("link").first().getAttribute("href"), /north-basin\.svg$/);
    return;
  }
  const seen = () =>
    current.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const frame = el.closest(".jsy-strip").getBoundingClientRect();
      return box.left >= frame.left && box.right <= frame.right;
    });
  // The page moves softly to the picture that gets the focus. Its place counts once it rests.
  await scroll(page.locator("html"), () => current.focus());
  const place = await page.evaluate(() => scrollY);
  for (let i = 0; i < 9; i++) await page.keyboard.press("ArrowRight");
  assert.equal(await sample.getByRole("status").textContent(), "10 of 18");
  assert.equal(await sample.locator("[data-large]").getAttribute("alt"), "Outer pier at 12:00");
  await drawn(page);
  assert.ok(await seen());
  assert.equal(await page.evaluate(() => scrollY), place, "The page stays where it is");
  assert.equal(await strip.locator('[tabindex="0"]').count(), 1);
  await page.keyboard.press("End");
  assert.ok(await seen());
  assert.ok(await sample.getByRole("button", { name: "Next" }).isDisabled());
  await page.keyboard.press("Home");
  assert.ok(await seen());
  await strip.getByRole("link", { name: /South quay at 06:00/ }).click();
  assert.equal(await sample.getByRole("status").textContent(), "3 of 18");
  // Next at the end hands the focus to Back.
  await strip.evaluate((el) => el.querySelector("li:nth-last-child(2) a").click());
  await sample.getByRole("button", { name: "Next" }).focus();
  await page.keyboard.press("Enter");
  await focused(sample.getByRole("button", { name: "Back" }));
  // 300 pictures: those far away are not drawn.
  const shown = await strip.evaluate(async (list) => {
    const model = list.firstElementChild;
    for (let i = 0; i < 282; i++) list.append(model.cloneNode(true));
    list.scrollLeft = 0;
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    return [...list.querySelectorAll("img")].filter((el) =>
      el.checkVisibility({ contentVisibilityAuto: true }),
    ).length;
  });
  assert.ok(shown < 60, `${shown} of 300 pictures are drawn`);
  // One that is not drawn yet keeps the height that it will have. Otherwise the row changes while it scrolls.
  for (const scale of ["100", "125", "200"]) {
    await strip.evaluate((list, size) => {
      list.closest(".jsy").dataset.jsyScale = size;
      list.style.alignItems = "start";
      // The browser draws nothing of a strip that lies below the window.
      list.scrollIntoView({ block: "center" });
    }, scale);
    await until(
      () =>
        strip.evaluate((list) =>
          list.querySelector("a").checkVisibility({ contentVisibilityAuto: true }),
        ),
      true,
      `${scale} %: the first picture is not drawn`,
    );
    await drawn(page);
    const [first, last] = await strip.evaluate((list) =>
      [list.firstElementChild, list.lastElementChild].map((el) => {
        const { width, height } = el.getBoundingClientRect();
        const seen = el.firstElementChild.checkVisibility({ contentVisibilityAuto: true });
        return { width, height, seen };
      }),
    );
    const words = `${scale} %: ${JSON.stringify([first, last])}`;
    assert.deepEqual([first.seen, last.seen], [true, false], words);
    assert.ok(Math.abs(first.height - last.height) < 0.1, words);
  }
}
