import assert from "node:assert/strict";

/** The distance between the first two parts, measured from edge to edge, and whether they stand side by side. */
const between = (part) =>
  part.evaluate((el) => {
    const [a, b] = [...el.children].map((child) => child.getBoundingClientRect());
    const beside = b.left >= a.right;
    return { beside, distance: beside ? b.left - a.right : b.top - a.bottom, width: a.width };
  });

export default async function (page, origin) {
  await page.goto(`${origin}/layout.html`);
  const columns = page.locator(".jsy-cluster--sections").first();

  // Two columns of unequal width. The page of the guide has the regular density: 40 pixels.
  await page.setViewportSize({ width: 1280, height: 900 });
  const wide = await between(columns);
  assert.ok(wide.beside, "With room the parts stand side by side");
  assert.ok(Math.abs(wide.distance - 40) < 0.6, `Beside each other ${wide.distance} apart`);
  const [first, second] = await columns.evaluate((el) =>
    [...el.children].map((child) => child.getBoundingClientRect().width),
  );
  assert.ok(first > second + 100, `The report is wider: ${first} and ${second}`);

  await page.setViewportSize({ width: 390, height: 844 });
  const narrow = await between(columns);
  assert.ok(!narrow.beside, "On a phone the facts go below the report");
  assert.ok(Math.abs(narrow.distance - 40) < 0.6, `Below each other ${narrow.distance} apart`);
  await page.setViewportSize({ width: 1280, height: 900 });

  // One word means one distance, whatever arranges the parts, in both densities.
  const distance = (kind, word, density) =>
    columns.evaluate(
      (el, [name, surface]) => {
        const place = document.createElement("div");
        place.className = "jsy";
        place.dataset.jsyDensity = surface;
        const part = document.createElement("div");
        part.className = name;
        place.append(part);
        el.closest(".jsy").append(place);
        const { columnGap, rowGap } = getComputedStyle(part);
        place.remove();
        // One browser writes 76.8px and another one 76.800003px, so a thousandth of a pixel counts and no less.
        return [columnGap, rowGap].map((gap) => `${Number(Number.parseFloat(gap).toFixed(3))}px`);
      },
      [`jsy-${kind} jsy-${kind}--${word}`, density],
    );
  for (const [word, density, wanted] of [
    ["tight", "regular", "12px"],
    ["tight", "compact", "8px"],
    ["sections", "regular", "40px"],
    ["sections", "compact", "32px"],
    // The space of a section follows the window: 6 % of 1280 pixels.
    ["wide", "regular", "76.8px"],
    ["wide", "compact", "76.8px"],
  ])
    for (const kind of ["stack", "grid", "cluster"])
      assert.deepEqual(
        await distance(kind, word, density),
        [wanted, wanted],
        `jsy-${kind}--${word}, ${density}`,
      );
}
