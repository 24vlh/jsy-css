import assert from "node:assert/strict";

export default async function (page, origin) {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${origin}/breadcrumbs.html`);
  const path = page.locator("#sample .jsy-breadcrumbs");
  assert.equal(await path.locator("li:visible").count(), 3);
  // A phone keeps the way back to the parent, and it is a link.
  await page.setViewportSize({ width: 360, height: 800 });
  assert.equal(await path.locator("li:visible").count(), 1);
  assert.ok((await path.getByRole("link").boundingBox()).height >= 36);
  // Without a link to the parent the path stays whole.
  await path.evaluate((el) => {
    const parent = el.querySelector("li:nth-last-child(2) > a");
    parent.replaceWith(parent.textContent);
  });
  assert.equal(await path.locator("li:visible").count(), 3);
}
