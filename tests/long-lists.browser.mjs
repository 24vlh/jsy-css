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

async function compose(page, origin, name, neighbours = around) {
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
    { around: neighbours, from: lists[name][0], list: lists[name][1], rows },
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
 * choice needs about 400. A row that comes or goes also needs its list, because the last row looks different. A row
 * that comes to a table needs only itself and the row before it.
 */
const limits = { word: 1000, choice: 1000, hidden: 15000, added: 15000, removed: 20000 };
const narrower = { table: { added: 1000 } };

export { compose, lists };

/**
 * A bar at the lower edge comes when somebody chooses the first row, and the messages make room for it. Nothing else may
 * change. The other pages of this check always have a question about consent, whose height hides this. A question of
 * that kind itself comes once in a visit and gives every control its room, so it is not asked here.
 */
const bars = [
  "jsy-selection__bar",
  "jsy-toolbar jsy-toolbar--sticky-end",
  "jsy-navigation--bottom",
];

async function arrivals(browser, page, origin) {
  await compose(page, origin, "tiles", []);
  await page.evaluate((bars) => {
    const region = '<section class="jsy-toast-region jsy-toast-region--viewport"></section>';
    const all = bars.map((bar) => `<div class="${bar}" data-bar hidden>Two chosen</div>`);
    document.body.insertAdjacentHTML("beforeend", region + all.join(""));
  }, bars);
  const found = {};
  for (const [at, bar] of bars.entries()) {
    const room = () =>
      page.evaluate(() =>
        Number.parseFloat(getComputedStyle(document.querySelector(".jsy-toast-region")).bottom),
      );
    const before = await room();
    const show = `() => { document.querySelectorAll("[data-bar]")[${at}].hidden = false; }`;
    found[bar] = (await restyled(browser, page, show)).elements;
    assert.ok((await room()) >= before + 60, `The messages make room for ${bar}`);
    await page.evaluate(() => {
      for (const el of document.querySelectorAll("[data-bar]")) el.hidden = true;
    });
  }
  return found;
}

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
    const most = { ...limits, ...narrower[name] };
    const over = Object.keys(most).filter((what) => found[what].elements > most[what]);
    assert.deepEqual(over, [], `${name}: a change styles too much again: ${line.join(", ")}`);
    if (name !== "tiles") return;
    // All of these bars stand at the lower edge of a phone.
    await long.setViewportSize({ width: 390, height: 900 });
    const came = Object.entries(await arrivals(browser, long, origin));
    const bar = came.map(([what, elements]) => `${what} ${elements}`).join(", ");
    console.log(`${name}, ${rows} rows, elements styled again when a bar comes: ${bar}`);
    for (const [what, elements] of came)
      assert.ok(elements <= limits.word, `${what} styles too much again: ${bar}`);
  } finally {
    await browser.close();
  }
}

/**
 * Eight times as many rows may take about eight times as long, in every browser. A rule that looks along all neighbours
 * made it 90 times in Firefox and 40 in WebKit, for rows of any kind and on a page without the part that the rule is
 * about. Only Chromium counts the elements, so this compares times: the shortest of four each, because another program
 * can only make one longer.
 *
 * The same page takes the rows of a table out one by one, and ticks one box among 2,000 pictures.
 */
