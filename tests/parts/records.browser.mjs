import assert from "node:assert/strict";

export default async function (page, origin) {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${origin}/records.html`);
  const nav = page.getByRole("navigation", { name: "Readings", exact: true });
  const position = nav.locator(".jsy-pagination__position");
  const seven = nav.getByRole("link", { name: "Page 7" });
  assert.ok(await seven.isVisible());
  await position.waitFor({ state: "hidden" });
  for (const query of ["", "?scale=200"]) {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(`${origin}/records.html${query}`);
    assert.ok(await position.isVisible(), "Words replace the numbers");
    await seven.waitFor({ state: "hidden" });
    assert.ok(await nav.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
  }
  const tops = await nav.locator("> :visible").evaluateAll((all) =>
    all.map((el) => {
      const box = el.getBoundingClientRect();
      return box.top + box.height / 2;
    }),
  );
  assert.ok(tops.length === 3);
  await page.emulateMedia({ media: "print" });
  await nav.waitFor({ state: "hidden" });
  await page.emulateMedia({ media: "screen" });
}
