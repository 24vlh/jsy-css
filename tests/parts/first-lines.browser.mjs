import assert from "node:assert/strict";
import { each } from "../still.mjs";

// Where the first letters of a part stand. An empty box beside them has its lower edge there.
const line = (locator) =>
  locator.evaluate((el) => {
    const text = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, (node) =>
      node.data.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP,
    );
    const node = text.nextNode();
    const holder = document.createElement("span");
    const box = document.createElement("span");
    box.style.cssText = "display:inline-block;inline-size:0;block-size:0";
    node.replaceWith(holder);
    holder.append(box, node);
    const { bottom } = box.getBoundingClientRect();
    holder.replaceWith(node);
    return bottom;
  });
const near = (a, b, about, room = 1) =>
  assert.ok(Math.abs(a - b) <= room, `${about}: ${a.toFixed(1)} and ${b.toFixed(1)}`);

const icon = '<svg class="jsy-icon" viewBox="0 0 24 24"><path d="M4 4h16v16H4z"/></svg>';
const firstParts = {
  words: "<span>Connect the recorder</span>",
  "small words": "<small>Connect the recorder</small>",
  "a large heading": "<h1>Connect the recorder</h1>",
  "a heading with space above it":
    '<div class="jsy-stack"><h3 class="jsy-developer__subtitle">Connect the recorder</h3><p>It takes a minute.</p></div>',
  "a card": '<section class="jsy-card"><h3>Connect the recorder</h3></section>',
  "a listing":
    '<figure class="jsy-code"><figcaption class="jsy-code__header"><strong>Connect</strong></figcaption><pre class="jsy-code__source"><code>gauge</code></pre></figure>',
  "a message":
    '<div class="jsy-notice jsy-notice--row"><div class="jsy-notice__content"><strong class="jsy-notice__title">Connect</strong></div></div>',
};

