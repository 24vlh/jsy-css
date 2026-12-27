import assert from "node:assert/strict";
import { rewritten } from "../rewritten.mjs";

const box = (locator) =>
  locator.evaluate((el) => {
    const { width, height } = el.getBoundingClientRect();
    return [Math.round(width), Math.round(height)];
  });

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/responsive-images.html`);
  const frames = page.locator("#sample .jsy-media");
  const before = await Promise.all((await frames.all()).map(box));
  for (const [width, height] of before) assert.ok(Math.abs(width / height - 4 / 3) < 0.02);
  if (!scripts) {
    assert.ok(await frames.locator("img").first().isVisible());
    await page.locator("#sample .jsy-media__fallback").waitFor({ state: "hidden" });
    return;
  }
  await page.getByRole("button", { name: "Load again slowly" }).click();
  await page.locator('#sample [data-jsy-state="failed"]').waitFor();
  assert.ok(await page.locator("#sample .jsy-media__fallback").isVisible());
  // Nothing on the page moves when a picture arrives or fails.
  assert.deepEqual(await Promise.all((await frames.all()).map(box)), before);

  // In a page of somebody else there is no preview around the pictures. Each still says how it stands.
  await rewritten(page, `${origin}/example-responsive-images.html`, (html) =>
    html.replace('id="sample"', 'id="harbour"').replace(/<form\b.*?<\/form>/s, ""),
  );
  await page.locator('.jsy-media[data-jsy-state="ready"]').first().waitFor();
  assert.equal(await page.locator(".jsy-media:not([data-jsy-state])").count(), 0);
}
