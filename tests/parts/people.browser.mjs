import assert from "node:assert/strict";

const rows = (page) =>
  page.locator("#sample .jsy-person").evaluateAll((people) =>
    people.map((person) => ({
      wide: person.scrollWidth > person.clientWidth + 1,
      picture: person.firstElementChild.getBoundingClientRect().width,
    })),
  );

export default async function (page, origin) {
  // A button after a name goes below before it leaves the page or takes all the room of the words.
  await page.goto(`${origin}/example-account.html`);
  const place = (part) => page.locator(`.jsy-person__${part}`).first().boundingBox();
  for (const [width, scale, below] of [
    [390, 100, false],
    [390, 200, true],
    [320, 200, true],
  ]) {
    await page.setViewportSize({ width, height: 844 });
    await page
      .locator(".jsy")
      .first()
      .evaluate((el, size) => {
        el.dataset.jsyScale = size;
      }, scale);
    const [words, button] = [await place("text"), await place("end")];
    assert.equal(button.y >= words.y + words.height - 1, below, `${width} at ${scale} percent`);
    assert.ok(words.width >= 80 && button.x >= 0 && button.x + button.width <= width);
  }
  // Longer words, another language or a wider font: the words of the button take a second line.
  await page
    .locator(".jsy-person__end .jsy-button")
    .first()
    .evaluate((el) => {
      el.textContent = "Change the picture of the station";
    });
  const long = await place("end");
  assert.ok(
    long.x >= 0 && long.x + long.width <= 320,
    `A long button ends at ${long.x + long.width}`,
  );
  for (const [scale, size] of [
    [100, 40],
    [200, 80],
  ]) {
    await page.goto(`${origin}/example-people.html?scale=${scale}`);
    await page.setViewportSize({ width: 360, height: 800 });
    const shown = await page.locator("#sample").getAttribute("data-jsy-scale");
    for (const row of await rows(page)) {
      assert.equal(row.wide, false);
      assert.equal(row.picture, shown === String(scale) ? size : 40);
    }
  }
  // The initials stand below the picture, so a missing file changes nothing else.
  const avatar = page.locator("#sample .jsy-avatar:has(img)");
  assert.match(await avatar.textContent(), /NB/);
}
