import assert from "node:assert/strict";
import { isWebKit } from "./browser.mjs";
import { each, until } from "./still.mjs";

/**
 * Starts a film or stops it, as the space bar does. WebKit on Linux knows no space bar here, so there a press of the
 * pointer does it. Its controls are a script of its own and rest while scripts are off. Both on a bare page too.
 */
export async function toggle(video, scripts = true) {
  if (!isWebKit) return video.press("Space");
  if (scripts) await video.click();
  else await video.evaluate((v) => (v.paused ? v.play() : v.pause()));
  // A press takes the focus away there, and the space bar would leave it on the film.
  await video.focus();
}

async function playback(page, id, scripts = true) {
  const video = page.locator(`#${id}`);
  // Firefox has no property for playsinline, so the attribute is asked.
  assert.ok(
    await video.evaluate(
      (v) => v.controls && v.hasAttribute("playsinline") && v.paused && !v.autoplay,
    ),
  );
  await toggle(video, scripts);
  // It shows captions only to somebody who has asked the system for them, whatever the page prefers. So ask for them.
  if (isWebKit)
    await video.evaluate((v) => {
      v.textTracks[0].mode = "showing";
    });
  await until(
    () =>
      video.evaluate((v) => ({
        plays: !v.paused && v.currentTime > 0.1 && v.videoWidth > 0,
        captions: Boolean(v.textTracks[0].activeCues?.length),
      })),
    { plays: true, captions: true },
    `Playback with captions for ${id}`,
  );
  await toggle(video, scripts);
  assert.ok(await video.evaluate((v) => v.paused));
}

async function cues(page, lesson) {
  const video = lesson.locator("video");
  const id = await video.getAttribute("id");
  await lesson.locator("summary").click();
  const buttons = lesson.locator("button.jsy-video__time");
  await until(() =>
    page.evaluate((id) => document.getElementById(id).textTracks[0].cues?.length, id),
  );
  assert.equal(await buttons.count(), await video.evaluate((v) => v.textTracks[0].cues.length));
  for (const button of await each(buttons)) {
    const start = Number(await button.locator("time").getAttribute("data-at"));
    const text = await button.evaluate((el) => el.nextElementSibling.textContent);
    await button.click();
    await until(() =>
      page.evaluate(
        ({ id, start, text }) => {
          const v = document.getElementById(id);
          const active = v.textTracks[0].activeCues;
          return (
            !v.seeking &&
            Math.abs(v.currentTime - start) < 0.01 &&
            active?.length === 1 &&
            active[0].text === text
          );
        },
        { id, start, text },
      ),
    );
    assert.ok(await video.evaluate((v) => v.paused && v.matches(":focus")));
  }
}

async function switchPlayers(page) {
  const native = page.locator("#film-south-quay");
  const lesson = page.locator("#film-north-basin");
  const position = (player) => player.evaluate((v) => v.currentTime);
  const start = async (player) => {
    // Recovery leaves the lesson partway through. Space can return before play is dispatched.
    const attempt = await player.evaluateHandle((video) => {
      const state = { video, from: video.currentTime, started: false };
      video.addEventListener(
        "play",
        () => {
          state.started = true;
        },
        { once: true },
      );
      return state;
    });
    try {
      await toggle(player);
      await until(() =>
        page.evaluate(
          ({ video, from, started }) => started && !video.paused && video.currentTime > from + 0.1,
          attempt,
        ),
      );
      assert.ok(await player.evaluate((v) => v.matches(":focus")));
    } finally {
      await attempt.dispose();
    }
  };

  await start(native);
  await start(lesson);
  assert.ok(await native.evaluate((v) => v.paused));
  const held = await position(native);
  assert.ok(held > 0.1);
  await start(native);
  assert.ok(await lesson.evaluate((v) => v.paused));
  const second = await position(lesson);
  assert.ok(second > 0.1);
  await start(lesson);
  assert.ok(await native.evaluate((v) => v.paused));

  // Both starts are queued before either play event fires. The last request wins.
  await toggle(lesson);
  await page.evaluate(async () => {
    const first = document.getElementById("film-south-quay");
    const last = document.getElementById("film-north-basin");
    await Promise.allSettled([first.play(), last.play()]);
  });
  assert.ok(await native.evaluate((v) => v.paused));
  assert.ok(await lesson.evaluate((v) => !v.paused));
}

