import assert from "node:assert/strict";
import { away, focused } from "../still.mjs";

// Parts as products put them together. Each case once looked wrong or was hard to use.
export default async function (page, origin, scripts) {
  if (!scripts) return;
  await page.goto(`${origin}/shells.html`);
  const drawing = await page.evaluate(
    async () => (await (await fetch("./icons/core.json")).json()).search.d,
  );
  const sign = `<svg class="jsy-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${drawing}"/></svg>`;
  await page.addStyleTag({ url: `${origin}/all.css` });
  const show = (html, look = "light") =>
    page.evaluate(
      ([text, appearance]) => {
        document.documentElement.style.scrollPaddingTop = "0";
        document.body.className = "jsy";
        document.body.dataset.jsyAppearance = appearance;
        document.body.innerHTML = text;
        scrollTo(0, 0);
      },
      [html, look],
    );
  const box = (selector) =>
    page
      .locator(selector)
      .first()
      .evaluate((el) => {
        const { top, bottom, left, right, width, height } = el.getBoundingClientRect();
        return { top, bottom, left, right, width, height };
      });
  const style = (selector, name) =>
    page
      .locator(selector)
      .first()
      .evaluate((el, property) => getComputedStyle(el).getPropertyValue(property), name);
  const near = (one, other, words, by = 1) =>
    assert.ok(Math.abs(one - other) <= by, `${words}: ${one} and ${other}`);
  const wide = () => page.setViewportSize({ width: 1280, height: 800 });
  const phone = () => page.setViewportSize({ width: 390, height: 844 });

  // A button with the look of the search field, directly in the header and in its search.
  for (const inside of [(html) => html, (html) => `<search>${html}</search>`]) {
    const header = `<div class="jsy-shell jsy-shell--window"><header class="jsy-shell__header"><strong class="jsy-shell__title">Harbour station</strong>${inside(`<button class="jsy-search__field" type="button">${sign}<span class="jsy-search__words">Search everything</span><span class="jsy-search__shortcut jsy-keys"><kbd class="jsy-key">Ctrl</kbd><kbd class="jsy-key">K</kbd></span></button>`)}<div class="jsy-cluster"><a class="jsy-button jsy-button--quiet" href="#help">Help</a></div></header></div>`;
    await wide();
    await show(header);
    near((await box("button")).width, 448, "With room it has the width of the field");
    assert.ok((await box("header")).height < 70, "One line");
    await phone();
    const small = await box("button");
    assert.ok(small.width >= 44 && small.width < 50, `Only its sign: ${small.width}`);
    assert.ok((await box("header")).height < 70, "One line on a phone");
    near(
      (small.left + small.right) / 2,
      await box("button svg").then(({ left, right }) => (left + right) / 2),
      "The sign stands in the middle",
    );
    assert.ok(await page.getByRole("button", { name: /Search everything/ }).isVisible());
  }

  // The folded menu closes with a button of its own.
  await phone();
  await page.goto(`${origin}/example-desktop.html`);
  const menu = page.locator(".jsy-shell__sidebar");
  const close = page.locator(".jsy-shell__close");
  assert.ok(await close.isHidden());
  await page.locator(".jsy-shell__menu").click();
  await close.waitFor();
  const [edge, cross] = [await box(".jsy-shell__sidebar"), await box(".jsy-shell__close")];
  assert.ok(cross.top - edge.top < 24 && edge.right - cross.right < 24, "At the end of the top");
  assert.ok(cross.width >= 44 && cross.height >= 44);
  await close.click();
  await menu.waitFor({ state: "hidden" });
  await focused(page.locator(".jsy-shell__menu"));
  await wide();
  await menu.waitFor();
  assert.ok(await close.isHidden(), "Beside the work there is nothing to close");
  await page.goto(`${origin}/shells.html`);
  await page.addStyleTag({ url: `${origin}/all.css` });

  // A place that only a script reaches shows no frame. A control in the same place does.
  await show(
    `<input id="before"><h1 id="step" tabindex="-1">Enter the code</h1><button class="jsy-button" id="next" tabindex="-1">Next</button>`,
  );
  await page.locator("#before").focus();
  await page.keyboard.press("a");
  await page.locator("#step").evaluate((el) => el.focus());
  assert.ok(await page.locator("#step:focus-visible").isVisible());
  assert.equal(await style("#step", "outline-style"), "none");
  await page.locator("#next").evaluate((el) => el.focus());
  assert.equal(await style("#next", "outline-style"), "solid");

  // A value to copy is visible on every ground.
  const copy =
    '<div class="jsy-copy"><code class="jsy-copy__value">http://192.168.1.20:8096</code><button class="jsy-button jsy-button--quiet" type="button">Copy</button></div>';
  for (const look of ["light", "dark"])
    for (const name of [
      "jsy-sign-in",
      "jsy-box",
      "jsy-card",
      "jsy-offer",
      "jsy-prose__note",
      "jsy-plan__checks",
      "jsy-accordion jsy-accordion--contained",
      "jsy-live",
      "jsy-page-directory__group",
    ]) {
      await show(`<div class="${name}" id="ground">${copy}</div>`, look);
      assert.notEqual(
        await style("#ground", "background-color"),
        await style(".jsy-copy", "background-color"),
        `${name}, ${look}`,
      );
    }
  // A message for the whole application stands above the page. Without one the banner is as good as
  // not there. With one the header begins where the message ends, and nothing sticky lies below it.
  const lost =
    '<div class="jsy-notice jsy-notice--warning"><div class="jsy-notice__content"><strong class="jsy-notice__title">No connection</strong><p class="jsy-notice__message">What you see may be out of date.</p></div></div>';
  for (const size of [wide, phone])
    for (const kind of ["jsy-shell--page", "jsy-shell--window"]) {
      await size();
      const at = async (banner) => {
        await show(
          `<div class="jsy-shell ${kind}">${banner}<header class="jsy-shell__header"><strong class="jsy-shell__title">Harbour station</strong></header><div class="jsy-shell__body"><main class="jsy-shell__content"><h1>Stations</h1></main></div></div>`,
        );
        return {
          header: (await box("header")).top,
          words: (await box("h1")).top,
          offset: await style(".jsy-shell", "--jsy-sticky-offset"),
        };
      };
      const without = await at("");
      for (const [name, banner] of [
        [
          "an element of JSY Angular",
          '<jsy-connection class="jsy-shell__banner" hidden></jsy-connection>',
        ],
        [
          "an empty place for a screen reader",
          '<div class="jsy-shell__banner" role="status"></div>',
        ],
      ]) {
        assert.deepEqual(await at(banner), without, `${name}, ${kind}`);
        const filled = await at(banner.replace(" hidden", "").replace("></", `>${lost}</`));
        const message = await box(".jsy-notice");
        near(message.top, 0, `The message is at the top, ${name}, ${kind}`);
        near(filled.header, message.bottom, `The header below it, ${name}, ${kind}`);
        assert.ok(filled.words >= message.bottom + 24, `The page is clear, ${name}, ${kind}`);
      }
    }

  // On a soft ground a part is light and what stands on it is soft again, as deep as it goes. A window
  // in a card is a sheet of its own.
  for (const look of ["light", "dark"])
    for (const [place, first, last] of [
      ["on the page", "<section>", "</section>"],
      ["on a soft ground", '<main class="jsy-shell__content--task">', "</main>"],
      ["in a window", '<div class="jsy-card"><dialog class="jsy-dialog" open>', "</dialog></div>"],
    ])
      for (const name of ["jsy-sign-in", "jsy-box", "jsy-card", "jsy-offer", "jsy-live"]) {
        await show(
          `${first}<div class="${name}" data-ground><div class="jsy-box" data-ground><div class="jsy-card" data-ground>${copy}</div></div></div>${last}`,
          look,
        );
        const colours = await page
          .locator(":is([data-ground], .jsy-copy)")
          .evaluateAll((all) => all.map((el) => getComputedStyle(el).backgroundColor));
        assert.equal(colours.length, 4);
        for (const [i, colour] of colours.entries())
          if (i) assert.notEqual(colour, colours[i - 1], `${name} ${place}, ${look}, ${i}`);
        assert.equal(new Set(colours).size, 2, `${name} ${place}, ${look}: ${colours}`);
      }
  assert.equal(await style(".jsy-copy__value", "font-variant-ligatures"), "none");

  // Tools of a code: a message that has not come yet takes no place.
  await show(
    '<div class="jsy-code__tools"><output></output><button class="jsy-button" type="button">Copy</button></div>',
  );
  near((await box("button")).left, (await box(".jsy-code__tools")).left, "Nothing before it");

  // Facts with a value to copy.
  const facts = (value) =>
    `<div style="inline-size:300px"><dl class="jsy-facts jsy-facts--actions"><div><dt>Address at home</dt><dd>${value}</dd></div></dl></div>`;
  for (const value of [copy, copy.replace("jsy-copy", "jsy-copy jsy-facts__value")]) {
    await show(facts(value));
    assert.ok((await box("dd")).top >= (await box("dt")).bottom - 1, "The value stands below");
    near((await box(".jsy-copy")).width, 300, "It has the whole line");
  }

  // The sign of a state and an icon take the same place in a menu.
  await show(
    `<nav class="jsy-navigation"><a class="jsy-navigation__item" href="#a">${sign}<span>Home</span></a><a class="jsy-navigation__item" href="#b"><span class="jsy-status jsy-status--positive"><span class="jsy-sr-only">Runs</span></span><span>Films</span></a></nav>`,
  );
  await page.locator("nav").evaluate((el) => {
    el.style.inlineSize = "14em";
  });
  near(
    (await box("a:first-child > span")).left,
    (await box("a:last-child > span:last-child")).left,
    "The words line up",
    0.5,
  );

  // Five short tabs on a phone.
  await phone();
  await show(
    `<div style="inline-size:358px"><div class="jsy-tabs"><div class="jsy-tabs__list" role="tablist">${["Windows", "Mac", "iPhone", "Android", "Linux"].map((name, i) => `<button class="jsy-tabs__tab" type="button" role="tab" aria-selected="${!i}">${name}</button>`).join("")}</div></div></div>`,
  );
  const row = await page
    .locator('[role="tablist"]')
    .evaluate((el) => [el.scrollWidth, el.clientWidth]);
  assert.ok(row[0] <= row[1], `Five tabs need ${row[0]} of ${row[1]}`);
  assert.ok((await box('[role="tab"]')).height >= 44);

  // Records.
  const record = ({ name, detail = "", state = "", action = "" }) =>
    `<li class="jsy-record"><span class="jsy-record__mark">${sign}</span><div class="jsy-record__title"><a class="jsy-record__open" href="#${name}">${name}</a></div>${detail}${state}<div class="jsy-record__actions">${action}</div></li>`;
  const list = (rows) =>
    `<div class="jsy-record-list"><div class="jsy-record-list__layout"><ul class="jsy-record-list__rows">${rows.map(record).join("")}</ul></div></div>`;
  const add = '<button class="jsy-button" type="button">Add</button>';
  const more = `<div class="menu"><div><button class="jsy-button jsy-button--icon" type="button" aria-label="More">${sign}</button></div><div class="jsy-popover" popover><button class="jsy-button" type="button" id="inner">Do it</button></div></div>`;
  const state = '<div class="jsy-record__state"><span class="jsy-status">12 MB</span></div>';
  const empty = '<span class="jsy-record__detail"></span>';
  await wide();
  const long = "Photos and videos of the whole family from every phone in the house and the garden";
  await show(list([{ name: long, detail: empty, state, action: add }]));
  const share = async () =>
    (await box(".jsy-record__title")).width / (await box(".jsy-record")).width;
  assert.ok((await share()) > 0.42, `The name takes the empty column: ${await share()}`);
  await show(
    list([
      {
        name: long,
        detail: '<span class="jsy-record__detail">Every hour</span>',
        state,
        action: add,
      },
    ]),
  );
  assert.ok((await share()) < 0.36, `A detail keeps its column: ${await share()}`);
  // The button shows in a row that needs the person. In every other row it stays quiet.
  const visible = {};
  for (const kind of ["positive", "none", "warning", "negative", "asked"]) {
    await show(
      list([
        {
          name: "Films",
          state: `<div class="jsy-record__state"><span class="jsy-status jsy-status--${kind}">State</span></div>`,
          action: add,
        },
      ]),
    );
    visible[kind] = await page
      .locator(".jsy-record__actions > .jsy-button")
      .evaluate((el) => getComputedStyle(el).backgroundColor !== "rgba(0, 0, 0, 0)");
  }
  assert.deepEqual(visible, {
    positive: false,
    none: false,
    warning: true,
    negative: true,
    asked: true,
  });
  // The states of lists below each other line up, also when only one of them has details.
  const fact = '<span class="jsy-record__detail">Every hour</span>';
  await show(
    [fact, empty, ""]
      .map((detail) => list([{ name: "Films", detail, state, action: add }]))
      .join(""),
  );
  const places = await page
    .locator(".jsy-record__state")
    .evaluateAll((all) =>
      all.map((el) => [
        Math.round(el.getBoundingClientRect().left),
        Math.round(el.closest("li").getBoundingClientRect().height),
      ]),
    );
  assert.equal(new Set(places.map(String)).size, 1, `Three lists: ${places.join(" and ")}`);
  // So do all columns when the buttons of the lists say more and less.
  for (const width of [1000, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await show(
      ["Copy", "Connect Archive disk"]
        .map((words) =>
          list([
            { name: "Films", detail: fact, state, action: add.replace(/>[^<]*<\//, `>${words}</`) },
          ]),
        )
        .join(""),
    );
    for (const part of ["detail", "state"]) {
      const lefts = await page
        .locator(`.jsy-record__${part}`)
        .evaluateAll((all) => all.map((el) => Math.round(el.getBoundingClientRect().left)));
      assert.equal(new Set(lefts).size, 1, `The ${part} of two lists at ${width}: ${lefts}`);
    }
  }
  await wide();
  // The name of a column stands above it, also when the one before it is hidden.
  await page.setViewportSize({ width: 800, height: 900 });
  await show(
    list([
      { name: "Films", detail: fact.replace('detail"', 'detail jsy-record__optional"'), state },
    ]).replace(
      '<ul class="jsy-record-list__rows">',
      '<div class="jsy-record-list__header"><span></span><span>Name</span><span class="jsy-record__optional">How often</span><span id="state">State</span><span></span></div>$&',
    ),
  );
  near(
    (await box("#state")).left,
    (await box(".jsy-record__state")).left,
    "The head of the states",
  );
  await wide();
  await show(list([{ name: "Films", state, action: `${add}${more}` }]));
  assert.equal(await style(".menu .jsy-button", "background-color"), "rgba(0, 0, 0, 0)");
  await page.locator("[popover]").evaluate((el) => el.showPopover());
  assert.notEqual(await style("#inner", "background-color"), "rgba(0, 0, 0, 0)");
  // On a phone the words stand in the middle beside the button, with one line and with three.
  await phone();
  const none = '<div class="jsy-record__state"></div>';
  const some = '<span class="jsy-record__detail">Every hour</span>';
  for (const [detail, last] of [
    ["", ""],
    ["", none],
    [empty, none],
    [some, state],
  ]) {
    await show(list([{ name: "Films", detail, state: last, action: add }]));
    const words = await page.locator(".jsy-record").evaluate((el) => {
      const all = [...el.querySelectorAll(".jsy-record__title, .jsy-record__detail, .jsy-status")]
        .map((part) => part.getBoundingClientRect())
        .filter(({ height }) => height);
      return (Math.min(...all.map((b) => b.top)) + Math.max(...all.map((b) => b.bottom))) / 2;
    });
    const { top, bottom } = await box(".jsy-record .jsy-button");
    near(words, (top + bottom) / 2, `In the middle, ${detail ? "details" : "one line"}`, 1.5);
  }
  // A long word, such as a number whose groups belong together, never breaks because of a button. With
  // large text the button goes below, and nothing leaves the row.
  const number = "518\u00a0330\u00a0902";
  const button = (words) => `<button class="jsy-button" type="button">${words}</button>`;
  for (const width of [390, 360, 320])
    for (const scale of [100, 125, 150, 200])
      for (const [kind, action] of [
        ["a short button", add],
        ["a long button", button("Disconnect")],
        ["a sign", more],
        ["a button and a sign", button("Disconnect") + more],
      ]) {
        await page.setViewportSize({ width, height: 900 });
        await show(
          `<div class="jsy" data-jsy-scale="${scale}">${list([{ name: number, detail: fact, state, action }])}</div>`,
        );
        const seen = await page.locator(".jsy-record").evaluate((row) => {
          const range = document.createRange();
          range.selectNodeContents(row.querySelector("a"));
          const frame = row.getBoundingClientRect();
          const inside = [...row.querySelectorAll("a, small, span, button:not([popover] *)")].map(
            (el) => el.getBoundingClientRect(),
          );
          const title = range.getBoundingClientRect();
          return {
            lines: new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size,
            out: inside.some((b) => b.left < frame.left - 1 || b.right > frame.right + 1),
            covered: [...row.querySelectorAll("button:not([popover] *)")]
              .map((el) => el.getBoundingClientRect())
              .some(
                (b) =>
                  b.left < title.right &&
                  b.right > title.left &&
                  b.top < title.bottom &&
                  b.bottom > title.top,
              ),
          };
        });
        const at = `${kind}, ${width} pixels, ${scale} percent`;
        assert.deepEqual(seen, { lines: 1, out: false, covered: false }, at);
      }
  await phone();
  // In high contrast the button stands clear of the frame of a chosen row.
  await show(
    `<div class="jsy-collection__row"><a class="jsy-collection__item" href="#a" aria-current="true">Films</a>${add}</div>`,
    "contrast",
  );
  const [around, inside] = [await box(".jsy-collection__row"), await box(".jsy-button")];
  assert.ok(inside.top - around.top >= 3.5 && around.bottom - inside.bottom >= 3.5);
  for (const size of [wide, phone]) {
    await size();
    await show(list([{ name: "Films", state, action: add }]), "contrast");
    await page
      .locator(".jsy-record__open")
      .evaluate((el) => el.setAttribute("aria-current", "true"));
    const [frame, button] = [await box(".jsy-record"), await box(".jsy-record .jsy-button")];
    const line = Number.parseFloat(await style(".jsy-record", "--jsy-line-state"));
    assert.equal(line, 2);
    for (const [side, room] of Object.entries({
      above: button.top - frame.top,
      below: frame.bottom - button.bottom,
      end: frame.right - button.right,
    }))
      assert.ok(room >= line + 1.5, `${side}: ${room}`);
  }

  // A quiet button shows only its words. Where it begins a line, they begin at the edge of the text. A filled
  // one begins there with its field. Between two parts the distance is that of the row, whatever stands there.
  const wordsOnly = (words) =>
    `<button class="jsy-button jsy-button--quiet" type="button">${words}</button>`;
  const filled = `<button class="jsy-button" type="button">Continue</button>`;
  const rowsOf = {
    "a quiet one alone": wordsOnly("Remove"),
    "a quiet one first": wordsOnly("Remove") + filled + wordsOnly("Copy"),
    "a quiet one second": filled + wordsOnly("Remove") + wordsOnly("Copy"),
    "one after a text": `<span>3 of 6 selected</span>${wordsOnly("Clear selection")}`,
    "one after a hidden part": `<span>3 of 6 selected</span><span hidden>1 elsewhere</span>${wordsOnly("Clear selection")}`,
    "a group after a text": `<span>What I read</span><div class="jsy-cluster">${wordsOnly("Pause")}${wordsOnly("Clear")}</div>`,
    "one in a group": `<span>What I read</span><div class="jsy-cluster">${wordsOnly("Pause history")}</div>`,
  };
  const kinds = [
    "jsy-cluster",
    "jsy-cluster jsy-cluster--between",
    "jsy-filter-bar__active",
    "jsy-card__header",
    "jsy-card__actions",
    "jsy-comment__actions",
  ];
  for (const forced of [false, true]) {
    await page.emulateMedia({ forcedColors: forced ? "active" : "none" });
    await show(
      [600, 190]
        .flatMap((width) =>
          kinds.flatMap((kind) =>
            Object.entries(rowsOf).map(
              ([name, html]) =>
                `<div class="${kind}" data-row="${kind}, ${name}, ${width} wide" style="inline-size: ${width}px; margin-inline-start: 40px">${html}</div>`,
            ),
          ),
        )
        .join(""),
    );
    const { wrong, begins, between } = await page.evaluate((frame) => {
      const found = { wrong: [], begins: 0, between: 0 };
      for (const row of document.querySelectorAll("[data-row]")) {
        const edge =
          row.getBoundingClientRect().left + parseFloat(getComputedStyle(row).paddingLeft);
        const parts = [...row.querySelectorAll("button, span:not([hidden])")].map((el) => {
          const words = document.createRange();
          words.selectNodeContents(el);
          const { left, right, top, bottom } = el.getBoundingClientRect();
          const bare = el.matches(".jsy-button--quiet") && !frame;
          if (new Set([...words.getClientRects()].map(({ top }) => top)).size > 1)
            found.wrong.push(`${row.dataset.row}: ${el.textContent} breaks its words`);
          const group = el.parentElement;
          return {
            name: `${row.dataset.row}: ${el.textContent}`,
            begin: bare ? words.getBoundingClientRect().left : left,
            gap: parseFloat(
              getComputedStyle(group.contains(el.previousElementSibling) ? group : row).columnGap,
            ),
            loose:
              row.matches(".jsy-cluster--between, .jsy-card__header") &&
              (group === row || !el.previousElementSibling),
            left,
            right,
            middle: (top + bottom) / 2,
          };
        });
        parts.forEach((part, i) => {
          const before = parts[i - 1];
          if (!before || Math.abs(before.middle - part.middle) > 12) {
            found.begins += 1;
            if (Math.abs(part.begin - edge) > 1)
              found.wrong.push(`${part.name} begins at ${part.begin - edge}`);
          } else {
            found.between += 1;
            const room = part.left - before.right;
            if (part.loose ? room < part.gap - 1 : Math.abs(room - part.gap) > 1)
              found.wrong.push(
                `${part.name} stands ${room} after the part before it, not ${part.gap}`,
              );
          }
        });
      }
      return found;
    }, forced);
    // In the wide rows every part stands in one line, nine of them after another part. The narrow ones break.
    const rows = 2 * kinds.length * Object.keys(rowsOf).length;
    assert.ok(begins > rows, `${rows} rows and ${begins} lines, so none breaks`);
    assert.ok(between >= 9 * kinds.length, `${between} parts stand after another one`);
    assert.deepEqual(wrong, [], forced ? "in the colours of the system" : "");
  }
  await page.emulateMedia({ forcedColors: "none" });
  // A field keeps the whole line when a quiet button goes below it, alone or in a group.
  const field = `<label class="jsy-field jsy-grow"><span>Find</span><input class="jsy-text-input" type="search"></label>`;
  await show(
    [wordsOnly("Clear"), `<div class="jsy-cluster">${wordsOnly("Clear")}</div>`]
      .flatMap((after) =>
        ["jsy-toolbar", "jsy-cluster jsy-cluster--bottom"].map(
          (kind) => `<div class="${kind}" style="inline-size: 220px">${field}${after}</div>`,
        ),
      )
      .join(""),
  );
  for (const row of await page.locator(".jsy > div").all()) {
    const [around, input, button] = [
      await row.boundingBox(),
      await row.locator("input").boundingBox(),
      await row.locator("button").boundingBox(),
    ];
    assert.ok(button.y >= input.y + input.height, "The button stands below");
    near(input.width, around.width, "The field takes the line");
  }
  // A row can be plain, ticked or open, and each looks different in every look. So nobody acts on the wrong
  // rows. The picture is always one of the same row, with its box hidden, because a box alone is too small a sign.
  await wide();
  const tick = (on) =>
    `<label><input class="jsy-checkbox" type="checkbox" aria-label="Choose"${on ? " checked" : ""}></label>`;
  const open = (is) => (is ? ' aria-current="true"' : "");
  for (const [name, html, part, opens] of [
    [
      "a table",
      `<table class="jsy-table"><tbody><tr><td class="jsy-selection__cell">${tick()}</td><td>Films</td></tr></tbody></table>`,
      "tbody tr",
      "tbody tr",
    ],
    [
      "a collection",
      `<div class="jsy-collection__row"><span class="jsy-collection__mark">${tick()}</span><a class="jsy-collection__item" href="#a">Films</a></div>`,
      ".jsy-collection__row",
      ".jsy-collection__item",
    ],
    [
      "a record list",
      `<div class="jsy-record-list"><div class="jsy-record-list__layout"><ul class="jsy-record-list__rows"><li class="jsy-record"><span class="jsy-record__mark">${tick()}</span><div class="jsy-record__title"><button class="jsy-record__open" type="button">Films</button></div></li></ul></div></div>`,
      ".jsy-record",
      ".jsy-record__open",
    ],
  ])
    for (const look of ["light", "dark", "contrast", "forced"]) {
      await page.emulateMedia({ forcedColors: look === "forced" ? "active" : "none" });
      await show(html, look === "forced" ? "light" : look);
      await away(page);
      const row = page.locator(part);
      const mark = row.locator("input");
      await mark.evaluate((el) => {
        el.style.visibility = "hidden";
      });
      const pictures = { plain: await row.screenshot() };
      await mark.evaluate((el) => {
        el.checked = true;
      });
      pictures.ticked = await row.screenshot();
      await mark.evaluate((el) => {
        el.checked = false;
      });
      assert.ok(
        pictures.plain.equals(await row.screenshot()),
        `${name}, ${look}: it moves by itself`,
      );
      await page.locator(opens).evaluate((el) => el.setAttribute("aria-current", "true"));
      pictures.open = await row.screenshot();
      for (const [one, other] of [
        ["plain", "ticked"],
        ["plain", "open"],
        ["ticked", "open"],
      ])
        assert.ok(
          !pictures[one].equals(pictures[other]),
          `${name}, ${look}: ${one} and ${other} look the same`,
        );
    }
  await page.emulateMedia({ forcedColors: "none" });

  // Only the open row has the bar, in every look. In high contrast the frame of a ticked or an open row
  // runs over every cell, also over those that stay in view while the table scrolls. A part shows when the picture is another one without it.
  const shows = async (part, line) => {
    const before = await part.screenshot();
    await part.evaluate((el, name) => el.closest("tr").style.setProperty(name, "0px"), line);
    const after = await part.screenshot();
    await part.evaluate((el) => el.closest("tr").removeAttribute("style"));
    return !before.equals(after);
  };
  // The last cell draws the frame. It can be hidden, and when all the others are, the name of the row draws it.
  const seen = "<td>Harbour</td><td hidden>Not shown</td>";
  const unseen = "<td hidden>Harbour</td><td hidden>Not shown</td>";
  for (const look of ["light", "contrast"])
    for (const [ticked, is, rest, count] of [
      [true, false, seen, 3],
      [false, true, seen, 3],
      [true, true, seen, 3],
      [true, true, unseen, 2],
    ]) {
      await show(
        `<div class="jsy-table-scroll" role="region" aria-label="Films" tabindex="0"><table class="jsy-table jsy-table--pinned"><thead><tr><th class="jsy-selection__cell"></th><th scope="col">Title</th></tr></thead><tbody><tr${open(is)}><td class="jsy-selection__cell">${tick(ticked)}</td><th scope="row">Films</th>${rest}</tr></tbody></table></div>`,
        look,
      );
      const cells = page.locator("tbody tr > :not([hidden])");
      assert.equal(await cells.count(), count);
      const at = `${look}, ticked ${ticked}, open ${is}, ${count} cells`;
      assert.equal(await shows(cells.first(), "--jsy-line-selected"), is, `${at}: the bar`);
      for (const cell of await cells.all())
        assert.equal(
          await shows(cell, "--jsy-line-state"),
          look === "contrast",
          `${at}: the frame`,
        );
    }

  // Beside a list in the page the details stay in view. Where an area scrolls by itself they move with the
  // list, so that somebody who scrolls to the end reaches their end.
  const lines = (count) =>
    Array.from({ length: count }, (_, i) => `<p>Reading ${i + 1}</p>`).join("");
  const split = `<div class="jsy-panel-layout jsy-panel-layout--split"><div class="jsy-panel-layout__panes"><section class="jsy-panel-layout__list">${lines(90)}</section><section class="jsy-panel-layout__detail">${lines(60)}<p id="end">The end</p></section></div></div>`;
  await wide();
  for (const [name, html] of [
    [
      "a window",
      `<div class="jsy-shell jsy-shell--window"><div class="jsy-shell__body"><main class="jsy-shell__content">${split}</main></div></div>`,
    ],
    [
      "a dialog",
      `<dialog class="jsy-dialog jsy-dialog--scroll" style="inline-size:1100px;max-inline-size:none" aria-label="Readings"><div class="jsy-dialog__body">${split}</div></dialog>`,
    ],
    [
      "a popover",
      `<div class="jsy-popover" style="inline-size:1100px;max-inline-size:none" popover>${split}</div>`,
    ],
  ]) {
    await show(html);
    const reached = await page.evaluate(() => {
      document.querySelector("dialog")?.showModal();
      document.querySelector("[popover]")?.showPopover();
      const list = document.querySelector(".jsy-panel-layout__list").getBoundingClientRect();
      const detail = document.querySelector(".jsy-panel-layout__detail");
      const beside = detail.getBoundingClientRect().left >= list.right;
      const end = document.getElementById("end");
      for (let el = detail.parentElement; el; el = el.parentElement) {
        const left = end.getBoundingClientRect().bottom - el.getBoundingClientRect().bottom;
        if (left > 0) el.scrollTop += left + 1;
      }
      const { left, top, height } = end.getBoundingClientRect();
      return [beside, document.elementFromPoint(left + 5, top + height / 2)?.id];
    });
    assert.deepEqual(reached, [true, "end"], `${name}: the end of the details`);
  }

  // The current entry shows, whichever word the page has for it: a link to the open page says page, a
  // row beside its details says true. The word false means none.
  await wide();
  for (const [name, html, fill] of [
    ["a record", list([{ name: "Films", state, action: "" }]), [".jsy-record", "::after"]],
    [
      "a collection",
      '<div class="jsy-collection__row"><a class="jsy-collection__item" href="#a">Films</a></div>',
      [".jsy-collection__row", "::before"],
    ],
    [
      "a film of a list",
      '<ol class="jsy-playlist__list"><li><a class="jsy-playlist__entry" href="#a"><span class="jsy-playlist__label">Films</span></a></li></ol>',
      [".jsy-playlist__entry", "::before"],
    ],
  ]) {
    await show(html);
    const seen = {};
    for (const word of ["none", "page", "true", "false"])
      seen[word] = await page.evaluate(
        ([value, [part, sign]]) => {
          const link = document.querySelector("a");
          if (value === "none") link.removeAttribute("aria-current");
          else link.setAttribute("aria-current", value);
          // Safari always has the layer of a record. It counts when it has a size and a colour.
          const layer = getComputedStyle(document.querySelector(part), sign);
          return (
            layer.content !== "none" &&
            Number.parseFloat(layer.inlineSize) > 0 &&
            Number.parseFloat(layer.blockSize) > 0 &&
            layer.backgroundColor !== "rgba(0, 0, 0, 0)"
          );
        },
        [word, fill],
      );
    assert.deepEqual(seen, { none: false, page: true, true: true, false: false }, name);
  }

  // Settings on a phone. A short name keeps its field beside it, so every name stands in the middle
  // of its row. A long one takes a second line before the control goes below.
  const setting = (name, control) =>
    `<label class="jsy-setting"><span class="jsy-setting__text"><span class="jsy-setting__title">${name}</span></span>${control}</label>`;
  const choice = (words) =>
    `<span class="jsy-setting__control"><select class="jsy-select"><option>${words}</option></select></span>`;
  await phone();
  await show(
    `<main class="jsy-wrap"><div class="jsy-settings">${setting("Colour", choice("Teal"))}${setting("Movement", choice("As this device"))}${setting("Keep the readings of the last seven days on this station", '<span class="jsy-switch"><input type="checkbox" role="switch"></span>')}</div></main>`,
  );
  // The width of a short name needs calc-size(). A browser without it can put the field below the name.
  const simple = await page.evaluate(
    () => !CSS.supports("inline-size", "calc-size(max-content, min(size, 12em))"),
  );
  const rows = await page
    .locator(".jsy-setting")
    .evaluateAll((all) =>
      all.map((row) =>
        [row, row.firstElementChild, row.lastElementChild].map((el) =>
          el.getBoundingClientRect().toJSON(),
        ),
      ),
    );
  const middle = ({ top, bottom }) => (top + bottom) / 2;
  for (const [row, words, control] of rows) {
    if (simple && control.top >= words.bottom) {
      const whole = control.bottom <= row.bottom && control.right <= row.right;
      assert.ok(whole, "A field below its name leaves the row");
      continue;
    }
    near(middle(words), middle(row), "The words stand in the middle of their row");
    near(middle(control), middle(row), "The control stands beside them");
  }
  // With a sign and no room, a field goes below the words, and a quiet button keeps the end of the row.
  const signed = (control) =>
    `<li class="jsy-setting">${sign}<div class="jsy-setting__text"><strong class="jsy-setting__title">The phone of the harbour office</strong></div><div class="jsy-setting__control">${control}</div></li>`;
  await page.setViewportSize({ width: 320, height: 800 });
  await show(
    `<main class="jsy-wrap"><ul class="jsy-settings">${signed('<input class="jsy-text-input" aria-label="Name" style="inline-size:12em">')}${signed('<button class="jsy-button jsy-button--quiet" type="button">Sign out of this device</button>')}</ul></main>`,
  );
  const [short, quiet] = await page.locator(".jsy-setting").evaluateAll((all) =>
    all.map((row) => {
      const edges = (el) => el.getBoundingClientRect().toJSON();
      return {
        row: edges(row),
        words: edges(row.querySelector(".jsy-setting__text")),
        control: edges(row.querySelector(".jsy-setting__control")),
      };
    }),
  );
  assert.ok(short.control.top >= short.words.bottom, "The field stands below");
  near(short.control.left, short.words.left, "The field begins where the words begin");
  assert.ok(quiet.control.top >= quiet.words.bottom, "The button stands below");
  near(quiet.control.right, quiet.row.right - 12, "The button ends where the row ends");
}
