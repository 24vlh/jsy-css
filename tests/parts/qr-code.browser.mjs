import assert from "node:assert/strict";

export default async function (page, origin, scripts) {
  for (const look of ["light", "dark", "contrast"]) {
    await page.goto(`${origin}/qr-code.html?appearance=${look}`);
    const field = page.locator("#sample .jsy-qr__code");
    const colours = await field.evaluate((el) => {
      const { backgroundColor, color } = getComputedStyle(el);
      return [backgroundColor, color];
    });
    assert.deepEqual(colours, ["rgb(255, 255, 255)", "rgb(29, 30, 28)"], look);
  }
  // The long code of settings: 73 squares in a row, at least 3.5 pixels each, and four free ones.
  const large = await page.locator("#sample .jsy-qr").evaluate((el) => {
    el.classList.add("jsy-qr--large");
    const [frame, code] = [".jsy-qr__code", ".jsy-qr__code svg"].map((part) =>
      el.querySelector(part).getBoundingClientRect(),
    );
    el.classList.remove("jsy-qr--large");
    return { square: code.width / 73, edge: code.left - frame.left };
  });
  assert.ok(large.square >= 3.5, `A square of a long code has ${large.square} pixels`);
  assert.ok(large.edge >= 4 * large.square, "A long code needs its free edge");
  const sample = page.locator("#sample");
  const [field, code, words] = await Promise.all(
    [".jsy-qr__code", ".jsy-qr__code svg", ".jsy-qr__text"].map((part) =>
      sample.locator(part).boundingBox(),
    ),
  );
  assert.ok(Math.abs(field.width - field.height) < 1);
  // The free edge is at least four of the 29 squares wide.
  assert.ok(code.x - field.x >= (4 * code.width) / 29 - 1, "The code needs its free edge");
  assert.ok(words.x >= field.x + field.width);
  assert.ok(await sample.getByRole("img", { name: "QR code with the address below" }).isVisible());
  // Enlarged text leaves the code its size. In a narrow space the words go below.
  await sample.evaluate((el) => {
    el.dataset.jsyScale = "200";
    el.style.inlineSize = "18rem";
  });
  const [after, below] = await Promise.all(
    [".jsy-qr__code", ".jsy-qr__text"].map((part) => sample.locator(part).boundingBox()),
  );
  assert.equal(after.width, field.width);
  assert.ok(below.y >= after.y + after.height);
  assert.ok(await sample.evaluate((el) => el.scrollWidth <= el.clientWidth));
  assert.equal(await sample.getByRole("button", { name: "Copy the address" }).isVisible(), scripts);
}