export async function verifyManyRows(page, origin) {
  await page.goto(`${origin}/example-days.html`);
  const [[few, many], [fewLeave, manyLeave], [oneTick, allTiles]] = await page.evaluate(
    async () => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "./all.css";
      const ready = new Promise((done) => link.addEventListener("load", done));
      for (const old of document.querySelectorAll("link[rel=stylesheet], script")) old.remove();
      document.head.append(link);
      await ready;
      const main = document.createElement("main");
      document.body.className = "jsy";
      document.body.replaceChildren(main);
      const once = (rows) => {
        const list = document.createElement("div");
        main.append(list);
        list.getBoundingClientRect();
        const all = document.createDocumentFragment();
        for (let at = 0; at < rows; at++) all.append(document.createElement("div"));
        const start = performance.now();
        list.append(all);
        list.getBoundingClientRect();
        const time = performance.now() - start;
        list.remove();
        return time;
      };
      const leave = (rows) => {
        const list = document.createElement("table");
        list.className = "jsy-table";
        const body = list.createTBody();
        for (let at = 0; at < rows; at++)
          body.insertRow().innerHTML =
            '<td><input type="checkbox" class="jsy-choice__input" aria-label="Choose"></td><td>Pier</td>';
        main.append(list);
        list.getBoundingClientRect();
        const start = performance.now();
        while (body.lastElementChild) body.lastElementChild.remove();
        list.getBoundingClientRect();
        const time = performance.now() - start;
        list.remove();
        return time;
      };
      // One ticked box, and as a measure the whole list in another colour. Both on the same page and just as busy.
      const tick = (rows) => {
        const list = document.createElement("ul");
        list.className = "jsy-tiles";
        list.innerHTML = `<li class="jsy-tile">
        <a class="jsy-tile__open" href="#a"><span class="jsy-tile__name">Pier</span></a>
        <label class="jsy-tile__select"><input type="checkbox" class="jsy-checkbox" aria-label="Choose"></label>
      </li>`.repeat(rows);
        main.append(list);
        const boxes = list.querySelectorAll("input");
        const time = (work) => {
          const times = [1, 2, 3, 4].map((at) => {
            list.getBoundingClientRect();
            const start = performance.now();
            work(at);
            list.getBoundingClientRect();
            return performance.now() - start;
          });
          return Math.min(...times);
        };
        const one = time((at) => {
          boxes[at * 9].checked = true;
        });
        const all = time((at) => {
          list.style.color = at % 2 ? "blue" : "green";
        });
        list.remove();
        return [one, all];
      };
      const shortest = (work, counts, times) =>
        counts.map((rows) => Math.min(...Array.from({ length: times }, () => work(rows))));
      return [shortest(once, [1000, 8000], 4), shortest(leave, [1000, 4000], 3), tick(2000)];
    },
  );
  const line = `1,000 rows ${Math.round(few)} ms, 8,000 rows ${Math.round(many)} ms`;
  console.log(`rows that come at once: ${line}`);
  assert.ok(many < 14 * few, `More rows take far more time for each: ${line}`);
  // One rule had made Safari look through the page again for each row that left: twelve times as long for four times
  // as many rows. Without such a rule it is four times in every browser.
  const left = `1,000 rows ${Math.round(fewLeave)} ms, 4,000 rows ${Math.round(manyLeave)} ms`;
  console.log(`rows that leave one by one: ${left}`);
  assert.ok(
    manyLeave < 8 * Math.max(fewLeave, 4),
    `Rows that leave take far more time for each: ${left}`,
  );
  // A rule that counted the children of every list had made Firefox style all pictures again for each tick: twice as
  // long as another colour for the whole list.
  const ticked = `one ${Math.round(oneTick)} ms, all in another colour ${Math.round(allTiles)} ms`;
  console.log(`a tick among 2,000 pictures: ${ticked}`);
  assert.ok(oneTick < Math.max(allTiles / 2, 8), `One tick styles all pictures again: ${ticked}`);
}

/**
 * A stack in a stack in a stack costs a browser nothing worth naming. With a template for its one column, WebKit took
 * about eight times as long for each level: a second for six of them, and three for an example with 217 elements.
 */
export async function verifyNested(page, origin) {
  await page.goto(`${origin}/example-desk.html`);
  const [nested, whole] = await page.evaluate(() => {
    const best = (part) =>
      Math.min(
        ...[1, 2, 3].map((at) => {
          part.style.paddingInlineEnd = `${at}px`;
          const start = performance.now();
          part.getBoundingClientRect();
          return performance.now() - start;
        }),
      );
    const whole = best(document.body);
    const main = document.createElement("main");
    main.innerHTML = `${'<div class="jsy-stack">'.repeat(6)}<p>Some words</p>${"</div>".repeat(6)}`;
    document.body.replaceChildren(main);
    main.getBoundingClientRect();
    return [best(main), whole];
  });
  const line = `six stacks ${Math.round(nested)} ms, the report desk ${Math.round(whole)} ms`;
  console.log(`layout of nested parts: ${line}`);
  assert.ok(nested < 100 && whole < 400, `Nested parts stand still: ${line}`);
}
