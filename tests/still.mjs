import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";

// No check waits for a length of time. A busy computer needs longer, and a wait that was long enough
// once hides what really happened. A check waits for the event, and says what it saw when it never comes.

/**
 * Asks until the answer is the wanted one. `wanted` is a value or a question about the answer. Asked from
 * here, so it also works on a page without scripts.
 */
export async function until(ask, wanted = Boolean, words = "It never came") {
  const patience = Number(process.env.PATIENCE) || 15_000;
  const right = typeof wanted === "function" ? wanted : (seen) => isDeepStrictEqual(seen, wanted);
  const end = performance.now() + patience;
  for (;;) {
    const seen = await ask();
    if (right(seen)) return seen;
    assert.ok(performance.now() < end, `${words}. The last answer was ${JSON.stringify(seen)}`);
    await delay(25);
  }
}

const quiet = new WeakSet();
let guarded = false;
/**
 * In Firefox a page without scripts keeps no promise, and a check that asks for one there never ends. In
 * Chromium nobody would notice it. So such a question fails at once, in every browser.
 */
export function keepsNoPromise(page) {
  quiet.add(page.context());
  if (guarded) return;
  guarded = true;
  for (const kind of [page, page.locator("html")].map(Object.getPrototypeOf))
    for (const name of ["evaluate", "evaluateAll", "evaluateHandle"].filter((n) => n in kind)) {
      const own = kind[name];
      kind[name] = function (question, ...rest) {
        const asks = /^async\b|\bPromise\b/.test(String(question));
        const context = (this.page?.() ?? this).context();
        assert.ok(
          !asks || !quiet.has(context),
          "A page without scripts keeps no promise. Use until",
        );
        return own.call(this, question, ...rest);
      };
    }
}

/**
 * The browser has drawn everything that happened until now, and once more what followed from it: an
 * observer that measured, a container that changed its size, an animation that hangs on the scroll bar.
 *
 * Also needed before a look at the place of what has the focus, and before a check that nothing has moved.
 * WebKit scrolls to it in a task of its own after the press, and a busy computer asks before that.
 */
export async function drawn(page) {
  for (let n = 0; n < 2; n++)
    await page.screenshot({ caret: "initial", clip: { x: 0, y: 0, width: 1, height: 1 } });
}

/** The pointer rests in the corner of the window. A part under it would show its hover colour in a picture. */
export async function away(page) {
  const { width, height } = page.viewportSize();
  await page.mouse.move(width - 1, height - 1);
}

/**
 * Every font that the page needs has arrived. Only the layout tells the browser which ones it needs, so ask
 * for it first. `document.fonts.ready` is a promise, and in Firefox a page without scripts keeps none.
 */
export const fonts = (page) =>
  until(
    () =>
      page.evaluate(() => {
        document.documentElement.getBoundingClientRect();
        return document.fonts.status;
      }),
    "loaded",
    "The fonts never arrive",
  );

const written = new WeakMap();
/**
 * Opens a document that a check has written, at an address of its own, as somebody opens a page that they copied.
 * Its relative files come from the folder of `from`, or from nowhere when the page was empty before.
 *
 * `setContent` of Playwright writes into the page that is open instead. Firefox once did not finish that within
 * 30 seconds on GitHub. Nobody could repeat it, so the cause is open.
 */
export async function shows(page, html, from = page.url()) {
  if (!written.has(page)) {
    const url = new URL("written.html", /^https?:/.test(from) ? from : "http://written.test").href;
    const copy = { url, html };
    written.set(page, copy);
    await page.route(url, (route) =>
      route.fulfill({ contentType: "text/html; charset=utf-8", body: copy.html }),
    );
  }
  const copy = written.get(page);
  copy.html = html;
  await page.goto(copy.url);
  await fonts(page);
}

/**
 * A page that a check opens has its fonts. The browser can say "load" before the layout has asked for them, and
 * then a check measures the font that stands in, which is wider on some computers.
 */
