import assert from "node:assert/strict";
import { changes, restyled } from "../long-lists.browser.mjs";
import { rewritten } from "../rewritten.mjs";
import { until } from "../still.mjs";

export const alone = true;

export default async function (page, origin, scripts) {
  if (!scripts) return;
  const groups = page.locator("[data-tiles]").first();
  const pictures = groups.locator(".jsy-tile");
  // Five hundred pictures: the script starts with them in the page, and the browser draws a few.
  await rewritten(page, `${origin}/media-library.html`, (html) =>
    html.replace(
      /(id="group-1"[\s\S]*?<ul class="jsy-tiles">)([\s\S]*?)(<\/ul>\s*<\/section>)/,
      (_all, start, tiles, end) => start + tiles.repeat(70) + end,
    ),
  );
  assert.ok((await pictures.count()) >= 490);
  await pictures.first().scrollIntoViewIfNeeded();
  // The browser decides with its next drawing which tiles it draws.
  const seen = await until(
    () =>
      groups.evaluate((root) => {
        const images = [...root.querySelectorAll(".jsy-tile img")];
        return images.filter((el) => el.checkVisibility({ contentVisibilityAuto: true })).length;
      }),
    (count) => count > 0,
    "No tile is drawn",
  );
  assert.ok(seen < 150, `${seen} tiles are drawn`);
  // Chromium says how many elements it styles again, the same number on every computer. The page has more than 9,000.
  const browser = page.context().browser();
  if (browser.browserType().name() === "chromium") {
    await groups.evaluate((root) => {
      root.querySelector(".jsy-tiles").dataset.rows = "";
    });
    for (const what of ["The first choice", "Taking it back"]) {
      const { elements } = await restyled(browser, page, changes.choice);
      assert.ok(elements < 500, `${what} styles ${elements} elements again`);
    }
  }
  // The script needs its time too. Each choice happens several times, because another program can only make one longer.
  // On a computer that is busy all the time the whole list in another colour says how much longer.
  const [first, next, whole] = await groups.evaluate(async (root) => {
    const frame = () => new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
    const boxes = root.querySelectorAll(".jsy-tile input");
    const time = async (work) => {
      await frame();
      const begun = performance.now();
      work();
      root.getBoundingClientRect();
      await frame();
      return performance.now() - begun;
    };
    const press = (at, shiftKey = false) =>
      time(() => boxes[at].dispatchEvent(new MouseEvent("click", { bubbles: true, shiftKey })));
    const comes = [];
    const counts = [];
    const all = [];
    for (let round = 0; round < 5; round++) {
      comes.push(await press(0));
      counts.push(await press(3));
      await press(3);
      await press(0);
      all.push(
        await time(() => {
          root.style.color = round % 2 ? "blue" : "green";
        }),
      );
    }
    root.style.color = "";
    await press(0);
    await press(3);
    await press(480, true);
    return [comes, counts, all];
  });
  assert.equal(await groups.locator("[data-count]").textContent(), "479 pictures selected");
  const most = Math.max(100, 3 * Math.min(...whole));
  console.log(
    `a choice among 490 pictures: ${[first, next, whole].map((times) => Math.round(Math.min(...times))).join(", ")} ms for the first, one more, all in another colour`,
  );
  for (const [what, times] of [
    ["The first choice", first],
    ["One more choice", next],
  ])
    assert.ok(
      Math.min(...times) < most,
      `${what} took ${times.map(Math.round)} ms of ${Math.round(most)}`,
    );
}
