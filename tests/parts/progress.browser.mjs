import assert from "node:assert/strict";

/** How the piece of a bar without a total stands: whether it moves, and its place in the bar. */
const piece = (bar) =>
  bar.evaluate((el) => {
    const { animationName, backgroundPosition, borderTopStyle, borderTopWidth } =
      getComputedStyle(el);
    return {
      moves: animationName !== "none",
      place: backgroundPosition,
      line: `${borderTopStyle} ${borderTopWidth}`,
    };
  });

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/progress.html`);
  const bar = page.locator("#sample #pending");
  assert.equal(await bar.evaluate((el) => el.position), -1, "The bar has no value");
  if (!scripts) {
    assert.equal((await piece(bar)).moves, false, "Without a button to pause it, it rests");
    return;
  }

  // The button of the page stops everything that moves, and starts it again.
  const button = page.getByRole("button", { name: /^(Pause|Resume) indicators$/ });
  assert.equal((await piece(bar)).moves, true);
  await button.click();
  assert.deepEqual(
    { moves: (await piece(bar)).moves, place: (await piece(bar)).place },
    { moves: false, place: "50% 50%" },
    "At rest the piece stands in the middle",
  );
  await button.click();
  assert.equal((await piece(bar)).moves, true);

  // A count that becomes known fills the bar from its start, without the piece.
  assert.equal(
    await bar.evaluate((el) => {
      el.value = 0.25;
      const known = getComputedStyle(el);
      const found = `${known.animationName} ${known.backgroundImage}`;
      el.removeAttribute("value");
      return found;
    }),
    "none none",
  );

  // With less movement and in high contrast nobody can miss a pause button, because nothing moves.
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal((await piece(bar)).moves, false);
  await button.waitFor({ state: "hidden" });
  await page.emulateMedia({ reducedMotion: "no-preference", forcedColors: "active" });
  const contrast = await piece(bar);
  assert.equal(contrast.moves, false);
  assert.equal(contrast.line, "solid 1px", "The bar keeps its outline in high contrast");
  await button.waitFor({ state: "hidden" });
  await page.emulateMedia({ forcedColors: "none" });
}
