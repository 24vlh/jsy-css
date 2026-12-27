import assert from "node:assert/strict";
import { focused } from "../still.mjs";

export default async function (page, origin) {
  for (const width of [1280, 360]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(`${origin}/reading.html`);
    const term = page.getByRole("button", { name: "spring tide" });
    const entry = page.locator("#term-spring");
    await entry.waitFor({ state: "hidden" });
    await term.focus();
    await page.keyboard.press("Enter");
    assert.ok(await entry.isVisible());
    const [word, box] = [await term.boundingBox(), await entry.boundingBox()];
    const gap = Math.max(box.y - word.y - word.height, word.y - box.y - box.height);
    assert.ok(gap >= 0 && gap < 24, `The entry opens at its word at ${width}`);
    assert.ok(box.x >= 0 && box.x + box.width <= width);
    await page.keyboard.press("Escape");
    await entry.waitFor({ state: "hidden" });
    await focused(term);
    await page.getByRole("button", { name: "Source 1" }).click();
    assert.ok(await page.locator("#source-steps").getByRole("link").isVisible());
    await page.keyboard.press("Escape");
  }
  // On paper the entry follows its paragraph.
  await page.emulateMedia({ media: "print" });
  assert.ok(await page.locator("#term-spring").isVisible());
  await page.emulateMedia({ media: "screen" });
}
