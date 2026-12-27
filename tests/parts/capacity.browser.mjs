import assert from "node:assert/strict";

export default async function (page, origin) {
  for (const [width, query] of [
    [1280, ""],
    [360, ""],
    [360, "?scale=200"],
  ]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(`${origin}/capacity.html${query}`);
    const figure = page.locator(".jsy-capacity");
    const { parts, signs, fits } = await figure.evaluate((el) => {
      const bar = [...el.querySelectorAll(".jsy-capacity__bar > *")];
      const legend = [...el.querySelectorAll(".jsy-capacity__legend > li")];
      return {
        parts: bar.map((part) => [
          Number(part.style.getPropertyValue("--jsy-share")),
          part.getBoundingClientRect().width,
        ]),
        signs: legend.map(
          (item, i) =>
            getComputedStyle(item, "::before").backgroundColor ===
            getComputedStyle(bar[i]).backgroundColor,
        ),
        fits: el.scrollWidth <= el.clientWidth + 1,
      };
    });
    assert.ok(parts.length > 2 && signs.length === parts.length, `${parts.length} parts`);
    // Each part is as wide as its share, and the legend repeats its colour.
    const total = parts.reduce((sum, [share]) => sum + share, 0);
    const room = parts.reduce((sum, [, size]) => sum + size, 0);
    for (const [share, size] of parts) assert.ok(Math.abs(size / room - share / total) < 0.02);
    assert.ok(signs.every(Boolean));
    assert.ok(fits);
  }
}