export function opensWhole(page) {
  for (const name of ["goto", "reload", "waitForURL"]) {
    const own = page[name].bind(page);
    page[name] = async (...said) => {
      const answer = await own(...said);
      if ((said.at(-1)?.waitUntil ?? "load") === "load") await fonts(page);
      return answer;
    };
  }
  // In WebKit Back can be done while the page before is still open. The address alone does not show it, because a
  // page can keep it for two of its states.
  for (const name of ["goBack", "goForward"]) {
    const own = page[name].bind(page);
    page[name] = async (options) => {
      const from = page.url();
      await page.evaluate(() => {
        window.left = false;
        const leaves = () => {
          window.left = true;
        };
        for (const type of ["popstate", "pagehide"]) addEventListener(type, leaves, { once: true });
      });
      const answer = await own(options);
      // A page that goes away while it is asked gives no answer.
      const stands = () => page.evaluate(() => window.left === false).catch(() => false);
      await until(
        async () => page.url() !== from || !(await stands()),
        true,
        `${name} never leaves`,
      );
      await page.waitForLoadState();
      await fonts(page);
      return answer;
    };
  }
}

/**
 * Proves that something does not happen later. `watch` takes over the clock of the page, before the page
 * starts a timer. `later` moves it on, so every timer up to then rings at once, however busy the computer is.
 */
export const watch = (page) => page.clock.install();
export const later = (page, time) => page.clock.runFor(time);

/**
 * Looks at a state that ends by itself, such as "Loading". A busy computer may look after it has ended. So the
 * clock of the page stands still from before the press until `look` has seen the state, and then goes on. A timer that
 * already runs is not held, so nothing may be under way before.
 */
export async function held(page, look) {
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 1000);
  await look();
  await page.clock.resume();
}

/** Every part that a locator finds. A list that is empty by mistake would pass every check of its parts. */
export async function each(parts) {
  const list = await parts.all();
  assert.ok(list.length, `Nothing found for ${parts}`);
  return list;
}

/** The part is there and does not show. One that is missing does not show either, so it has to be found first. */
export async function hidden(parts) {
  for (const part of await each(parts)) await part.waitFor({ state: "hidden" });
}

/** No part of the page lies beside the window. An empty page fits every window, so something has to stand on it. */
export async function fits(page, words = "") {
  const { beside, empty } = await page.evaluate(() => {
    const { scrollWidth, clientWidth } = document.documentElement;
    const part =
      document.querySelector("#sample") ?? document.querySelector("main") ?? document.body;
    const shows = (el) => el.checkVisibility() && el.getBoundingClientRect().height > 0;
    return {
      beside: scrollWidth - clientWidth,
      empty: ![...part.querySelectorAll("*")].some(shows),
    };
  });
  const where = `on ${page.url()} ${words}`.trim();
  assert.equal(empty, false, `Nothing stands ${where}`);
  assert.equal(beside, 0, `Horizontal overflow ${where}`);
}

/** The focus arrives. A menu, a dialog or a changed list often gives it a moment later. */
export const focused = (part) =>
  until(() => part.evaluate((el) => el === document.activeElement), true, `No focus on ${part}`);

/**
 * The end of every movement in a part. A click on something that still moves never lands without scripts.
 * Asked from here as well: a page without scripts never keeps a promise in Firefox. A movement that hangs on
 * the scroll bar runs with it and has no end, so only those that run with the time count. `scroll` waits for
 * the others.
 */
export const still = (part) =>
  until(
    () =>
      part.evaluate((el) =>
        el
          .getAnimations({ subtree: true })
          .filter((move) => move.timeline === el.ownerDocument.timeline)
          .every((move) => !move.pending && move.playState !== "running"),
      ),
    true,
    `${part} never rests`,
  );

/**
 * No colour or size that can be seen is on its way to another. A sign that turns for ever may go on. In a closed part
 * Firefox holds a movement back until somebody opens it, so that one does not count.
 */
export const settled = (page) =>
  until(
    () =>
      page.evaluate(() =>
        document
          .getAnimations()
          .every(
            (move) =>
              !(move instanceof CSSTransition) ||
              (!move.pending && move.playState !== "running") ||
              !move.effect.target.checkVisibility(),
          ),
      ),
    true,
    "The page never settles",
  );

/**
 * Scrolls a part with a key or the wheel and waits until it has come to rest. The browser moves softly
 * then, and a jump before the end would only shift the rest of the way.
 */
export async function scroll(part, begin) {
  const place = () => part.evaluate((el) => `${el.scrollLeft} ${el.scrollTop}`);
  const start = await place();
  await begin();
  let last = await until(place, (now) => now !== start, "Nothing scrolls");
  // At rest it stands on the same place in five drawings, one after the other.
  for (let same = 0; same < 5; ) {
    await drawn(part.page());
    const now = await place();
    same = now === last ? same + 1 : 0;
    last = now;
  }
}
