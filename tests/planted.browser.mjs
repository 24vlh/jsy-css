import assert from "node:assert/strict";
import { isChromium, isFirefox, isWebKit } from "./browser.mjs";
import { drawn, held, until } from "./still.mjs";

// A check that never fails says nothing. Here somebody broke a page on purpose, and the check of every page
// has to refuse it for this reason. A new general check gets its broken page here.

const words = '<p class="planted">The harbour</p>';
const tall = '<div style="block-size: 3000px"></div>';
const add =
  (styles, markup = "") =>
  (text) =>
    text.replace("</body>", `<style>${styles}</style>${markup}</body>`);

// The same inside the example, where its own look and text size apply.
const inside = (styles, markup) => (text) =>
  add(styles)(text).replace(/<\w+[^>]* id="sample"[^>]*>/, (tag) => `${tag}${markup}`);

// Another value in the complete stylesheet, wherever the build has written it.
const swap =
  (...pairs) =>
  (text) =>
    pairs.reduce((now, [from, to]) => {
      assert.match(now, from, "The stylesheet no longer has the rule that this fault changes");
      return now.replaceAll(new RegExp(from, "g"), to);
    }, text);

const example = "example-buttons.html";
const faults = [
  [
    "own page",
    "a light border around a dark example",
    "preview.js",
    (text) => text.replace("if (alone)", "if (false)"),
    /border of another colour/,
  ],
  [
    "own page",
    "a dark ground on paper",
    "preview.js",
    (text) => text.replace("@media screen", "@media all"),
    /printed dark/,
  ],
  [
    "code words",
    "ordinary words in the colour of code",
    "manual.js",
    (text) => text.replace("? markup : tokens", "? tokens : tokens"),
    /colour of code/,
  ],
  [
    "code words",
    "a script without its colours",
    "manual.js",
    (text) => text.replace("? markup : tokens", "? markup : markup"),
    /lost its colours/,
  ],
  // The main button in black or white, in its own check.
  [
    "neutral button",
    "it takes the main colour of its section",
    "all.css",
    swap([/--_jsy-main:\s*var\(--jsy-color-neutral\)/, "--_jsy-main:var(--jsy-color-action)"]),
    /another theme: "words" follows its section/,
  ],
  [
    "neutral button",
    "it takes the text colour of its section",
    "all.css",
    swap([/--_jsy-main:\s*var\(--jsy-color-neutral\)/, "--_jsy-main:var(--jsy-color-text)"]),
    /its own text colour: "words" follows its section/,
  ],
  [
    "neutral button",
    "it stays black in dark",
    "all.css",
    swap(
      [/--jsy-color-neutral:\s*light-dark\((#\w+),\s*#\w+\)/, "--jsy-color-neutral:$1"],
      [/--jsy-color-on-neutral:\s*light-dark\((#\w+),\s*#\w+\)/, "--jsy-color-on-neutral:$1"],
    ),
    /\]: dark: the button isn't white in dark/,
  ],
  [
    "neutral button",
    "its focus has one colour, so it is lost on a field like the button",
    "all.css",
    swap([/--_jsy-rim:\s*0 0 0 calc\([^;}]*/, "--_jsy-rim:0 0 0 1px var(--jsy-color-on-neutral)"]),
    /light, on black: the focus can't be seen/,
  ],
  [
    "neutral button",
    "nothing surrounds it on a dark picture",
    "all.css",
    swap([/--_jsy-main-rim:\s*0 0 0 1px [^;}]*/, "--_jsy-main-rim:0 0 transparent"]),
    /light: the button is lost on black/,
  ],
  [
    "neutral button",
    "a toggle that is on doesn't answer to the pointer in contrast",
    "all.css",
    swap([/calc\(1px\s*\+\s*var\(--jsy-line-state\)\)/, "1px"]),
    /\]: contrast, .*"on": the pointer changes nothing/,
  ],
  [
    "neutral button",
    "its focus lies below the button beside it",
    "all.css",
    swap([/(split-button\s*>\s*\.jsy-button:focus-visible\)\s*\{\s*z-index:\s*)1/, "$1-1"]),
    /joined to another on the (?:right|left): the focus can't be seen/,
  ],
  [
    "neutral button",
    "a link near it takes its colour",
    "all.css",
    (text) => `${text} :has(> .jsy-button--neutral) .jsy-link--action { color: #1d1e1c }`,
    /\]: light, nothing, at rest: it changes what stands near it/,
  ],
  [
    "neutral button",
    "another button loses its ground while the main one has the focus",
    "all.css",
    (text) => `${text} .jsy-button--neutral:focus ~ .jsy-button { background: none }`,
    /\]: light, nothing, in use: it changes what stands near it/,
  ],

  // The second surface of a card.
  [
    "cards",
    "both surfaces look the same",
    "all.css",
    swap([/(\.jsy-card--framed\)\s*\{)[^}]*/, "$1"]),
    /light: the second surface has no line/,
  ],
  [
    "cards",
    "what stands in it has the wrong ground",
    "all.css",
    swap([/(\.jsy-card--framed\s*>\s*\*\)\s*\{)[^}]*/, "$1"]),
    /light: a card in a framed one/,
  ],

  // The button beside the main one, and the choice that is no longer one of them.
  [
    "second button",
    "it has lost its line in light",
    "all.css",
    swap([/(--jsy-color-button-line:\s*light-dark\()#\w+/, "$1transparent"]),
    /light, on the page, words: no line, and the field has 1\.00/,
  ],
  [
    "second button",
    "its line is as faint as one between two rows",
    "all.css",
    swap([/(--jsy-color-button-line:\s*light-dark\()#\w+/, "$1#d8dad7"]),
    /light, on the page, words: the line has 1\.4/,
  ],
  [
    "second button",
    "its soft field is too weak",
    "all.css",
    swap([/(--jsy-state-button:\s*)14%/, "$18%"]),
    /light, on a success message, words: no line, and the field has 1\.[12]/,
  ],
  [
    "second button",
    "the line makes it larger",
    "all.css",
    (text) => `${text} .jsy-button:disabled { border-width: 0 }`,
    /light: the size/,
  ],
  [
    "second button",
    "two lines lie between joined ones",
    "all.css",
    swap([
      /(border-inline-end-color:\s*var\(\s*--_jsy-behind-first,\s*light-dark\()(?:transparent|#0000),/,
      "$1var(--_jsy-edge),",
    ]),
    /joined, the first one on/,
  ],
  [
    "second button",
    "a question of the filter bar looks like a button again",
    "all.css",
    (text) => `${text} .jsy-filter-bar__group > .jsy-button { border-color: #a9aca8 }`,
    /light: filter/,
  ],

  // What lies behind the words of a button. One fault for each choice, and one for each promise beside them.
  ...[
    [
      "button ground",
      "a solid ground that lets the picture through",
      ".jsy-buttons-solid { --_jsy-behind: transparent }",
      /solid, light, on a grey picture: the words have 4\.\d/,
    ],
    [
      "button ground",
      "a see-through ground that lets too much through",
      ".jsy { --_jsy-glass: 66% }",
      /glass, light, on a black picture, pressed: the words have 4\.\d/,
    ],
    [
      "button ground",
      "a line on a picture that is as pale as on a page",
      ".jsy { --_jsy-line-over: light-dark(#a9aca8, #6f716e) }",
      /solid, light, on a #cccccc picture: its edge has 1\.6/,
    ],
    [
      "button places",
      "a soft ground nobody sees",
      ".jsy-buttons-soft { --_jsy-behind: transparent }",
      /soft, light, on the page: its edge has 1\.00/,
    ],
    [
      "button places",
      "a line nobody sees",
      ".jsy-buttons-line { --_jsy-behind-line: transparent }",
      /line, light, on the page: its edge has 1\.00/,
    ],
    [
      "button ground",
      "a dark button without a line on a dark picture",
      ".jsy-buttons-glass { --_jsy-behind-line: light-dark(#878986, transparent) }",
      /glass, dark, on a black picture: its edge has 1\.00/,
    ],
    [
      "button ground",
      "a pointer that changes nothing",
      ".jsy-buttons-glass { --_jsy-behind-hover: var(--_jsy-behind) }",
      /glass, light, on a white picture: the pointer changes the field by 1\.00/,
    ],
    [
      "button ground",
      "a focus of one colour",
      ".jsy-buttons-glass { --_jsy-behind-ring: initial }",
      /glass, light, second, on a black picture: the focus can't be seen/,
    ],
    [
      "button ground",
      "a red button whose rim takes the place of its focus",
      ".jsy-button--negative { --_jsy-rim: var(--_jsy-behind-rim) }",
      /solid, light, jsy-button--negative, on a black picture: the focus can't be seen/,
    ],
    [
      "button places",
      "a choice that changes the main button too",
      ":is(.jsy-buttons-soft, .jsy-buttons-soft *).jsy-button--primary { background-color: var(--_jsy-behind) }",
      /soft: another weight changed/,
    ],
    [
      "button places",
      "a message that forgets its own choice",
      ".jsy-notice { --_jsy-behind: initial }",
      /a message: it takes no soft ground/,
    ],
    [
      "button places",
      "a dialog that takes over the choice of its place",
      ".jsy dialog { --_jsy-behind: transparent }",
      /dialog: it did not begin anew/,
    ],
    [
      "button ground",
      "nothing around a soft button on paper",
      "@media print { .jsy-buttons-soft { --_jsy-behind-line: transparent } }",
      /soft, light, on paper: no line/,
    ],
  ].map(([check, name, css, reason]) => [
    check,
    name,
    "all.css",
    (text) => `${text} ${css}`,
    reason,
  ]),

  // The focus in a part that is drawn late.
  ...[
    ["jsy-defer", "a late section"],
    ["jsy-log__entry", "a line of a long log"],
    ["jsy-comments__list > li", "a comment in a long list"],
    ["jsy-strip > li", "a picture in a strip"],
    ["jsy-tile", "a picture in a library"],
  ].map(([part, name]) => [
    "late drawing",
    `${name} clips it`,
    "all.css",
    // In Safari the part with the focus stops clipping, so there the fault has to bring the clipping back as well.
    (text) =>
      `${text} .jsy .${part} { overflow-clip-margin: 0px${isWebKit ? "; content-visibility: auto; contain: layout style paint" : ""} }`,
    new RegExp(`${name}: the focus can't be seen`),
  ]),
  [
    "late drawing",
    "a filled button draws its focus on its own colour",
    "all.css",
    (text) => `${text} .jsy .jsy-tile .jsy-button:focus-visible { outline-offset: -2px }`,
    /a filled button in a library: the focus can't be seen/,
  ],
  [
    "late drawing",
    "a tile stops clipping for the focus",
    "all.css",
    (text) =>
      `${text} .jsy .jsy-tile:focus-within { content-visibility: visible; contain: layout style }`,
    /the focus of the link changes how the tile is drawn[\s\S]*the focus of the box changes how the tile is drawn/,
  ],
  [
    "picture spots",
    "the card of a note opens at its number",
    "components/spots.css",
    (text) =>
      `${text} .jsy .jsy-spot--area + .jsy-spot--number + .jsy-popover { position-anchor: auto; position-area: block-end span-inline-end }`,
    /the card covers its area/,
  ],
  [
    "picture spots",
    "the card of a note slides to the edge of the window",
    "components/spots.css",
    (text) =>
      `${text} .jsy .jsy-spot--area + .jsy-spot--number + .jsy-popover { position-area: right; align-self: end }`,
    /the card has left its area/,
  ],
  // Only Chromium keeps a closed card while it fades.
  ...(isFirefox || isWebKit
    ? []
    : [
        [
          "picture spots",
          "the card of a note fades away over another",
          "components/spots.css",
          (text) =>
            `${text} .jsy .jsy-spot--area + .jsy-spot--number + .jsy-popover { transition: display 1s allow-discrete }`,
          /It lingers/,
        ],
      ]),
  // Only Firefox drags a picture away that says it is not to be dragged.
  ...(isFirefox
    ? [
        [
          "picture spots",
          "the picture takes the press of a stroke",
          "components/spots.css",
          (text) => `${text} .jsy .jsy-spots__picture--marking img { pointer-events: auto }`,
          /A stroke over img is cut off/,
        ],
      ]
    : []),
  [
    "cards",
    "a pressed quiet button reaches over the edge of its card",
    "all.css",
    (text) =>
      `${text} .jsy .jsy-cluster > .jsy-button--quiet { margin-inline-start: -15px; padding-inline: 14px }`,
    /compact: a pressed button stands -\d/,
  ],
  [
    "document",
    "a marked entry stands on the words above it",
    "components/contents.css",
    (text) => `${text} .jsy .jsy-contents > ul { margin-block-start: 0 }`,
    /pixels between strong and the first entry/,
  ],
  // Only there these parts have to stand ready before a tick.
  ...(isFirefox
    ? [
        [
          "ticks",
          "the sign of a box comes with the tick",
          "all.css",
          (text) => `${text} .jsy .jsy-checkbox:not(:checked)::before { content: none }`,
          /A tick adds or moves a part[\s\S]*table: jsy-checkbox::before none/,
        ],
        [
          "ticks",
          "a row becomes the anchor of its frame with the tick",
          "all.css",
          (text) => `${text} .jsy .jsy-table tr:not(:has(:checked)) { position: static }`,
          /A tick adds or moves a part[\s\S]*table: tr +static/,
        ],
      ]
    : []),
  ...(isFirefox || isWebKit
    ? [
        [
          "ticks",
          "the colour of a record comes with the tick",
          "all.css",
          (text) => `${text} .jsy .jsy-record:not(:has(:checked))::after { content: none }`,
          /A tick adds or moves a part[\s\S]*record: jsy-record::after none/,
        ],
      ]
    : []),
  // Only Safari keeps the share of a row from before.
  ...(isWebKit
    ? [
        [
          "shorter pages",
          "a menu has a share of its row",
          "all.css",
          (text) =>
            `${text} .jsy .jsy-shell--page .jsy-shell__sidebar { align-self: start; min-block-size: min(100%, 100dvh) }`,
          /The menu keeps the page \d+ pixels high instead of \d+/,
        ],
        [
          "shorter pages",
          "a side panel has a share of its row",
          "all.css",
          (text) =>
            `${text} .jsy .jsy-side-panel { align-self: start; min-block-size: min(100%, 100dvh) }`,
          /The side panel keeps the page \d+ pixels high instead of \d+/,
        ],
      ]
    : []),
  [
    "shorter pages",
    "a menu ends before the page",
    "all.css",
    (text) => `${text} .jsy .jsy-shell--page .jsy-shell__sidebar { align-self: start }`,
    /Beside a long page the menu is as high as the window/,
  ],
  [
    "people",
    "a long button leaves the page",
    "components/person.css",
    (text) => `${text} .jsy .jsy-person__end { max-inline-size: none }`,
    /A long button ends at \d/,
  ],
  [
    "words on a picture",
    "a length lies on the play sign",
    "all.css",
    (text) => `${text} .jsy .jsy-poster__play { inline-size: 2.8em }`,
    /The length and the play sign are -?[\d.]+ pixels apart/,
  ],
  [
    "words on a picture",
    "the play sign of a small picture stays in the middle",
    "all.css",
    (text) => `${text} .jsy .jsy-poster__play { margin-block-end: 0 }`,
    /The length touches the play sign/,
  ],
  [
    "words on a picture",
    "the triangle of a small play sign slips out of its circle",
    "all.css",
    (text) => `${text} .jsy .jsy-poster__play { grid-template: none }`,
    /The triangle has left its circle/,
  ],

  // A name whose accents are characters of their own.
  // In Firefox the check leaves these languages out. WebKit joins a letter and its accent before it looks for a
  // font, so nobody sees the fault there.
  ...(isFirefox || isWebKit
    ? []
    : [
        [
          "accents",
          "fonts that do not say they have them",
          "fonts.css",
          (text) => text.replaceAll(/,\s*U\+0?300-0?36F/gi, ""),
          /fonts\.css, Romanian, 400: a letter whose accent stands alone looks different/,
        ],
      ]),
  [
    "accents",
    "complete fonts that name the files in parts",
    "fonts-complete.css",
    (text) => text.replaceAll(/sans-(\d+)\.woff2/g, "sans-$1-latin.woff2"),
    // WebKit already misses a letter in Polish, which comes before Romanian.
    /fonts-complete\.css, (Romanian|Polish), 400: a letter comes from another font/,
  ],

  // A width counted in letters, when the font arrives late.
  [
    "late font",
    "a placeholder that moves itself",
    "components/progress.css",
    (text) => `${text} .jsy .jsy-skeleton--pulse { animation: jsy-pulse 1.6s infinite alternate }`,
    /A width counted in letters on an element that moves/,
  ],

  // Words on a picture.
  [
    "words on a picture",
    "a shade that is too weak on a white picture",
    "all.css",
    swap([/rgb\(0 0 0\s*\/\s*74%\)|#000000bd/, "rgb(0 0 0 / 50%)"]),
    /\]: light, "" on #fff: words that can't be read/,
  ],
  [
    "words on a picture",
    "a shade that fades behind the words",
    "all.css",
    swap([/padding:\s*calc\(var\(--_jsy-scene-fade\)\s*\+\s*0?\.5rem\)/, "padding: 0.5rem"]),
    /\]: light, "" on #fff: words that can't be read/,
  ],
  [
    "words on a picture",
    "a button that turns pale under the pointer",
    "all.css",
    (text) => `${text} .jsy-scene__content .jsy-button--quiet:hover { color: #777 !important }`,
    /\]: light, "" on #fff, under the pointer: words that can't be read/,
  ],
  [
    "words on a picture",
    "a picture that keeps its height below longer words",
    "all.css",
    (text) => `${text} .jsy-scene__media img { block-size: auto !important }`,
    /the picture ends before the words/,
  ],
  [
    "words on a picture",
    "a length that takes the press",
    "all.css",
    (text) => `${text} .jsy-on-picture { pointer-events: auto !important }`,
    /the words take the press from the picture/,
  ],
  [
    "words on a picture",
    "a length without its place",
    "all.css",
    swap([/(:has\(\s*>\s*\.jsy-on-picture\)\)\s*\{)[^}]*/, "$1"]),
    /not in its corner/,
  ],
  [
    "words on a picture",
    "words that stay on a film that runs",
    "components/on-picture.css",
    (text) => `${text} .jsy-scene__content { visibility: visible !important }`,
    /The words stay on the film/,
  ],

  // A long page. The first rule is the one that made a chosen row slow, the second makes every element ask.
  [
    "long list",
    "a list that asks how long it is and styles its rows",
    "all.css",
    (text) => `${text} .jsy .jsy-tiles:has(> :nth-child(20)) > * { outline-offset: 0 }`,
    /tiles: a change styles too much again/,
  ],
  [
    "long list",
    "a rule for everything behind a part",
    "all.css",
    (text) => `${text} .jsy :has(~ .jsy-notice) { outline-offset: 0 }`,
    /tiles: a change styles too much again/,
  ],
  [
    "long list of a table",
    "a rule that asks every row whether it is the last",
    "all.css",
    (text) =>
      `${text} :where(.jsy .jsy-table > tbody > tr > :nth-last-child(1 of :not([hidden])))::after { outline-offset: 0 }`,
    /table: a change styles too much again: .*added \d{4}/,
  ],
  [
    "many rows",
    "rules that look along all neighbours",
    "all.css",
    (text) =>
      text +
      ["header", "footer", "sidebar", "aside", "banner", "content"]
        .map(
          (part) =>
            `:where(.jsy .jsy-shell__${part}:has(~ * .jsy-panel-layout .jsy-side-panel:not([hidden]))) { outline-offset: 0 }`,
        )
        .join(" ") +
      [10, 7]
        .map(
          (at) =>
            `:where(:where(.jsy .jsy-chart__labels > *):nth-child(even):is(:nth-child(n + ${at}), :has(~ :nth-child(${at})))) { outline-offset: 0 }`,
        )
        .join(" "),
    /More rows take far more time for each/,
  ],
  [
    "nested parts",
    "a template for the one column of a stack",
    "foundation.css",
    (text) =>
      `${text} .jsy :is(.jsy-stack, .jsy-grid) { grid-template-columns: minmax(0, 1fr) !important }`,
    /Nested parts stand still/,
  ],

  // The width of a list as a number.
  [
    "exact share",
    "a number that does not follow the line",
    "example-list-width.js",
    (text) => text.replace(/slider\.value = String\(width\);/, ""),
    /ArrowRight|The usual width/,
  ],
  [
    "exact share",
    "a script that starts each layout twice",
    "example-list-details.js",
    (text) => text.replace(".jsy-panel-layout__divider[hidden]", ".jsy-panel-layout__divider"),
    // The second start takes the width that the first one has remembered for the usual one.
    /The usual width comes back/,
  ],
  [
    "exact share",
    "a mark on the row of the open record, which can't take the focus",
    "example-inspection.js",
    (text) => text.replace('rows.querySelectorAll(".jsy-collection__item")', "[...rows.children]"),
    /No focus on .*aria-current/,
  ],
  // What the check of every look sees.
  ["looks", "pale words", example, add(".planted { color: #999 }", words), /light: contrast/],
  [
    "looks",
    "a row that needs the person and keeps its button quiet",
    example,
    inside(
      ".planted .jsy-button { border-color: transparent !important; background-color: transparent !important }",
      '<div class="jsy-record planted"><span class="jsy-record__state"><span class="jsy-status jsy-status--warning">Battery low</span></span><span class="jsy-record__actions"><button class="jsy-button" type="button">Check the gauge</button></span></div>',
    ),
    /light: its edge has 1\.00: .*Check the gauge/,
  ],
  [
    "looks",
    "words that are pale in the dark only",
    example,
    inside('[data-jsy-appearance="dark"] .planted { color: #444 }', words),
    /dark: contrast/,
  ],
  [
    "looks",
    "pale words on paper",
    example,
    add("@media print { .planted { color: #ddd } }", words),
    /paper: contrast/,
  ],
  [
    "looks",
    "a page that is too wide",
    example,
    add(".planted { min-inline-size: 2500px }", words),
    /ltr 1920: wider than the window/,
  ],
  [
    "looks",
    "a page that is too wide from right to left",
    example,
    add('[dir="rtl"] .planted { min-inline-size: 2500px }', words),
    /rtl 390: wider than the window/,
  ],
  [
    "looks",
    "a page that is too wide with large text",
    example,
    inside('[data-jsy-scale="200"] .planted { min-inline-size: 2500px }', words),
    /200% 390: wider than the window/,
  ],
  [
    "looks",
    "a page that is too wide in forced colours",
    example,
    add("@media (forced-colors: active) { .planted { min-inline-size: 2500px } }", words),
    /forced colours: wider than the window/,
  ],
  [
    "looks",
    "a word that breaks",
    example,
    add(".planted { inline-size: 1.5em; word-break: break-all }", words),
    /broken word "harbour"/,
  ],
  [
    "looks",
    "code that tears",
    example,
    add(
      // Counted in letters, because the letters of some fonts are only half as wide.
      ".planted { display: block; inline-size: 15ch; font-family: monospace }",
      '<code class="planted">read --with-inputs</code>',
    ),
    /torn code "--with-inputs"/,
  ],
  [
    "looks",
    "words that a box cuts off",
    example,
    add(".planted { overflow: hidden; inline-size: 2em; white-space: nowrap }", words),
    /cut by \d+px/,
  ],
  [
    "looks",
    "a target that is too small",
    example,
    add(
      ".planted { display: block; inline-size: 12px; block-size: 12px }",
      '<a class="planted" href="#x">A</a>',
    ),
    /target 12 by 12/,
  ],
  [
    "looks",
    "a part above the text of every sheet",
    example,
    add(".planted { position: fixed; inset-block-start: 0 }", words),
    /fixed on paper/,
  ],
  [
    "looks",
    "a running time that covers a picture",
    example,
    add(
      ".planted { position: relative } .planted span { position: absolute; inset: auto 0 0 auto }",
      '<div class="planted"><img src="./films/outer-pier.png" width="400" height="225" alt=""><span>0:12</span></div>',
    ),
    /on a picture: span "0:12"/,
  ],
  [
    "looks",
    "words that lie on the part of a picture that a scroll area shows",
    example,
    add(
      ".planted { block-size: 4rem; overflow: auto } .planted + p { margin-block-start: -2rem; position: relative }",
      '<div class="planted"><img src="./films/outer-pier.png" width="400" height="225" alt=""></div><p>The harbour</p>',
    ),
    /on a picture: p "The harbour"/,
  ],
  [
    "looks",
    "words that a scroll area does not cut, on a picture below it",
    example,
    add(
      ".planted { position: relative } .planted div { block-size: 2rem; overflow: auto } .planted span { position: absolute; inset: 4rem auto auto 0 }",
      '<div class="planted"><div><span>The harbour</span></div><img src="./films/outer-pier.png" width="400" height="225" alt=""></div>',
    ),
    /on a picture: span "The harbour"/,
  ],
  [
    "looks",
    "a button that touches the words above it",
    example,
    inside(
      ".planted { margin: 0 }",
      `<div>${words}<button class="jsy-button">Go on</button></div>`,
    ),
    /touches the words above: button\.jsy-button "Go on"/,
  ],
  [
    "looks",
    "a second button without its line",
    example,
    inside(
      ".planted { border-color: transparent }",
      '<button class="jsy-button planted">Go on</button>',
    ),
    /light: its edge has 1\.00: button\.jsy-button\.planted "Go on"/,
  ],
  [
    "looks",
    "two main buttons",
    "example-desk.html",
    add("", '<button class="jsy-button jsy-button--primary">Go on</button>'),
    /2 main buttons/,
  ],

  // A phone, where nothing answers to a pointer.
  [
    "touch",
    "a button that looks like text",
    example,
    inside(
      ".planted { color: inherit; background: none; border-color: transparent }",
      '<button class="jsy-button jsy-button--quiet planted">Delete</button>',
    ),
    /looks like text: .* "Delete"/,
  ],
  [
    "touch",
    "words that are pale without a pointer",
    example,
    add("@media (hover: none) { .planted { color: #999 } }", words),
    /light: contrast/,
  ],

  [
    "large text",
    "a sign that stays small",
    "buttons.html",
    add("", '<svg class="jsy-icon" style="inline-size: 20px; block-size: 20px"></svg>'),
    /1 signs stay small/,
  ],

  [
    "looks",
    "words on a picture that the browser has not drawn yet",
    example,
    add(
      ".planted-far { block-size: 4000px } .planted { content-visibility: auto; contain-intrinsic-block-size: 2rem } .planted p { margin-block-start: -60px }",
      '<div class="planted-far"></div><div class="planted"><img src="./films/outer-pier.png" width="240" height="135" alt="A pier"><p>The harbour</p></div>',
    ),
    /on a picture: p "The harbour"/,
  ],

  // The page of the guide from right to left.
  [
    "right to left",
    "a page that is too wide",
    "buttons.html",
    add('[dir="rtl"] .planted { min-inline-size: 2500px }', words),
    /1366: wider than the window/,
  ],
  [
    "right to left",
    "a word that breaks",
    "buttons.html",
    add('[dir="rtl"] .planted { inline-size: 1.5em; word-break: break-all }', words),
    /390: broken word "harbour"/,
  ],

  // The page of the guide on a small phone with large text, and its example beside it.
  [
    "narrow",
    "a page that is too wide",
    "buttons.html",
    add(".planted { min-inline-size: 500px }", words),
    /Horizontal overflow/,
  ],
  [
    "manual",
    "a page with nothing on it",
    "buttons.html",
    add("#sample > * { display: none }"),
    /Nothing stands on .*buttons/,
  ],
  [
    "manual",
    "an example that the page lost",
    "buttons.html",
    // It keeps its width, so only the name is lost and nothing else fails first.
    (text) =>
      text.replace(
        '"jsy-manual__example guide-demo"',
        '"guide-demo" style="display: grid; grid-template-columns: minmax(0, 1fr); min-inline-size: 0"',
      ),
    /Examples on buttons/,
  ],
  [
    "example",
    "a page with another title",
    "buttons.html",
    (text) => text.replace("<title>", "<title>Old "),
    /Old Buttons/,
  ],
  [
    "example",
    "a guide that changes its example",
    "buttons.html",
    add("#sample .jsy-button { letter-spacing: 3px }"),
    /Standalone example differs/,
  ],
  [
    "example",
    "an example that lacks a style",
    "components/button.css",
    () => "",
    /Complete stylesheet differs|Standalone example differs/,
  ],
  [
    "example",
    "a complete stylesheet that differs",
    "all.css",
    (text) => `${text} .jsy-button { letter-spacing: 3px }`,
    /Complete stylesheet differs/,
  ],
  [
    "example",
    "a menu that hides the page it is on",
    "buttons.html",
    add(".sidebar nav [aria-current] { position: fixed; inset-block-start: 5000px }"),
    /Current page off screen/,
  ],

  // What a person copies from the guide.
  [
    "portable",
    "a file that the guide does not name",
    "buttons.html",
    (text) => text.replaceAll(/<li><a href="[^"]*button\.css" download>.*?<\/li>/g, ""),
    /Missing download for \.\/components\/button\.css/,
  ],
  [
    "portable",
    "a copy that lacks a style",
    "buttons.html",
    (text) =>
      text
        .replaceAll(/<li><a href="[^"]*button\.css" download>.*?<\/li>/g, "")
        .replaceAll(
          /&lt;link [^&]*&quot;stylesheet&quot;[^&]*&quot;[^&]*button\.css&quot;&gt;/g,
          "",
        ),
    /buttons \/ .*, \d+ times/,
  ],
  [
    "copied",
    "a copy that looks different",
    "files.html",
    add("#sample { letter-spacing: 3px }"),
    /, \d+ times/,
  ],

  // Scroll bars that take room.
  [
    "scroll bars",
    "a page that is too wide",
    example,
    add(".planted { min-inline-size: 1500px }", words),
    /The page is \d+ wide/,
  ],
  [
    "scroll bars",
    "a browser that hides them",
    example,
    add("html { scrollbar-width: none }", tall),
    /This browser hides its scroll bar/,
  ],
  [
    "scroll bars",
    "an area that also scrolls sideways",
    example,
    add(
      ".planted { overflow: auto; inline-size: 200px; block-size: 100px }",
      '<div class="planted"><div style="inline-size: 195px; block-size: 300px"></div></div>',
    ),
    /scrolls \d+ sideways beside its bar/,
  ],
  [
    "scroll bars",
    "an area that also scrolls down",
    example,
    add(
      ".planted { overflow: auto; inline-size: 200px; block-size: 100px }",
      '<div class="planted"><div style="inline-size: 300px; block-size: 95px"></div></div>',
    ),
    /scrolls \d+ down above its bar/,
  ],
  [
    "scroll bars",
    "a dialog that moves the page",
    "example-dialogs.html",
    add(
      "html { scrollbar-gutter: auto } html:has(dialog[open]) { overflow: hidden; scrollbar-gutter: auto }",
      tall,
    ),
    /moves the page by/,
  ],
  [
    "scroll bars",
    "a work area that grows",
    "example-panes.html",
    add(".jsy-shell__content { overflow-y: auto; scrollbar-gutter: auto }"),
    /The work area grows by/,
  ],

  // Everything is there for somebody without a pointer.
  [
    "keyboard",
    "a button that does not show the focus",
    example,
    // The line around the word beside it is always there and says nothing.
    inside(
      ".planted { outline: none !important } .always { outline: 2px solid }",
      '<span class="always">Draft</span><button class="planted">Save</button>',
    ),
    /1366: no sign of the focus: button\.planted/,
  ],
  [
    "keyboard",
    "a button without a name",
    example,
    inside("", '<button class="planted"><svg></svg></button>'),
    /1366: no name: - button/,
  ],
  [
    "keyboard",
    "a script that keeps the focus",
    example,
    inside(
      "",
      `<button onkeydown="if (event.key === 'Tab') event.preventDefault()">Stay</button><button class="planted">Next</button>`,
    ),
    /Tab never comes to button\.planted/,
  ],
  [
    "keyboard",
    "a control under a bar",
    example,
    inside(
      ".planted { position: fixed; inset: 0; background: white }",
      '<div class="planted"></div>',
    ),
    /below div\.planted/,
  ],
  [
    "keyboard",
    // The library stops what a stylesheet moves. A script can still do it.
    "movement that nobody wants",
    example,
    inside(
      "",
      `${words}<script>document.querySelector(".planted").animate({ rotate: "1turn" }, { duration: 1000, iterations: Infinity })</script>`,
    ),
    /moves by itself: p\.planted/,
  ],

  // What should stay in view does.
  [
    "stays",
    "a bar in a box as high as itself",
    example,
    inside(
      ".planted { position: sticky; inset-block-start: 0 }",
      '<div style="contain: size; block-size: 44px"><div class="planted">Save</div></div>',
    ),
    /1366: div\.planted in div\. is -?\d+ pixels away/,
  ],
  [
    "stays",
    "a bar in an area that nobody can scroll",
    example,
    inside(
      ".planted { position: sticky; inset-block-end: 0 }",
      '<div style="overflow: hidden"><div class="planted">Save</div></div>',
    ),
    /div\.planted is shut in div\./,
  ],
  [
    "stays",
    "a bar in a dialog",
    "example-dialogs.html",
    add(
      "dialog .jsy-button { position: sticky; inset-block-start: 0 } dialog :has(> .jsy-button) { max-block-size: 60px }",
    ),
    /\.jsy-button.* pixels away/,
  ],
  [
    "stays",
    "two bars at one edge",
    example,
    add(
      ".planted { position: sticky; inset-block-end: 0; block-size: 40px }",
      '<nav class="planted">Menu</nav><div class="planted">Save</div>',
    ),
    /390: nav\.planted and div\.planted lie on each other/,
  ],

  // An application puts elements of its own around the parts.
  [
    "application",
    "a part that needs its parent",
    "example-masthead.html",
    add(":not(app-part) > .jsy-masthead { padding-block-start: 30px }"),
    /1366 components: \d+ moved/,
  ],
  [
    "application",
    "a picture that needs its parent",
    "example-previews.html",
    add(":not(picture) > img { margin-block-start: 30px }"),
    /picture elements: \d+ moved/,
  ],
  [
    "application",
    "a layout that needs its parent",
    example,
    add("#sample > :not(app-root) { margin-block-start: 30px }"),
    /one element around everything: \d+ moved/,
  ],
];

// The other way round: a page where nothing is wrong, although it looks like a fault to a check that looks
// too quickly. It has to pass.
const fair = [
  [
    "looks",
    "words below a picture that the browser has not drawn yet",
    example,
    add(
      ".planted-far { block-size: 4000px } .planted { content-visibility: auto; contain-intrinsic-block-size: 2rem }",
      '<div class="planted-far"></div><div class="planted"><img src="./films/outer-pier.png" width="240" height="135" alt="A pier"></div><p>The harbour</p>',
    ),
  ],
  [
    "looks",
    "words below a scroll area that hides the rest of a picture",
    example,
    add(
      ".planted { block-size: 4rem; overflow: auto }",
      '<div class="planted"><img src="./films/outer-pier.png" width="400" height="225" alt="A pier"></div><p>The harbour</p>',
    ),
  ],
];

// What a page reports by itself, in every check.
const reports = [
  ["an error of a script", 'null.at("planted")', /planted|null/],
  ["a warning", 'console.warn("planted")', /planted/],
  ["a file that is missing", 'fetch("./planted.txt")', /404 .*planted\.txt/],
  [
    "a part without its styles",
    `document.getElementById("sample").insertAdjacentHTML("beforeend", '<div class="jsy-toolbar">Save</div>')`,
    /jsy-toolbar has no styles on .*example-buttons/,
  ],
  ["a call to another place", 'fetch("https://planted.example/").catch(() => {})', /external/],
];

// A check that leaves something out in one browser finds no fault of that kind there. Only Chromium says how many
// elements it styles, only the two others look along all neighbours, only WebKit is slow with nested parts, and it draws
// its scroll bars over the page, so they take no room.
const asked = ([check, what]) =>
  (isChromium || !check.startsWith("long list")) &&
  (!isChromium || check !== "many rows") &&
  (isWebKit || check !== "nested parts") &&
  (!isWebKit || check !== "scroll bars" || what === "a page that is too wide");

// In every page of this context, because a check can open a second one.
async function plant(page, name, change) {
  await page.context().route(
    ({ pathname }) => pathname === `/${name}`,
    async (route) => {
      const text = await (await route.fetch()).text();
      const body = change(text);
      assert.notEqual(body, text, `The fault never arrives in ${name}`);
      const type = { css: "text/css", js: "text/javascript" }[name.split(".").pop()] ?? "text/html";
      await route.fulfill({ contentType: `${type}; charset=utf-8`, body });
    },
  );
}

/** The steps for `runSteps`. `checks` has the general checks by name, `open` a page with its errors. */
export function plantedSteps(origin, checks, open) {
  const steps = faults.filter(asked).map(([check, what, name, change, reason]) => ({
    name: `planted ${check}: ${what}`,
    // Dialogs open without scripts there.
    scripts: check !== "scroll bars",
    touch: check === "touch",
    bars: check === "scroll bars",
    // These two compare times.
    alone: ["many rows", "nested parts"].includes(check),
    broken: true,
    async run(page) {
      await plant(page, name, change);
      const id = /\.(?:css|js)$/.test(name) ? "buttons" : name.replace(/^example-|\.html$/g, "");
      await assert.rejects(checks[check](page, origin, id), reason);
    },
  }));
  for (const [check, what, name, change] of fair)
    steps.push({
      name: `planted ${check}, nothing wrong: ${what}`,
      scripts: true,
      broken: true,
      async run(page) {
        await plant(page, name, change);
        await checks[check](page, origin, name.replace(/^example-|\.html$/g, ""));
      },
    });
  for (const [what, script, reason] of reports)
    steps.push({
      name: `planted report: ${what}`,
      scripts: true,
      async run() {
        const { page, errors, look, close } = await open({ scripts: true });
        await plant(page, example, add("", `<script>${script}</script>`));
        await page.goto(`${origin}/${example}`);
        await page.waitForLoadState("networkidle");
        await look();
        await close();
        assert.match(errors.join("\n"), reason);
      },
    });
  steps.push({
    name: "planted question: a page without scripts is asked for a promise",
    scripts: false,
    async run(page) {
      await page.goto(`${origin}/${example}`);
      const refused = /keeps no promise/;
      await assert.rejects(async () => page.evaluate(async () => 1), refused);
      const later = () => new Promise((done) => done(1));
      await assert.rejects(async () => page.locator("body").evaluate(later), refused);
      assert.equal(await page.locator("body").evaluate(() => 1), 1);
    },
  });
  steps.push({
    name: "planted question: a state that ends after one millisecond",
    scripts: true,
    async run(page) {
      await page.goto(`${origin}/${example}`);
      const body = page.locator("body");
      const state = () => body.getAttribute("data-state");
      await body.evaluate((el) =>
        el.addEventListener("keydown", () => {
          el.dataset.state = "loading";
          setTimeout(() => {
            el.dataset.state = "ready";
          }, 1);
        }),
      );
      // The check looks two drawings later. By then the state has ended, unless the clock stands still.
      const late = async () => {
        await page.keyboard.press("a");
        await drawn(page);
        assert.equal(await state(), "loading");
      };
      await assert.rejects(late, /ready/);
      await held(page, late);
      await until(state, "ready", "The clock never goes on");
      await assert.rejects(late, /ready/);
    },
  });
  return steps;
}
