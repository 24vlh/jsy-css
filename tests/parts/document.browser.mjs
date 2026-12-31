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

  // A marked first entry keeps clear of the words above the list, whatever element they are.
  const contents = page.getByRole("navigation", { name: "Short article" });
  for (const name of ["strong", "p", "h2"]) {
    const free = await contents.evaluate((el, name) => {
      const words = document.createElement(name);
      words.textContent = "On this page";
      el.prepend(words);
      const space =
        el.querySelector("a").getBoundingClientRect().top - words.getBoundingClientRect().bottom;
      words.remove();
      return space;
    }, name);
    assert.ok(free >= 8, `${free} pixels between ${name} and the first entry`);
  }
}
