import assert from "node:assert/strict";
import { drawn } from "../still.mjs";

export default async function (page, origin) {
  await page.setViewportSize({ width: 1280, height: 500 });
  await page.goto(`${origin}/document.html`);
  const line = page.locator(".jsy-document__progress");
  const text = page.locator(".jsy-document", { has: line });
  const part = () => line.evaluate((el) => Number.parseFloat(getComputedStyle(el).scale));
  await text.evaluate((el) => (el.style.minBlockSize = "2000px"));
  const go = (share) =>
    text.evaluate((el, value) => {
      const box = el.getBoundingClientRect();
      scrollTo({
        top: scrollY + box.top + (box.height - innerHeight) * value,
        behavior: "instant",
      });
    }, share);
  const values = [];
  for (const share of [0.1, 0.5, 0.95]) {
    await go(share);
    await drawn(page);
    values.push(await part());
  }
  assert.ok(values[0] < values[1] && values[1] < values[2], `The line grows: ${values}`);
  assert.ok(values[0] < 0.35 && values[2] > 0.8, String(values));
  await page.emulateMedia({ media: "print" });
  await line.waitFor({ state: "hidden" });
  await page.emulateMedia({ media: "screen" });
}
