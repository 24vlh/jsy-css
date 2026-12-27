import assert from "node:assert/strict";

const stage = (page, heading) =>
  page
    .locator(".guide-demo", { has: page.getByRole("heading", { name: heading, exact: true }) })
    .locator(".jsy-manual__stage > .jsy");
const width = (locator) => locator.evaluate((el) => el.getBoundingClientRect().width);

export default async function (page, origin) {
  await page.goto(`${origin}/progress.html`);
  const root = stage(page, "A whole in parts");
  const parts = root.locator(".jsy-tally__bar").first().locator("span");
  const [accepted, , rejected, open] = await Promise.all((await parts.all()).map(width));
  assert.ok(Math.abs(accepted / open - 18 / 7) < 0.05, "The parts show the proportions");
  assert.ok(rejected >= 4, "One of thirty stays visible");
  // One of ten thousand stays visible, and a part that is zero takes no room.
  const [large, tiny] = [parts.first(), parts.nth(2)];
  for (const part of [large, tiny])
    await part.evaluate((el) => el.style.setProperty("transition", "none"));
  await large.evaluate((el) => el.style.setProperty("--jsy-tally-part", 10000));
  assert.ok((await width(tiny)) >= 4, `One of ten thousand: ${await width(tiny)}`);
  await tiny.evaluate((el) => el.style.setProperty("--jsy-tally-part", 0));
  assert.equal(await width(tiny), 0);
  await large.evaluate((el) => el.style.setProperty("--jsy-tally-part", 18));
  await tiny.evaluate((el) => el.style.setProperty("--jsy-tally-part", 1));
  for (const part of [large, tiny])
    await part.evaluate((el) => el.style.removeProperty("transition"));
  // The words use the colours of the bar.
  const tone = (locator, pseudo) =>
    locator.evaluate((el, name) => getComputedStyle(el, name).backgroundColor, pseudo);
  const word = root.getByRole("listitem").filter({ hasText: "18 accepted" });
  assert.equal(await tone(word, "::before"), await tone(parts.first()));
  assert.equal(await parts.last().evaluate((el) => el.style.length), 1);
  await root.evaluate((el) => {
    el.dataset.jsyScale = "200";
    el.style.inlineSize = "18rem";
  });
  assert.ok(await root.evaluate((el) => el.scrollWidth <= el.clientWidth));

  await page.goto(`${origin}/small-text.html`);
  const button = stage(page, "A key on a button").getByRole("button", { name: "Accept" });
  assert.equal(await button.getAttribute("aria-keyshortcuts"), "A");
  const [ink, label] = await Promise.all(
    [button.locator("kbd"), button].map((el) =>
      el.evaluate((node) => getComputedStyle(node).color),
    ),
  );
  assert.equal(ink, label);
}