async function recovery(page, origin) {
  await page.goto(`${origin}/video.html`);
  const original = await page.locator(".source code").textContent();
  const video = page.locator("#sample video");
  await page.locator("[data-interrupt]").press("Enter");
  await page.locator("[data-retry]:focus").waitFor();
  assert.ok(await video.evaluate((v) => !!v.error));
  await page.locator("#sample .jsy-video summary").click();
  assert.equal(await page.locator("#sample .jsy-video__cue:visible").count(), 4);
  assert.equal(await page.locator(".jsy-video__time:disabled").count(), 4);
  await page.locator("[data-retry]").click();
  await until(() =>
    page.evaluate(() => {
      const video = document.querySelector("#sample video");
      return !video.error && video.paused && video.readyState >= 2 && video.matches(":focus");
    }),
  );
  assert.equal(await page.locator(".jsy-video__time:disabled").count(), 0);
  assert.ok(await page.locator("[data-failure]").isHidden());
  await playback(page, "film-north-basin");
  assert.equal(await page.locator(".source code").textContent(), original);
}

export async function verifyVideo(page, origin, enhanced) {
  await page.goto(`${origin}/playlist.html`);
  const links = page.locator(".jsy-playlist__entry");
  const lessons = page.locator(".jsy-video");
  assert.equal(await links.count(), 3);
  assert.equal(await page.locator("video:visible").count(), enhanced ? 1 : 3);
  assert.equal(await page.locator("[data-forward]").isVisible(), enhanced);
  if (!enhanced) {
    await links.nth(1).click();
    assert.equal(await page.locator(":target").getAttribute("id"), "film-south-quay");
    await playback(page, "film-south-quay", false);
    await lessons.nth(1).locator("summary").click();
    assert.equal(await lessons.nth(1).locator("time[data-at]:visible").count(), 5);
    return;
  }
  assert.equal(await page.locator("[data-back]").getAttribute("aria-disabled"), "true");
  for (const [i, seconds] of [12, 16, 14].entries()) {
    if (i) await page.locator("[data-forward]").click();
    const lesson = lessons.nth(i);
    const video = lesson.locator("video");
    assert.equal(await links.nth(i).getAttribute("aria-current"), "true");
    assert.equal(await page.locator(".jsy-playlist__position").textContent(), `${i + 1} of 3`);
    await playback(page, await video.getAttribute("id"));
    assert.deepEqual(await video.evaluate((v) => [v.videoWidth, v.videoHeight, v.duration]), [
      960,
      540,
      seconds,
    ]);
    await cues(page, lesson);
  }
  assert.equal(await page.locator("[data-forward]").getAttribute("aria-disabled"), "true");
  const last = lessons.last().locator("video");
  await last.evaluate((v) => {
    v.currentTime = v.duration - 0.35;
  });
  await toggle(last);
  await until(() => page.evaluate(() => document.getElementById("film-outer-pier").ended));
  await page.locator(".jsy-video__state:visible").filter({ hasText: "Finished" }).waitFor();
  await lessons.last().getByRole("button", { name: "Seek to 0:04" }).click();
  await lessons.last().getByRole("status").filter({ hasText: "Paused" }).waitFor();
  assert.ok(await last.evaluate((v) => v.currentTime === 4 && !v.ended && v.paused));
  await page.locator("[data-back]").click();
  const second = lessons.nth(1).locator("video");
  assert.ok(await second.evaluate((v) => v.paused && v.currentTime === 13));
  await toggle(second);
  await until(() => page.evaluate(() => !document.getElementById("film-south-quay").paused));
  await links.first().click();
  assert.ok(await second.evaluate((v) => v.paused));
  await page.goBack();
  await second.waitFor();
  assert.equal(await links.nth(1).getAttribute("aria-current"), "true");

  await recovery(page, origin);
  await switchPlayers(page);
  await page.goto(`${origin}/article.html#watch`);
  await playback(page, "film-north-basin");
  await page
    .locator("#watch")
    .getByRole("link", { name: /Compare all three tide lessons/ })
    .click();
  await page.waitForURL("**/gallery.html*#lessons");
  await links.last().click();
  await page.reload();
  await last.waitFor();
  assert.equal(await links.last().getAttribute("aria-current"), "true");

  // Ordinary page navigation must leave the viewer's choice and playhead alone.
  await toggle(last);
  await until(() =>
    page.evaluate(() => document.getElementById("film-outer-pier").currentTime > 0),
  );
  for (const [hash, paused] of [
    ["prints", false],
    ["lessons", true],
  ]) {
    if (paused) {
      await last.evaluate((video) => {
        video.pause();
        video.currentTime = 6;
      });
    }
    await page.evaluate(
      (id) =>
        new Promise((resolve) => {
          window.addEventListener("hashchange", () => resolve(), { once: true });
          location.hash = id;
        }),
      hash,
    );
    assert.equal(await links.last().getAttribute("aria-current"), "true");
    assert.equal(await last.evaluate((video) => video.paused), paused);
    if (paused) assert.equal(await last.evaluate((video) => video.currentTime), 6);
  }
  await page.goBack();
  await page.waitForURL("**#prints");
  assert.equal(await links.last().getAttribute("aria-current"), "true");
  await links.nth(1).click();
  await second.waitFor();
  assert.ok(await last.evaluate((video) => video.paused && video.currentTime === 6));
}
