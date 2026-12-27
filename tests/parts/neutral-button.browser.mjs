import assert from "node:assert/strict";
import { verifyNeutral } from "../neutral.browser.mjs";

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/buttons.html`);
  // One main button on each page, also where the guide shows a light and a dark page beside each other.
  const pages = page.locator('section[aria-label$=" page"]');
  assert.equal(await pages.count(), 6);
  for (const shown of await pages.all()) {
    assert.equal(await shown.locator(".jsy-button--primary").count(), 1);
    assert.equal(await shown.locator(".jsy-button--neutral.jsy-button--primary").count(), 1);
  }
  if (scripts) await verifyNeutral(page, origin);
}
