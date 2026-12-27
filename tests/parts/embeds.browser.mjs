import assert from "node:assert/strict";
import { focused, fonts, until } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.setViewportSize({ width: 1280, height: 900 });
  const asked = [];
  const listen = (request) => {
    if (request.url().includes("frame-player")) asked.push(request.url());
  };
  page.on("request", listen);
  await page.goto(`${origin}/embeds.html`);
  await fonts(page);
  const embed = page.locator("#sample .jsy-embed");
  const poster = embed.locator(".jsy-poster");
  const player = embed.locator("iframe");
  await poster.scrollIntoViewIfNeeded();
  assert.deepEqual(asked, [], "The other site heard something before the press");
  await embed.locator(".jsy-state__message").first().waitFor({ state: "hidden" });
  if (!scripts) {
    assert.match(await poster.getAttribute("href"), /frame-player/);
    await page.locator("#sample select").waitFor({ state: "hidden" });
    page.off("request", listen);
    return;
  }
  await poster.press("Space");
  assert.equal(await embed.getAttribute("data-jsy-state"), "loading");
  assert.ok(await embed.locator(".jsy-embed__wait").isVisible());
  await until(() =>
    page.evaluate(
      () => document.querySelector("#sample .jsy-embed").dataset.jsyState === "playing",
    ),
  );
  assert.ok(asked.length > 0);
  await player.waitFor();
  assert.match(await player.getAttribute("title"), /First light/);
  assert.equal(await page.evaluate(() => document.activeElement.localName), "iframe");

  const select = page.locator("#sample select");
  for (const [state, words] of [
    ["blocked", "The player did not start"],
    ["missing", "This film is no longer available"],
  ]) {
    await select.selectOption(state);
    assert.equal(await player.count(), 0);
    await poster.waitFor({ state: "hidden" });
    assert.equal(await embed.locator(".jsy-state__message:visible").count(), 1);
    await embed.getByRole("heading", { name: words }).waitFor();
  }
  await select.selectOption("poster");
  assert.ok(await poster.isVisible());
  // A stored consent loads the player and leaves the focus alone.
  const always = embed.getByRole("checkbox");
  await always.check();
  await until(() =>
    page.evaluate(
      () => document.querySelector("#sample .jsy-embed").dataset.jsyState === "playing",
    ),
  );
  await focused(always);
  assert.match(await player.getAttribute("src"), /start=later/);
  await always.uncheck();
  assert.equal(await player.count(), 0);

  // A message has room on a phone with large text.
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(`${origin}/embeds.html?scale=200`);
  await select.selectOption("blocked");
  assert.ok(
    await embed.evaluate((el) => {
      const frame = el.querySelector(".jsy-embed__frame").getBoundingClientRect();
      const words = el.querySelector(".jsy-state__message").getBoundingClientRect();
      return words.bottom <= frame.bottom + 1 && words.right <= frame.right + 1;
    }),
  );
  page.off("request", listen);
}
