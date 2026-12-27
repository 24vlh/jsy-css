import assert from "node:assert/strict";
import { each } from "../still.mjs";

// The first view says what the product is, what it does and how long it lasts, and offers the next step.
export default async function (page, origin) {
  for (const [width, height] of [
    [1366, 768],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto(`${origin}/example-products.html`);
    const cover = page.locator("#sample .jsy-cover");
    for (const part of [".jsy-cover__title", ".jsy-prose__lead", ".jsy-facts", ".jsy-actions"]) {
      const box = await cover.locator(part).boundingBox();
      assert.ok(
        box.y >= 0 && box.y + box.height <= height,
        `${part} in the first view at ${width}`,
      );
    }
    // Each number says what it measures.
    for (const fact of await each(cover.locator(".jsy-facts > div")))
      assert.match(await fact.innerText(), /\p{L}[\s\S]*\d/u);
    assert.equal(await cover.locator(".jsy-button--primary").count(), 1, "One way leads on");
    const picture = await cover.locator('[role="img"]').boundingBox();
    assert.ok(picture.width > width / 4, "The picture shows the product");
    const words = await cover.locator(".jsy-cover__copy").boundingBox();
    const beside = picture.x >= words.x + words.width || picture.x + picture.width <= words.x;
    assert.equal(beside, width > 1000, `The picture beside the words at ${width}`);
  }
}
