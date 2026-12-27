import assert from "node:assert/strict";

const stage = (page, heading) =>
  page
    .locator(".guide-demo", { has: page.getByRole("heading", { name: heading, exact: true }) })
    .locator(".jsy-manual__stage > .jsy");
const before = (locator) =>
  locator.evaluateAll((all) =>
    all.map((el) => {
      const { content, maskImage, borderTopWidth } = getComputedStyle(el, "::before");
      return content === "none" ? "" : maskImage === "none" ? borderTopWidth : maskImage;
    }),
  );

export default async function (page, origin) {
  // Each state of a step has a sign of its own, without an icon in the page.
  await page.goto(`${origin}/progress.html`);
  const steps = stage(page, "Steps of one task");
  assert.equal(await steps.locator("svg").count(), 0);
  const signs = await before(steps.getByRole("listitem"));
  assert.equal(signs.length, 4);
  assert.equal(new Set(signs).size, 3, "Done, running and two that wait");
  assert.ok(signs.every(Boolean));
  assert.ok(Number.parseFloat(signs[1]) > 1, "The running step shows a ring");
  // A number of the page takes the place of the sign.
  await steps
    .getByRole("listitem")
    .last()
    .evaluate((el) => {
      el.insertAdjacentHTML("afterbegin", '<span class="jsy-steps__number">4</span>');
    });
  assert.equal((await before(steps.getByRole("listitem"))).at(-1), "");

  await page.goto(`${origin}/status.html`);
  const sign = stage(page, "How everything is doing").locator(".jsy-health__sign");
  assert.match((await before(sign))[0], /url/);
  await sign.evaluate((el) => {
    el.innerHTML = '<svg class="jsy-icon" viewBox="0 0 24 24"></svg>';
  });
  assert.equal((await before(sign))[0], "");

  await page.goto(`${origin}/overview.html`);
  const facts = stage(page, "Four facts at a glance");
  const rows = () =>
    facts
      .getByRole("listitem")
      .evaluateAll(
        (all) => new Set(all.map((el) => Math.round(el.getBoundingClientRect().y))).size,
      );
  for (const [width, scale, count] of [
    ["60rem", 100, 1],
    ["39rem", 100, 1],
    ["37rem", 100, 2],
    ["18rem", 100, 2],
    ["18rem", 200, 4],
  ]) {
    await facts.evaluate(
      (el, [size, factor]) => {
        el.style.inlineSize = size;
        el.dataset.jsyScale = factor;
      },
      [width, scale],
    );
    assert.equal(await rows(), count, `${width} at ${scale}`);
    assert.ok(await facts.evaluate((el) => el.scrollWidth <= el.clientWidth));
  }
  const link = facts.getByRole("link", { name: /Wind gauge/ });
  assert.ok((await link.boundingBox()).height >= 44);
  assert.match(await link.evaluate((el) => getComputedStyle(el, "::after").maskImage), /url/);
}
