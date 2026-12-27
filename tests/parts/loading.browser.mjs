import assert from "node:assert/strict";

export const alone = true;

// Every page of the guide is there within five seconds, also on a slow computer.
export default async function (page, origin, scripts) {
  await page.goto(`${origin}/index.html`);
  const pages = await page
    .locator('nav a[href*=".html"]')
    .evaluateAll((links) => [...new Set(links.map((el) => el.href.split(/[?#]/)[0]))]);
  assert.ok(pages.length > 100, `${pages.length} pages in the menu`);
  const slow = [];
  for (const address of pages) {
    const begun = performance.now();
    await page.goto(address);
    const spent = Math.round(performance.now() - begun);
    if (spent > 5000) slow.push(`${address} took ${spent} ms${scripts ? "" : " without scripts"}`);
  }
  assert.deepEqual(slow, []);
}
