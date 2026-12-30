import assert from "node:assert/strict";
import { fonts, until } from "./still.mjs";

// What a page sets for a header that stays above an example. The guide has one, a copy on a page of its own has none.
const HEADER = ["--jsy-document-offset", "--jsy-toolbar-offset", "--jsy-sticky-offset"];

// Compare the same widths so container queries have the same inputs. `like` is the presentation that this one is
// compared with. The copy then makes room for the same header.
export async function presentation(page, width, root = page.locator("#sample"), like = null) {
  // In Firefox a page without scripts keeps no promise, so only a page with scripts is asked for one.
  const scripts = await root.evaluate(() => matchMedia("(scripting: enabled)").matches);
  if (like)
    await root.evaluate((el, rooms) => {
      const parts = [el, ...el.querySelectorAll("*")];
      for (const [i, name, value] of rooms) parts[i]?.style.setProperty(name, value);
    }, like.rooms);
  if (width) {
    // Let responsive controls update at the measured width before comparing.
    const carousel = await root.evaluate((el, size) => {
      el.style.inlineSize = size;
      return Boolean(el.querySelector(".jsy-carousel"));
    }, width);
    if (carousel && scripts)
      await root.evaluate(
        (el) =>
          new Promise((resolve) => {
            const observer = new ResizeObserver(() => {
              observer.disconnect();
              resolve();
            });
            observer.observe(el);
          }),
      );
  }
  // Files leave once somebody sees them, and then change by themselves. Compare them when all have arrived.
  const files = root.locator("[data-uploads]:has([data-all]:not([hidden])) .jsy-upload-list");
  if (await files.count()) {
    await files.first().scrollIntoViewIfNeeded();
    await files
      .locator('[data-jsy-state="waiting"], [data-jsy-state="sending"]')
      .first()
      .waitFor({ state: "detached", timeout: 30_000 });
  }
  // Everything has arrived and rests. What turns for ever stands at its beginning.
  const images = root.locator("img");
  await images.evaluateAll((all) => {
    for (const image of all) image.loading = "eager";
  });
  await until(
    () => images.evaluateAll((all) => all.filter((image) => !image.complete).length),
    0,
    "A picture never arrives",
  );
  // A script answers in a later drawing: the contents of a document opens for the new width, a message makes room
  // for a bar that arrived. That begins the next movement, so end them until a drawing brings no new one.
  await until(
    async () => {
      if (scripts)
        await root.evaluate(
          () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
        );
      return root.evaluate((el) => {
        let ended = 0;
        for (const move of el.getAnimations({ subtree: true })) {
          if (!(move.timeline instanceof DocumentTimeline)) continue;
          if (Number.isFinite(move.effect.getComputedTiming().endTime)) {
            if (move.playState === "finished") continue;
            move.finish();
          } else {
            if (move.playState === "paused" && move.currentTime === 0) continue;
            move.pause();
            move.currentTime = 0;
          }
          ended++;
        }
        return ended;
      });
    },
    0,
    "Something never rests",
  );
  // What a script showed may bring a character from a font file that nobody needed before, such as an arrow.
  await fonts(root.page());
  // Everything that the browser computes, for each element and for what is drawn before and after it.
  return root.evaluate((root, header) => {
    // Not the variables of the stylesheets. What they do shows in the properties. Not the distance to the
    // window or a name that a script gives. The place inside the example is measured instead.
    const apart =
      /^(--|inset|top$|right$|bottom$|left$|scroll-margin|anchor-name|position-anchor|transform-origin|perspective-origin)/;
    const keys = [...getComputedStyle(root)].filter((key) => !apart.test(key));
    const all = [root, ...root.querySelectorAll("*")];
    // A part away from the window is not drawn yet and only guesses its height. The guide and a page of its own
    // have other parts near the window, so both draw everything while they are measured.
    const later = all
      .filter((el) => getComputedStyle(el).contentVisibility === "auto")
      .map((el) => [el, el.getAttribute("style")]);
    for (const [el] of later) el.style.setProperty("content-visibility", "visible", "important");
    const sizes = /size$|width$|height$|^grid-template/;
    // A part that stays in view moves with the window. Its place inside the example is where it stands without.
    const places = new Map();
    const holding = all
      .filter((el) => getComputedStyle(el).position === "sticky")
      .map((el) => [el, el.getAttribute("style")]);
    for (const [el] of holding)
      for (const [name, value] of [
        ["transition", "none"],
        ["position", "relative"],
        ["inset", "auto"],
      ])
        el.style.setProperty(name, value, "important");
    const start = root.getBoundingClientRect();
    for (const el of all) {
      const { x, y } = el.getBoundingClientRect();
      // What a drawing only defines, such as a mask, stands nowhere.
      const stands = el.checkVisibility() && el.getClientRects().length;
      places.set(el, stands ? `${x - start.x}px ${y - start.y}px` : "");
    }
    const giveBack = (list) => {
      for (const [el, before] of list)
        if (before === null) el.removeAttribute("style");
        else el.setAttribute("style", before);
    };
    giveBack(holding);
    const waiting = new Set(later.map(([el]) => el));
    const parts = all.flatMap((el, i) =>
      [null, "::before", "::after"].flatMap((part) => {
        const css = getComputedStyle(el, part);
        if (part && css.content === "none") return [];
        // A closed part gets its sizes when it opens.
        const open = el.checkVisibility();
        const values = keys.map((key) =>
          open || !sizes.test(key) ? css.getPropertyValue(key) : "",
        );
        values.push(places.get(el), waiting.has(el) ? "drawn when it comes near" : "");
        return [{ name: `${el.localName}${part ?? ""} ${i}`, values }];
      }),
    );
    giveBack(later);
    const rooms = all.flatMap((el, i) =>
      header
        .map((name) => [i, name, getComputedStyle(el).getPropertyValue(name)])
        .filter(([, , value]) => value),
    );
    return { keys: [...keys, "place", "drawing"], parts, rooms };
  }, HEADER);
}

// A browser rounds lengths to a part of a pixel.
const number = /-?\d+(?:\.\d+)?/g;
function equal(one, other) {
  if (one === other) return true;
  if (one.replaceAll(number, "#") !== other?.replaceAll(number, "#")) return false;
  const values = other.match(number);
  return one.match(number).every((value, i) => Math.abs(value - values[i]) < 0.1);
}

/** Two presentations are the same, or this says where they differ. */
export function samePresentation(seen, wanted, words) {
  const { keys } = wanted;
  const faults = wanted.parts.flatMap(({ name, values }, i) => {
    const now = seen.parts[i];
    if (now?.name !== name) return [`${name} became ${now?.name}`];
    return keys.flatMap((key, k) =>
      equal(values[k], now.values[k])
        ? []
        : [`${name}: ${key} ${values[k]} became ${now.values[k]}`],
    );
  });
  if (seen.parts.length !== wanted.parts.length)
    faults.unshift(`${wanted.parts.length} parts became ${seen.parts.length}`);
  assert.equal(
    faults.length,
    0,
    `${words}, ${faults.length} times\n${faults.slice(0, 12).join("\n")}`,
  );
}
