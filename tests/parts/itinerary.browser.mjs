import assert from "node:assert/strict";
import { drawn } from "../still.mjs";

// The stops of a route: a number in a ring beside each one, and a line that leads to the next.
export default async function (page, origin) {
  await page.goto(`${origin}/example-itinerary.html`);
  const stops = page.locator(".jsy-itinerary > li");
  const count = await stops.count();
  assert.ok(count > 3, `${count} stops`);
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await drawn(page);
    const seen = await stops.evaluateAll((items) =>
      items.map((item, n) => {
        const box = (el) => el.getBoundingClientRect();
        const [number, body] = [
          item.querySelector(".jsy-itinerary__number"),
          item.querySelector(".jsy-itinerary__body"),
        ];
        const [ring, text, next] = [box(number), box(body), items[n + 1]];
        const line = getComputedStyle(item, "::before");
        const from = box(item);
        const begin = from.top + Number.parseFloat(line.top);
        const end = from.bottom - Number.parseFloat(line.bottom);
        return {
          number: Number(number.textContent),
          round: Math.abs(ring.width - ring.height) < 1,
          beside: ring.right <= text.left && Math.abs(ring.top - text.top) < 24,
          // The line begins at this ring and ends at the next one.
          leads: next
            ? Math.abs(begin - ring.bottom) < 2 &&
              Math.abs(end - box(next.querySelector(".jsy-itinerary__number")).top) < 2 &&
              Number.parseFloat(line.borderLeftWidth) === 2
            : line.content === "none",
        };
      }),
    );
    assert.deepEqual(
      seen,
      seen.map((_, n) => ({ number: n + 1, round: true, beside: true, leads: true })),
      `${width} pixels wide`,
    );
  }
  // Somebody who comes for one stop finds it at once. Its ring is filled, and only this one.
  const target = await stops.nth(2).getAttribute("id");
  await page.goto(`${origin}/example-itinerary.html#${target}`);
  const filled = await stops
    .locator(".jsy-itinerary__number")
    .evaluateAll((rings) => rings.map((ring) => getComputedStyle(ring).backgroundColor));
  assert.equal(new Set(filled).size, 2);
  assert.equal(filled.filter((colour) => colour === filled[2]).length, 1);
}
