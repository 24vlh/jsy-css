import assert from "node:assert/strict";
import { launch, plays } from "./browser.mjs";

// A long page has to stay quick. One changed word or one chosen row among 2,000 may style that row again and what
// depends on it, never the whole page. The browser itself says how many elements it styled. That number is the same
// on every computer, while a time is not.

const rows = 2000;
// Every part that asks about its neighbours or its content stands around the list, because one of them is enough
// to make a browser style the whole page again.
const around = [
  "shells",
  "frame-long-page",
  "articles",
  "scene",
  "account",
  "icons",
  "consent",
  "inspection",
  "example-charts",
  "days",
  "document",
  "course",
  "choice-table",
  "calendar",
  "filters",
  "uploads",
  "quantities",
  "membership",
  "developer",
  "example-comments",
  "route",
  "guided-forms",
  "capacity",
  "example-publishing",
  "notifications",
];
const lists = {
  tiles: ["example-media-library", ".jsy-tiles"],
  records: ["example-publishing", ".jsy-record-list__rows"],
  table: ["example-table-selection", ".jsy-table > tbody"],
  log: ["example-live-logs", ".jsy-log"],
  timeline: ["example-history", ".jsy-timeline"],
  comments: ["example-comments", ".jsy-comments__list"],
  activity: ["example-activity-log", ".jsy-activity__list"],
};

async function compose(page, origin, name) {
  await page.goto(`${origin}/example-days.html`);
  await page.evaluate(
    async ({ around, from, list, rows }) => {
      const read = async (file) => {
        const text = await (await fetch(`./${file}.html`)).text();
        const part = new DOMParser().parseFromString(text, "text/html");
        for (const el of part.querySelectorAll("script, iframe, video, img, [autofocus]"))
          el.remove();
        for (const el of part.querySelectorAll("[id], [style*='view-transition-name']")) {
          el.removeAttribute("id");
          el.style.viewTransitionName = "";
        }
        return part;
      };
      const parts = await Promise.all(around.map(read));
      const long = (await read(from)).querySelector(list);
      const some = [...long.children].filter((row) => !row.hidden);
      for (const el of long.querySelectorAll("[hidden]")) el.hidden = false;
      long.replaceChildren(
        ...Array.from({ length: rows }, (_, at) => some[at % some.length].cloneNode(true)),
      );
      const place =
        long.closest(".jsy-table-scroll, .jsy-record-list, .jsy-activity, .jsy-comments") ?? long;
      place.dataset.long = "";
      long.dataset.rows = "";
      const every = () => parts.flatMap((part) => [...part.body.cloneNode(true).children]);
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "./all.css";
      const ready = new Promise((done) => link.addEventListener("load", done));
      for (const old of document.querySelectorAll("link[rel=stylesheet], script")) old.remove();
      document.head.append(link);
      await ready;
      // A part that measures itself gets the styles of its content during layout, and the browser leaves those out
      // of its count. So no part measures itself here. Which rules a change reaches stays the same.
      const whole = document.createElement("style");
      whole.textContent = "* { container-type: normal !important }";
      document.head.append(whole);
      document.body.className = "jsy";
      const main = document.createElement("main");
      main.append(place);
      document.body.replaceChildren(...every(), main, ...every());
      main.scrollIntoView();
    },
    { around, from: lists[name][0], list: lists[name][1], rows },
  );
}

// What happens to one row in the middle, and how many elements it is about: the row itself, or its neighbours too.
export const changes = {
  word: (row) => {
    const words = document.createTreeWalker(row, NodeFilter.SHOW_TEXT, (text) =>
      text.data.trim() && !text.parentElement.childElementCount
        ? NodeFilter.FILTER_ACCEPT
        : NodeFilter.FILTER_SKIP,
    );
    words.nextNode().parentElement.textContent = "Another word";
  },
  choice: (row) => {
    const box = row.querySelector("input[type=checkbox]");
    if (box) box.click();
    else (row.querySelector("a") ?? row).setAttribute("aria-current", "true");
  },
  hidden: (row) => {
    row.hidden = true;
  },
  added: (row) => row.parentElement.append(row.cloneNode(true)),
  removed: (row) => row.remove(),
};

/** How many elements the browser styles again for one change, and how long that takes. */
export async function restyled(browser, page, change, more = []) {
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  await browser.startTracing(page, { categories: ["devtools.timeline", ...more] });
  await page.evaluate(async (source) => {
    const list = document.querySelector("[data-rows]");
    const row = list.children[Math.floor(list.children.length / 2)];
    new Function(`return (${source})`)()(row);
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  }, String(change));
  const { traceEvents } = JSON.parse(await browser.stopTracing());
  const styles = traceEvents.filter(({ name }) => name === "UpdateLayoutTree");
  assert.ok(styles.length, "The browser reports no styles");
  return {
    elements: styles.reduce((sum, { args }) => sum + (args.elementCount ?? 0), 0),
    ms: Math.round(styles.reduce((sum, { dur = 0 }) => sum + dur, 0) / 1000),
    traceEvents,
  };
}

/**
 * The limits are elements that the browser styles again. The pages of this check have 78,000 to 130,000. A word or a
 * choice needs about 400. A row that comes or goes also needs its list, because the last row looks different.
 */
const limits = { word: 1000, choice: 1000, hidden: 15000, added: 15000, removed: 20000 };

export { compose, lists };

export async function verifyLongList(page, origin, name) {
  if (!plays("how many elements a change styles again, which only Chromium says")) return;
  // Only one trace runs in a browser at a time, and it takes in every page. So this check has a browser of its own.
  await page.goto(`${origin}/example-days.html`);
  const styles = await page.evaluate(async () => (await fetch("./all.css")).text());
  const browser = await launch();
  try {
    const long = await browser.newPage({
      viewport: { width: 1366, height: 900 },
      reducedMotion: "reduce",
    });
    await long.route("**/all.css", (route) =>
      route.fulfill({ contentType: "text/css", body: styles }),
    );
    await compose(long, origin, name);
    const found = {};
    for (const [what, change] of Object.entries(changes))
      found[what] = await restyled(browser, long, change);
    const line = Object.entries(found).map(([what, { elements }]) => `${what} ${elements}`);
    console.log(`${name}, ${rows} rows, elements styled again: ${line.join(", ")}`);
    const over = Object.keys(limits).filter((what) => found[what].elements > limits[what]);
    assert.deepEqual(over, [], `${name}: a change styles too much again: ${line.join(", ")}`);
  } finally {
    await browser.close();
  }
}
