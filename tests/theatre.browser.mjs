import assert from "node:assert/strict";
import { focused, until } from "./still.mjs";
import { toggle } from "./video.browser.mjs";

export async function verifyTheatre(page, origin, scripts) {
  const size = page.viewportSize();
  await page.setViewportSize({ width: 1400, height: 940 });
  const route = `${origin}/theatre.html`;
  await page.goto(route);
  const el = (selector) => page.locator(selector);
  const click = (id) => el(`#${id}`).click();
  const video = el("#cinema video");
  const opener = el("#watch-south-quay-13");
  const poster = el('[data-film="south-quay"] .jsy-poster');
  const chapters = el("#cinema-chapters");
  const queue = el("#cinema-queue");
  const query = el("#film-query");
  const search = async (term) => {
    await query.fill(term);
    await query.press("Enter");
  };
  const ready = (at, paused = false) =>
    until(
      () =>
        page.evaluate(() => {
          const v = document.querySelector("#cinema video");
          return (
            v && { state: v.readyState, seeking: v.seeking, at: v.currentTime, paused: v.paused }
          );
        }),
      (seen) => seen?.state >= 2 && !seen.seeking && seen.at >= at - 0.05 && seen.paused === paused,
      `The film never stood ready at ${at}`,
    );
  const close = async () => {
    await page.keyboard.press("Escape");
    await video.waitFor({ state: "detached" });
  };
  const seek = async (at) => {
    await video.evaluate((v, time) => {
      v.pause();
      v.currentTime = time;
    }, at);
    await ready(at, true);
  };
  assert.equal(await el("#film-shelf .jsy-poster").count(), 3);
  assert.equal(await el("video").count(), 0);
  assert.equal(await el("#film-search").isVisible(), scripts);
  if (!scripts) {
    await poster.click();
    await page.waitForURL("**/south-quay.html*#film-south-quay");
    assert.ok(await el("video:target").isVisible());
    await page.setViewportSize(size);
    return;
  }
  await el('[data-film="south-quay"] [data-page]').click();
  await page.waitForURL("**/south-quay.html*");
  assert.ok(await el("video").evaluate((v) => v.paused));
  await page.goto(route);
  const source = await el(".source code").textContent();
  await search("zzz");
  assert.equal(await el("[data-film]:visible").count(), 0);
  await search("crest");
  assert.equal(await el("[data-film]:visible").count(), 3);
  await el("#film-practice summary").click();
  await click("film-missing");
  assert.ok(await poster.locator("img").isHidden());
  await el("#film-hold").check();
  await search("north");
  await el('[data-film="south-quay"] summary').click();
  await opener.press("Enter");
  await ready(13);
  await video.evaluate((v) => v.pause());
  assert.equal(await el("#cinema-filter").innerText(), "“crest”");
  assert.equal(await el("#cinema-position").innerText(), "2 of 3");
  assert.equal(await chapters.locator("[aria-current]").getAttribute("data-at"), "13");
  // Firefox has no property for playsinline, so the attribute is asked.
  assert.ok(
    await video.evaluate(
      (v) => v.textTracks.length === 1 && v.controls && v.hasAttribute("playsinline"),
    ),
  );
  const original = await video.elementHandle();
  await click("cinema-size");
  await page.setViewportSize({ width: 390, height: 844 });
  await click("cinema-size");
  await page.setViewportSize({ width: 1360, height: 940 });
  await el("#cinema .jsy-dialog__body > div > div > details summary").click();
  await click("cinema-art");
  assert.ok(await poster.locator("img").evaluate((img) => !img.hidden));
  await el("#cinema-delay").check();
  await click("cinema-later");
  await el("#cinema-later").filter({ hasText: "Retry" }).waitFor();
  await click("cinema-earlier");
  await el('[data-id="north-basin"]').waitFor();
  await click("cinema-later");
  await el('[data-id="outer-pier"]').waitFor();
  assert.deepEqual(
    await queue.locator("button").evaluateAll((buttons) => buttons.map((b) => b.dataset.id)),
    ["north-basin", "south-quay", "outer-pier"],
  );
  assert.equal(await queue.locator("[aria-current]").getAttribute("data-id"), "south-quay");
  assert.ok(await original.evaluate((v) => v.isConnected && v.paused && v.currentTime >= 13));
  // An extended list should scroll independently beside the player.
  await page.setViewportSize({ width: 1360, height: 690 });
  const movement = await el("#cinema .jsy-playlist__queue").evaluate((list) => {
    const film = document.querySelector("#cinema video");
    const top = film.getBoundingClientRect().top;
    list.scrollTop = list.scrollHeight;
    return { scrolled: list.scrollTop > 0, playerShift: film.getBoundingClientRect().top - top };
  });
  assert.deepEqual(movement, { scrolled: true, playerShift: 0 });
  await page.setViewportSize({ width: 1360, height: 940 });
  await seek(4);
  await chapters.locator('[data-at="4"][aria-current]').waitFor();
  await click("cinema-locate");
  await focused(chapters.locator("[aria-current]"));
  await page.evaluate(() => {
    location.hash = "film-shelf";
  });
  assert.ok(
    await original.evaluate((v) => v.isConnected && v.paused && Math.abs(v.currentTime - 4) < 0.05),
  );
  await el('[data-id="outer-pier"]').click();
  await ready(0);
  assert.equal(await el("#cinema-title").innerText(), "Outer pier");
  assert.ok(await chapters.isHidden());
  assert.match(await el("#cinema-page").getAttribute("href"), /outer-pier\.html/);
  await original.evaluate((v) => v.dispatchEvent(new Event("error")));
  assert.ok(await el("#cinema [data-failure]").isHidden());
  await seek(7);
  await el("#cinema .jsy-video summary").click();
  assert.equal(await el("#cinema .jsy-video__cue:visible").count(), 4);
  await click("cinema-interrupt");
  const retry = el("#cinema [data-retry]");
  await retry.filter({ hasText: "0:07" }).waitFor();
  await retry.click();
  await ready(7);
  await video.evaluate((v) => v.pause());
  await click("cinema-replay");
  await ready(0);
  assert.ok(await video.evaluate((v) => v.currentTime < 5));
  await close();
  await focused(opener);
  assert.equal(await query.inputValue(), "north");
  await click("film-cancel");
  assert.equal(await query.inputValue(), "crest");
  assert.ok(await el('[data-film="south-quay"] details').evaluate((el) => el.open));
  await el("#film-length").selectOption("12");
  await search("");
  await el('[data-film="north-basin"] .jsy-poster').press("Enter");
  await ready(0);
  assert.ok(await el("#cinema-earlier").isDisabled());
  assert.ok(await el("#cinema-later").isDisabled());
  await close();
  await click("film-clear");
  const caption = el("figcaption [data-watch]");
  // A denied start can settle before the initial seek. Keep the remedy visible.
  await page.evaluate(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = () => {
      HTMLMediaElement.prototype.play = play;
      return Promise.reject(new DOMException("Playback blocked", "NotAllowedError"));
    };
  });
  await caption.press("Enter");
  await ready(13, true);
  assert.match(await el("#cinema .jsy-video__state").innerText(), /Use Play/);
  await toggle(video);
  await ready(13);
  await video.evaluate((v) => v.querySelector("track").dispatchEvent(new Event("error")));
  assert.ok(await el("#cinema [data-caption-error]").isVisible());
  assert.ok(await el("#cinema [data-failure]").isHidden());
  await click("cinema-close");
  await video.waitFor({ state: "detached" });
  await focused(caption);
  assert.equal(await el(".source code").textContent(), source);
  await page.goto(`${route}#watch-south-quay-16`);
  assert.equal(await video.count(), 0);
  assert.match(await el("#film-message").innerText(), /unavailable/);
  await page.goto(`${origin}/article.html`);
  await el('#sample a[href*="theatre.html"]').click();
  await ready(13, true);
  assert.equal(await video.count(), 1);
  await close();
  await page.setViewportSize(size);
}
