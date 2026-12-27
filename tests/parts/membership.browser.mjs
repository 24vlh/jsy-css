import assert from "node:assert/strict";
import { fits } from "../still.mjs";

export default async function (page, origin) {
  await page.goto(`${origin}/membership.html`);
  const root = page.locator("#sample .jsy-offers");
  const plans = root.locator(".jsy-offer");
  const reader = plans.nth(1);
  // The switch works without a script, by pointer and by keyboard.
  assert.ok(await reader.getByText("€6", { exact: true }).isVisible());
  await reader.getByText("€60", { exact: true }).waitFor({ state: "hidden" });
  await root.getByText("Yearly, two months free").click();
  assert.ok(await reader.getByText("€60", { exact: true }).isVisible());
  await reader.getByText("€6", { exact: true }).waitFor({ state: "hidden" });
  await page.keyboard.press("ArrowLeft");
  assert.ok(await reader.getByText("€6", { exact: true }).isVisible());
  // The same parts stand on the same line in every plan.
  const steps = await plans.evaluateAll((offers) =>
    offers.map((offer) => Math.round(offer.children[4].getBoundingClientRect().top)),
  );
  assert.equal(new Set(steps).size, 1);
  assert.ok(await plans.first().getByText("Your plan").isVisible());
  assert.ok(await reader.getByText("Our suggestion").isVisible());

  await page.setViewportSize({ width: 360, height: 800 });
  for (const query of ["", "?scale=200"]) {
    await page.goto(`${origin}/example-membership.html${query}`);
    await fits(page, `Fits a phone ${query}`);
  }
}
