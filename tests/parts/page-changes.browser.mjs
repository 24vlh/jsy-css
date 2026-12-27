import assert from "node:assert/strict";
import { focused, held, until } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.setViewportSize({ width: 800, height: 500 });
  await page.goto(`${origin}/page-changes.html`);
  const sample = page.locator("#sample");
  const link = sample.getByRole("link", { name: "Eleven minutes of gull" });
  if (!scripts) {
    assert.equal(await link.getAttribute("href"), "./outer-pier.html");
    await sample.locator(".jsy-page-progress").waitFor({ state: "hidden" });
    return;
  }
  const line = sample.locator(".jsy-page-progress");
  const shown = () => line.evaluate((el) => Number(getComputedStyle(el).opacity));
  await link.scrollIntoViewIfNeeded();
  const place = await page.evaluate(() => scrollY);
  // The line waits a moment before it shows. The page itself notes how it is at the press.
  await line.evaluate((el) =>
    addEventListener(
      "click",
      () => {
        el.dataset.first = `${el.checkVisibility()} ${getComputedStyle(el).opacity}`;
      },
      { once: true },
    ),
  );
  await held(page, async () => {
    await link.press("Enter");
    assert.equal(await line.getAttribute("data-first"), "true 0");
    await until(shown, 1, "The line never shows");
    assert.equal(await line.evaluate((el) => getComputedStyle(el).position), "fixed");
  });
  await sample.locator("[data-page] h3:focus").waitFor();
  assert.equal(await sample.locator("[data-page] h3").textContent(), "Eleven minutes of gull");
  assert.match(await page.title(), /^Eleven minutes/);
  await line.waitFor({ state: "hidden" });
  await page.goBack();
  await sample.locator("[data-list] h4 a:focus").waitFor();
  await focused(link);
  assert.ok(Math.abs((await page.evaluate(() => scrollY)) - place) <= 2);
  assert.doesNotMatch(await page.title(), /^Eleven/);

  // A quick answer shows no line at all, and a failure leaves people where they are.
  await sample.locator("select").selectOption("150");
  await link.click();
  await sample.locator("[data-page] h3:focus").waitFor();
  await sample.getByRole("button", { name: "All field notes" }).click();
  await link.waitFor();
  await sample.locator("select").selectOption("fail");
  await link.click();
  await sample.getByText("The page did not load").last().waitFor();
  assert.ok(await link.isVisible());
  await sample.locator("select").selectOption("150");
  await sample.getByRole("button", { name: "Try again" }).click();
  await sample.locator("[data-page] h3:focus").waitFor();
}