// The styles alone decide this, so it says nothing new about a page without scripts.
export default async function (page, origin, scripts = true) {
  if (!scripts) return;
  await page.goto(`${origin}/example-choices.html`);
  await page.addStyleTag({ url: `${origin}/all.css` });
  const sample = page.locator("#sample");

  // Cards in a row begin at the same height, however much each one says.
  const cards = sample.locator(".jsy-choice--card");
  const heights = await cards.evaluateAll((all) => all.map((el) => el.offsetHeight));
  assert.equal(new Set(heights).size, 1, "The cards fill their row");
  const lines = [];
  for (const card of await each(cards)) lines.push(await line(card));
  for (const place of lines) near(place, lines[0], "Cards in a row");

  // The same holds for every part that stretches in a row.
  for (const [part, short, long] of [
    [
      "choices",
      '<label class="jsy-choice"><input type="radio" class="jsy-radio"><span>Daily</span></label>',
      '<label class="jsy-choice"><input type="radio" class="jsy-radio"><span>Weekly<small>On Monday</small><small>By email</small></span></label>',
    ],
    [
      "switches",
      '<label class="jsy-switch"><input type="checkbox" role="switch"><span>Sound</span></label>',
      '<label class="jsy-switch"><input type="checkbox" role="switch"><span>Light<br>In the evening<br>Until midnight</span></label>',
    ],
    [
      "entries of an overview",
      '<ul class="jsy-overview"><li><span><span class="jsy-overview__label">Tide</span></span></li></ul>',
      '<ul class="jsy-overview"><li><span><span class="jsy-overview__label">Wind<small>From the west</small><small>Falling</small></span></span></li></ul>',
    ],
    [
      "entries of a directory",
      '<ul class="jsy-page-directory__list"><li><a class="jsy-page-directory__link" href="#a"><span>Tide</span></a></li></ul>',
      '<ul class="jsy-page-directory__list"><li><a class="jsy-page-directory__link" href="#b"><span>Wind<small class="jsy-page-directory__summary">From the west</small></span></a></li></ul>',
    ],
  ]) {
    await sample.evaluate((el, html) => {
      el.innerHTML = `<div class="jsy-grid" style="--jsy-column-min:10em">${html}</div>`;
    }, short + long);
    const [first, second] = await sample.locator(".jsy-grid > *").all();
    near(await line(first), await line(second), `Two ${part} in a row`);
    const target = first.locator(
      "xpath=descendant-or-self::*[self::label or self::span or self::a][1]",
    );
    assert.ok((await target.boundingBox()).height >= 36, `Room to press for ${part}`);
  }

  // The icons of a navigation stand level, however many lines a label takes.
  for (const kind of ["rail", "bottom"]) {
    await sample.evaluate(
      (el, [name, sign]) => {
        el.innerHTML = `<div style="inline-size:15rem"><nav class="jsy-navigation jsy-navigation--${name}" aria-label="Reports">
          <a class="jsy-navigation__item" href="#a">${sign}Trend</a><a class="jsy-navigation__item" href="#b">${sign}Report<br>desk</a></nav></div>`;
      },
      [kind, icon],
    );
    const [one, two] = await sample.locator(".jsy-navigation__item").all();
    const [short, long] = [await one.boundingBox(), await two.boundingBox()];
    assert.equal(short.y, long.y, `Pages side by side in ${kind}`);
    assert.equal(short.height, long.height, `Pages as high as their row in ${kind}`);
    const signs = await sample
      .locator(".jsy-icon")
      .evaluateAll((all) => all.map((el) => el.getBoundingClientRect().top));
    near(signs[0], signs[1], `The icons of a navigation, ${kind}`);
  }

  // One line stands in the middle of its row, beside its control.
  await sample.evaluate((el) => {
    el.innerHTML =
      '<label class="jsy-choice"><input type="checkbox" class="jsy-checkbox"><span>Charts</span></label>';
  });
  const { y, height } = await sample.locator("label").boundingBox();
  const words = await sample.locator("label > span").boundingBox();
  near(words.y + words.height / 2, y + height / 2, "The only line");

  // A number shares its line with whatever comes first in a step, and so does a sign.
  for (const [name, html] of Object.entries(firstParts))
    for (const scale of [100, 200]) {
      await sample.evaluate(
        (el, [content, sign, size]) => {
          el.dataset.jsyScale = size;
          el.innerHTML = `<ol class="jsy-steps jsy-steps--list">
            <li><span class="jsy-steps__number">1</span>${content}</li><li>${sign}${content}</li></ol>`;
        },
        [html, icon, scale],
      );
      const [numbered, signed] = await sample.locator("ol > li").all();
      const place = await line(numbered.locator("> :last-child"));
      near(await line(numbered.locator(".jsy-steps__number")), place, `A number and ${name}`);
      const picture = await signed.locator("> .jsy-icon").boundingBox();
      const below = picture.y + picture.height - (await line(signed.locator("> :last-child")));
      near(below, (4 * scale) / 100, `A sign and ${name} at ${scale}`);
    }

  // A state that takes several lines, or more height than it needs, keeps its sign at the first line.
  await sample.evaluate((el, sign) => {
    el.dataset.jsyScale = 100;
    el.innerHTML = `<p class="jsy-status jsy-status--positive" style="inline-size:9em;block-size:8rem">${sign}<span>Every reading of the night has arrived</span></p>`;
  }, icon);
  const state = await sample.locator(".jsy-status > .jsy-icon").boundingBox();
  const says = await line(sample.locator(".jsy-status > span"));
  near(state.y + state.height - says, 3.5, "The sign of a state");

  // The sign of a message stands beside its title, also when the title is a heading.
  await sample.evaluate((el, sign) => {
    el.dataset.jsyScale = 100;
    el.innerHTML = `<div class="jsy-notice">${sign}<div class="jsy-notice__content"><h2 class="jsy-notice__title">The archive is full</h2></div></div>`;
  }, icon);
  const picture = await sample.locator(".jsy-notice > .jsy-icon").boundingBox();
  const title = await line(sample.locator("h2"));
  near(picture.y + picture.height - title, 4, "The sign of a message");

  // Signs beside words grow with them.
  for (const scale of [100, 200]) {
    const sizes = await sample.evaluate((el, size) => {
      el.dataset.jsyScale = size;
      el.innerHTML = `<div class="jsy-notice"><div class="jsy-notice__content">The archive is full</div></div>
        <p class="jsy-cluster"><span class="jsy-spinner"></span>Looking for recorders</p>`;
      const width = (part, pseudo) => Number.parseFloat(getComputedStyle(part, pseudo).inlineSize);
      return [
        width(el.querySelector(".jsy-notice"), "::before"),
        width(el.querySelector(".jsy-spinner")),
      ];
    }, scale);
    assert.deepEqual(sizes, [(20 * scale) / 100, (18 * scale) / 100], `Signs at ${scale} percent`);
  }
}
