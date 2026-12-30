import assert from "node:assert/strict";
import { forces } from "./browser.mjs";
import { fits } from "./still.mjs";

const components = [
  "icon",
  "button",
  "link",
  "field",
  "choice",
  "combobox",
  "segmented",
  "chip",
  "date-time",
  "reorder",
  "toast",
  "switch",
  "setting",
  "quantity",
  "file",
  "status",
  "progress",
  "outcomes",
  "notice",
  "disclosure",
  "tabs",
  "dialog",
  "tooltip",
  "popover",
  "menu",
  "data",
  "table",
  "pagination",
  "navigation",
  "toolbar",
  "meter",
  "trend",
  "timeline",
  "log",
  "comparison",
  "dependencies",
  "steps",
  "collection",
  "record-list",
  "card",
  "figure",
  "video",
  "prose",
  "contents",
  "code",
  "identity",
  "link-groups",
  "story",
  "article-list",
  "overview",
  "visits",
  "actions",
  "features",
  "answer-card",
  "page-directory",
].map((name) => `components/${name}.css`);
const patterns = [
  "shell",
  "panel-layout",
  "plan",
  "directory",
  "carousel",
  "gallery",
  "playlist",
  "document",
  "masthead",
  "footer",
  "cover",
  "featured",
  "place",
  "itinerary",
  "invitation",
  "setup",
  "question",
].map((name) => `patterns/${name}.css`);
const selective = ["foundation.css", ...components, ...patterns];
const controls = `
  <button type="button" class="jsy-button jsy-button--primary">Review</button>
  <a class="jsy-button jsy-button--primary" href="#target">Review</a>
  <a class="jsy-link jsy-link--action" href="#target">Details</a>
  <button class="jsy-button jsy-button--icon" type="button" aria-label="Close">
    <svg class="jsy-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M6 6l12 12M6 18 18 6"/></svg>
  </button>
  <input class="jsy-text-input" aria-label="Title">
  <select class="jsy-select" aria-label="Interval"><option>Hourly</option></select>
  <label class="jsy-choice"><input type="checkbox" class="jsy-checkbox"> Include all</label>
  <label class="jsy-switch"><input type="checkbox" role="switch" checked> Live</label>
  <button type="button" class="jsy-chip" aria-label="Remove North basin">North basin</button>
  <div class="jsy-quantity">
    <button class="jsy-quantity__step" type="button" aria-label="Decrease">−</button>
    <input class="jsy-quantity__value" type="number" aria-label="Count" value="4">
    <button class="jsy-quantity__step" type="button" aria-label="Increase">+</button>
  </div>
`;
const feedback = `
  <ul class="jsy-outcomes"><li><span>Transfer</span><div class="jsy-outcomes__progress"><span>1 of 2</span></div></li></ul>
  <div class="jsy-date-time"><input type="date" class="jsy-text-input" aria-label="Day"><input type="time" class="jsy-text-input" aria-label="Time"></div>
  <ol class="jsy-reorder"><li><span class="jsy-reorder__handle" aria-hidden="true">⠿</span><strong class="jsy-reorder__label">North basin</strong></li></ol>
  <section class="jsy-toast-region" aria-label="Notifications"><div class="jsy-toast-region__stack"><div>Updated</div></div></section>
  <div class="jsy-segmented"><label><input type="radio" name="sample" checked>All</label><label><input type="radio" name="sample">Online</label></div>
  <div class="jsy-combobox"><ul class="jsy-combobox__list" role="listbox" aria-label="Stations"><li role="option" aria-selected="true">North basin</li></ul></div>
  <input class="jsy-file" type="file" aria-label="Attachments">
  <span class="jsy-status jsy-status--warning">Delayed</span>
  <span class="jsy-badge jsy-badge--positive">Saved</span>
  <progress class="jsy-progress" value="1" max="4" aria-label="Completed"></progress>
  <span class="jsy-spinner" aria-hidden="true"></span>
  <span class="jsy-skeleton jsy-skeleton--pulse" aria-hidden="true"></span>
  <div class="jsy-notice jsy-notice--error"><strong class="jsy-notice__title">Error</strong></div>
  <details class="jsy-disclosure"><summary>Details</summary>Readings</details>
  <button type="button" class="jsy-tabs__tab" role="tab" aria-selected="true">Overview</button>
  <dialog class="jsy-dialog jsy-dialog--drawer" aria-label="Details">
    <header class="jsy-dialog__header"><button class="jsy-button" type="button">Close</button></header>
  </dialog>
  <span class="jsy-tooltip" role="tooltip">Reading time</span>
  <div class="jsy-popover" popover>Local time</div>
  <div class="jsy-split-button">
    <button class="jsy-button" type="button">Select page</button>
    <button class="jsy-button" type="button" aria-haspopup="menu">More</button>
  </div>
  <div class="jsy-menu jsy-popover" popover role="menu" aria-label="Commands"><button type="button" role="menuitem">Select page</button></div>
  <dl class="jsy-metric jsy-metric--positive"><dt>Active</dt><dd>4</dd></dl>
  <dl class="jsy-facts jsy-facts--stacked"><div><dt>Area</dt><dd>East</dd></div></dl>
  <div class="jsy-table-scroll">
    <table class="jsy-table">
      <thead><tr><th scope="col" aria-sort="ascending"><button class="jsy-table__sort" type="button">Name</button></th></tr></thead>
      <tbody><tr><td class="jsy-table__number">12</td></tr></tbody>
    </table>
  </div>
  <nav class="jsy-pagination"><button type="button" class="jsy-pagination__page" aria-current="page">1</button></nav>
  <div class="jsy-shell">
    <div class="jsy-shell__body">
      <nav class="jsy-shell__sidebar jsy-navigation">
        <a class="jsy-navigation__item" href="#target" aria-current="page">Reports</a>
      </nav>
      <div class="jsy-shell__content">
        <meter class="jsy-meter" max="4" value="1" aria-label="Space">1 of 4</meter>
        <table class="jsy-table"><tbody><tr aria-current="true"><th scope="row">10:00</th><td>12 GB</td></tr></tbody></table>
        <svg class="jsy-sparkline" aria-hidden="true"><path class="jsy-trend__line" d="M0 5L2 4"/></svg>
        <ol class="jsy-timeline"><li><time>10:00</time>Opened</li></ol>
        <div class="jsy-log"><div class="jsy-log__entry"><time>10:00</time><strong>Link</strong><span>Ready</span></div></div>
        <nav class="jsy-breadcrumbs"><ol><li>Reports</li><li aria-current="page">Daily</li></ol></nav>
        <div class="jsy-toolbar">
          <div class="jsy-cluster">
            <button type="button" class="jsy-button jsy-button--primary">Review</button>
          </div>
        </div>
        <div class="jsy-plan">
          <ol class="jsy-steps"><li aria-current="step"><span class="jsy-steps__number">1</span>Plan</li></ol>
          <div class="jsy-plan__layout">
            <div class="jsy-comparison">
              <div class="jsy-comparison__row jsy-comparison__row--conflict">
                <strong class="jsy-comparison__field">Limit</strong>
                <dl class="jsy-comparison__values"><div><dt>Saved</dt><dd>4</dd></div><div><dt>Current</dt><dd>6</dd></div><div><dt>Proposed</dt><dd>8</dd></div></dl>
              </div>
            </div>
            <div class="jsy-plan__checks"><ul class="jsy-dependencies"><li>Service<ul class="jsy-dependencies__children"><li>Ready</li></ul></li></ul></div>
          </div>
        </div>
        <ul class="jsy-collection jsy-collection--branch">
          <li class="jsy-collection__row">
            <label class="jsy-collection__mark"><input type="checkbox" class="jsy-checkbox" aria-label="Select record" checked></label>
            <a class="jsy-collection__item" href="#target" aria-current="true">Snapshot<small>v3</small></a>
          </li>
        </ul>
        <div class="jsy-directory">
          <ul class="jsy-directory__list">
            <li><article class="jsy-card"><div class="jsy-card__body">
              <h3 class="jsy-card__title">Reports</h3>
              <div class="jsy-card__actions"><button type="button" class="jsy-button">Review</button></div>
            </div></article></li>
          </ul>
        </div>
        <section class="jsy-carousel">
          <header class="jsy-carousel__header"><h3>Places</h3></header>
          <ul class="jsy-carousel__track"><li>North basin</li><li>South quay</li></ul>
        </section>
        <div class="jsy-gallery">
          <figure class="jsy-figure">
            <div class="jsy-media"><video muted width="192" height="108"></video></div>
            <figcaption class="jsy-figure__caption">Inlet</figcaption>
          </figure>
        </div>
        <div class="jsy-playlist">
          <div class="jsy-playlist__layout">
            <section class="jsy-video">
              <h3 class="jsy-video__title">Episode</h3>
              <ol class="jsy-video__transcript"><li class="jsy-video__cue"><time>0:00</time> <span>Start</span></li></ol>
            </section>
            <a class="jsy-playlist__entry" href="#target" aria-current="true">Episode</a>
          </div>
        </div>
        <div class="jsy-document">
          <div class="jsy-document__layout">
            <div class="jsy-document__index">
              <details class="jsy-disclosure jsy-contents" open>
                <summary>Contents</summary>
                <ul><li><a href="#target" aria-current="location">Topic</a></li></ul>
              </details>
            </div>
            <div class="jsy-document__body jsy-reading">
              <section class="jsy-prose">
                <h2><a class="jsy-permalink" href="#target">Topic</a></h2>
                <p class="jsy-prose__lead">Introduction</p>
                <figure class="jsy-code">
                  <figcaption class="jsy-code__header">Example</figcaption>
                  <pre class="jsy-code__source"><code>const a = 1;</code></pre>
                </figure>
              </section>
              <nav class="jsy-sequence"><a href="#target" rel="next">Next</a></nav>
            </div>
          </div>
        </div>
        <div class="site">
          <header class="jsy-masthead">
            <div class="jsy-masthead__bar">
              <a class="jsy-identity" href="#target">Field notes</a>
              <nav class="jsy-masthead__links"><a href="#target" aria-current="page">Gallery</a></nav>
            </div>
          </header>
          <nav class="jsy-breadcrumbs"><ol><li><a href="#target">Home</a></li><li>Gallery</li></ol></nav>
          <footer class="jsy-footer">
            <div class="jsy-footer__main">
              <div class="jsy-footer__intro"><p>Notes</p></div>
              <nav class="jsy-footer__links jsy-link-groups">
                <div><p class="jsy-link-groups__title">Stations</p><ul><li><a href="#target">Charts</a></li></ul></div>
              </nav>
            </div>
            <div class="jsy-footer__base">Overview</div>
          </footer>
        </div>
        <div class="publication">
          <div class="jsy-cover jsy-cover--panorama">
            <div class="jsy-cover__layout">
              <div class="jsy-cover__copy"><h2 class="jsy-cover__title">Journal</h2></div>
              <div class="jsy-cover__media jsy-media">Illustration</div>
            </div>
          </div>
          <div class="jsy-featured">
            <div class="jsy-featured__layout">
              <article class="jsy-story jsy-story--lead">
                <div class="jsy-story__copy">
                  <h3 class="jsy-story__title"><a href="#target">Essay</a></h3>
                  <ul class="jsy-story__meta"><li>Autumn</li><li>Issue 1</li></ul>
                </div>
              </article>
              <div class="jsy-featured__support">
                <ul class="jsy-article-list"><li>First</li><li>Second</li></ul>
              </div>
            </div>
          </div>
        </div>
        <div class="places">
          <section class="jsy-place"><div class="jsy-place__layout">
            <div class="jsy-place__media">Illustration</div>
            <div class="jsy-place__body">
              <h2 class="jsy-place__title">Basin</h2>
              <dl class="jsy-facts jsy-facts--grid">
                <div><dt>Area</dt><dd>Coast</dd></div><div><dt>View</dt><dd>Light</dd></div>
              </dl>
            </div>
          </div></section>
          <ul class="jsy-overview">
            <li><span aria-current="page"><span class="jsy-overview__label">Basin<small>Here</small></span></span></li>
            <li><a href="#pier"><span class="jsy-overview__label">Pier</span></a></li>
          </ul>
        </div>
        <div class="journey">
          <ol class="jsy-itinerary">
            <li aria-current="step"><span class="jsy-itinerary__number">1</span>
              <div class="jsy-itinerary__body"><span class="jsy-itinerary__meta">Day 1</span>North basin</div>
            </li>
            <li><span class="jsy-itinerary__number">2</span><div class="jsy-itinerary__body">Harbour entrance</div></li>
          </ol>
          <ol class="jsy-visits"><li><a href="#target">
            <time datetime="2025-09-01">1 Sep 2025</time>
            <span class="jsy-visits__entry"><strong>First light</strong>North basin</span>
            <span class="jsy-visits__direction">→</span>
          </a></li></ol>
        </div>
        <section class="jsy-question">
          <div class="jsy-question__layout">
            <div class="jsy-question__context">One day</div>
            <div class="jsy-question__body">
              <strong class="jsy-question__prompt">Time from peak to peak?</strong>
              <div class="jsy-question__options">
                <label class="jsy-choice jsy-choice--card jsy-question__option--correct">
                  <input type="radio" class="jsy-radio" checked>
                  <span>12 hours<small class="jsy-question__result">Correct</small></span>
                </label>
              </div>
            </div>
          </div>
          <details class="jsy-answer-card jsy-answer-card--compact" open>
            <summary><span class="jsy-answer-card__prompt">Crest?</span><span class="jsy-answer-card__stub">Hide</span></summary>
            <div class="jsy-answer-card__body">A high point.</div>
          </details>
        </section>
        <nav class="jsy-page-directory" aria-label="Resources">
          <section class="jsy-page-directory__group">
            <h2 class="jsy-page-directory__heading">Reading</h2>
            <ul class="jsy-page-directory__list">
              <li><a class="jsy-page-directory__link" href="#form" aria-current="page">
                <span class="jsy-page-directory__title">Forms</span>
                <span class="jsy-page-directory__arrow" aria-hidden="true">→</span>
              </a></li>
            </ul>
          </section>
        </nav>
        <div class="jsy-setup">
          <div class="jsy-setup__layout">
            <ol class="jsy-features"><li><strong>Channels</strong><p>Stereo</p></li><li>Weight</li></ol>
            <div class="jsy-setup__summary">
              <div class="jsy-comparison jsy-comparison--options">
                <dl class="jsy-comparison__values jsy-comparison__values--pair">
                  <div><dt>Small</dt><dd>60 g</dd>
                    <dd><div class="jsy-media">
                      <svg aria-hidden="true" width="70" height="48"><rect x="12" y="12" width="40" height="24" rx="4"/></svg>
                      <a class="jsy-media__expand" href="#detail" aria-label="Enlarge small model"><span aria-hidden="true">+</span></a>
                    </div></dd>
                  </div>
                  <div><dt>Large</dt><dd>120 g</dd>
                    <dd><a class="jsy-media" href="#specs" aria-label="View specifications">
                      <svg aria-hidden="true" width="70" height="48"><rect x="4" y="4" width="60" height="40" rx="4"/></svg>
                    </a></dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </div>
        <section class="jsy-invitation jsy-invitation--accent">
          <div class="jsy-invitation__layout">
            <div class="jsy-invitation__media">Poster</div>
            <div class="jsy-invitation__body">
              <h2 class="jsy-invitation__title">Watch the tide</h2>
              <div class="jsy-actions"><a class="jsy-button" href="#target">Open film</a><a href="#target">Read</a></div>
            </div>
          </div>
        </section>
        <div class="jsy-panel-layout jsy-panel-layout--split">
          <div class="jsy-panel-layout__panes">
            <div class="jsy-panel-layout__list">Stations</div>
            <div class="jsy-panel-layout__detail">Properties</div>
          </div>
        </div>
        <div class="jsy-panel-layout">
          <div class="jsy-panel-layout__panes">
            <section class="jsy-panel-layout__list">
              <div class="jsy-record-list"><div class="jsy-record-list__layout">
                <div class="jsy-record-list__header" aria-hidden="true"><span></span><span>Folder</span><span>Copied to</span><span>State</span><span></span></div>
                <ul class="jsy-record-list__rows"><li class="jsy-record">
                  <span class="jsy-record__mark"><svg class="jsy-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M3 5h18v14H3z"/></svg></span>
                  <div class="jsy-record__title"><button type="button" class="jsy-record__open" aria-current="true">Reports</button><small>Readings / Daily</small></div>
                  <span class="jsy-record__detail">Archive disk</span>
                  <div class="jsy-record__state"><span class="jsy-status jsy-status--none">Never copied</span></div>
                  <div class="jsy-record__actions"><button type="button" class="jsy-button">Copy now</button></div>
                </li></ul>
              </div></div>
            </section>
            <section class="jsy-side-panel" hidden>
              <header class="jsy-side-panel__header"><h2 class="jsy-side-panel__title">Reports</h2></header>
              <div class="jsy-side-panel__body">Every day</div>
            </section>
          </div>
        </div>
      </div>
    </div>
  </div>
`;
const fixture = `<!doctype html><html lang="en"><title>Control checks</title><body>
  <main class="jsy" data-jsy-appearance="light">
    <form class="jsy-cluster" id="form">${controls}</form>
    <div class="jsy jsy-cluster" id="panel" data-jsy-density="compact"
      data-jsy-theme="blue" data-jsy-appearance="dark">${controls}</div>
    <div class="jsy-cluster" id="target">
      <button class="jsy-button" type="button" disabled aria-busy="true">Preparing</button>
      <button class="jsy-button" type="button" aria-pressed="true">Pin</button>
      <fieldset disabled>
        <button class="jsy-button" type="button">Unavailable</button>
      </fieldset>
      <textarea class="jsy-textarea" aria-invalid="true" aria-label="Notes"></textarea>
    </div>
    <button class="jsy-button" type="button" id="long">AReallyLongLabelThatMustWrapWithoutClippingText</button>
    <div id="feedback" class="jsy jsy-stack" data-jsy-density="compact">${feedback}</div>
  </main>
  <aside>${controls}${feedback}</aside>
</body></html>`;

async function measured(page, selector) {
  return page.locator(selector).evaluateAll((elements) =>
    elements.map((node) => {
      const css = getComputedStyle(node);
      return {
        // Firefox takes a size from two places on the page, so the same size differs in its last digits. The
        // smallest step of a layout is 1/64 of a pixel, so two decimals hide no difference.
        height: Number(node.getBoundingClientRect().height.toFixed(2)),
        width: Number(node.getBoundingClientRect().width.toFixed(2)),
        background: css.backgroundColor,
        color: css.color,
        min: css.minBlockSize,
        padding: css.padding,
        radius: css.borderRadius,
        border: css.border,
        cursor: css.cursor,
        display: css.display,
        font: css.fontSize,
      };
    }),
  );
}

async function checkOrder(browser, files, entries, touch = false) {
  // Compare stationary geometry. The live spinner's bounding box changes as it turns.
  const page = await browser.newPage({
    hasTouch: touch,
    reducedMotion: "reduce",
    viewport: { width: 1180, height: 840 },
  });
  try {
    await page.setContent(fixture);
    const groups =
      "aside :is(.jsy-gallery, .jsy-playlist, .jsy-document, .site, .publication, .places, .journey, .jsy-invitation, .jsy-setup, .jsy-question, .jsy-page-directory)";
    const unscoped = `aside > *, ${groups}, ${groups} *`;
    const outside = await measured(page, unscoped);
    for (const entry of entries) await page.addStyleTag({ path: files.get(`/${entry}`) });
    assert.deepEqual(await measured(page, unscoped), outside);
    assert.equal(
      await page
        .locator("#feedback .jsy-place")
        .evaluate((el) => getComputedStyle(el).containerType),
      "inline-size",
    );
    assert.equal(
      await page
        .locator("#feedback .jsy-itinerary > li")
        .first()
        .evaluate((el) => getComputedStyle(el).display),
      "grid",
    );
    assert.equal(
      await page
        .locator("#feedback .jsy-invitation")
        .evaluate((el) => getComputedStyle(el).containerType),
      "inline-size",
    );
    assert.equal(
      await page
        .locator("#feedback .jsy-setup__layout")
        .evaluate((el) => getComputedStyle(el).display),
      "grid",
    );
    assert.equal(
      await page
        .locator("#feedback .jsy-question__body")
        .evaluate((el) => getComputedStyle(el).containerType),
      "inline-size",
    );
    const rowControls = (id) =>
      measured(page, `#${id} > :not(.jsy-quantity), #${id} .jsy-quantity > *`);
    const models = "#feedback .jsy-comparison--options";
    const [enlarge, navigate] = await measured(page, `${models} a`);
    if (!touch) assert.equal(enlarge.cursor, "zoom-in");
    assert.notEqual(navigate.cursor, "zoom-in");
    assert.equal(await page.locator(`${models} .jsy-media__expand span`).isVisible(), touch);
    const regular = await rowControls("form");
    const compact = await rowControls("panel");
    for (const [row, height] of [
      [regular, 44],
      [compact, touch ? 44 : 36],
    ]) {
      for (const item of row) {
        assert.equal(item.min, `${height}px`);
        assert.equal(item.height, height);
      }
      assert.equal(row[0].background, row[1].background);
      assert.equal(row[0].color, row[1].color);
      assert.equal(row[3].width, height);
    }
    assert.equal(regular[0].background, "rgb(169, 62, 17)");
    assert.equal(compact[0].background, "rgb(140, 191, 250)");
    assert.equal((await measured(page, "#form svg"))[0].width, 18);
    assert.equal(
      await page
        .locator("#feedback input[type=file]")
        .evaluate((el) => getComputedStyle(el, "::file-selector-button").minBlockSize),
      touch ? "44px" : "36px",
    );
    const drawer = page.locator("#feedback dialog");
    for (const control of await measured(
      page,
      "#feedback .jsy-date-time input, #feedback .jsy-reorder__handle",
    )) {
      assert.ok(control.height >= (touch ? 44 : 36));
      assert.ok(control.width >= (touch ? 44 : 36));
    }
    assert.equal(
      await page
        .locator("#feedback .jsy-toast-region__stack")
        .evaluate((el) => getComputedStyle(el).overflowY),
      "auto",
    );
    const popup = page.locator("#feedback .jsy-menu");
    await popup.evaluate((el) => el.showPopover());
    const menu = await measured(page, "#feedback .jsy-split-button button, #feedback .jsy-menu");
    assert.match(menu[0].radius, / 0px 0px /);
    assert.match(menu[1].radius, /^0px .* 0px$/);
    for (const control of await measured(
      page,
      "#feedback .jsy-segmented label, #feedback [role=option], #feedback .jsy-menu [role=menuitem]",
    )) {
      assert.equal(control.height, touch ? 44 : 36);
      assert.ok(control.width >= (touch ? 44 : 36));
    }
    const [mark] = await measured(page, "#feedback .jsy-collection__mark");
    assert.ok(mark.height >= (touch ? 44 : 36));
    assert.ok(mark.width >= (touch ? 44 : 36));
    assert.ok(await drawer.isHidden());
    await popup.evaluate((el) => el.hidePopover());
    assert.equal(await page.locator("#feedback [popover]:visible").count(), 0);
    await drawer.evaluate((el) => el.showModal());
    const [summary] = await measured(page, "#feedback summary");
    assert.ok(summary.height >= (touch ? 44 : 36));
    for (const item of await measured(
      page,
      "#feedback button:not([role=menuitem], .jsy-tabs__tab, .jsy-record__open)",
    )) {
      assert.equal(item.height, touch ? 44 : 36);
    }
    const open = await measured(page, "#feedback dialog, #feedback dialog button");
    await drawer.evaluate((el) => el.close());
    await page.locator("#panel").evaluate((node) => (node.dataset.jsyDensity = "regular"));
    assert.equal((await measured(page, "#panel button"))[0].height, 44);
    assert.deepEqual(await rowControls("form"), regular);
    const states = await measured(page, "#target button");
    assert.equal(states[0].cursor, "progress");
    assert.equal(states[2].cursor, "not-allowed");
    const data = await measured(
      page,
      "#feedback dd, #feedback th, #feedback td, #feedback .jsy-pagination__page",
    );
    const toolbar = page.locator("#feedback .jsy-cluster");
    const command = await measured(page, "#feedback .jsy-toolbar button");
    await toolbar.evaluate((node) => node.parentElement.classList.remove("jsy-toolbar"));
    assert.deepEqual(await measured(page, "#feedback .jsy-cluster button"), command);
    await toolbar.evaluate((node) => node.parentElement.classList.add("jsy-toolbar"));
    return {
      regular,
      compact,
      menu,
      outcomes: await measured(page, "#feedback .jsy-outcomes *"),
      states,
      open,
      data,
      shell: await measured(page, "#feedback .jsy-shell *"),
      feedback: await measured(page, "#feedback > *"),
      media: await measured(page, "#feedback .jsy-gallery, #feedback .jsy-gallery *"),
      playlist: await measured(page, "#feedback .jsy-playlist, #feedback .jsy-playlist *"),
      reading: await measured(page, "#feedback .jsy-document, #feedback .jsy-document *"),
      site: await measured(page, "#feedback .site, #feedback .site *"),
      publication: await measured(page, "#feedback .publication, #feedback .publication *"),
      places: await measured(page, "#feedback .places, #feedback .places *"),
      journey: await measured(page, "#feedback .journey, #feedback .journey *"),
      invitation: await measured(page, "#feedback .jsy-invitation, #feedback .jsy-invitation *"),
      setup: await measured(page, "#feedback .jsy-setup, #feedback .jsy-setup *"),
      question: await measured(page, "#feedback .jsy-question, #feedback .jsy-question *"),
      directory: await measured(
        page,
        "#feedback .jsy-page-directory, #feedback .jsy-page-directory *",
      ),
    };
  } finally {
    await page.close();
  }
}

// The shadows that a person can see. A part can keep an empty place for one that it needs only sometimes.
const visible = (shadow) =>
  shadow
    .split(/,\s*(?![^(]*\))/)
    .filter((one) => !/^rgba\(.*, 0\) | 0px 0px 0px 0px( inset)?$/.test(one));

async function checkStates(page) {
  const styles = async (selector, key, pseudo = null) =>
    page
      .locator(selector)
      .evaluate((el, [property, part]) => getComputedStyle(el, part)[property], [key, pseudo]);
  await page.keyboard.press("Tab");
  assert.equal(await styles("#form > button:first-child", "outlineStyle"), "solid");
  // A wrong field and a button that is on have a thicker border: one more line inside, in its colour.
  for (const [name, selector] of [
    ["a wrong field", "#target textarea"],
    ["a button that is on", "[aria-pressed]"],
  ])
    assert.deepEqual(
      visible(await styles(selector, "boxShadow")),
      [`${await styles(selector, "borderTopColor")} 0px 0px 0px 1px inset`],
      `The border of ${name} isn't thicker`,
    );
  assert.equal(await styles("[aria-busy]", "animationName", "::before"), "jsy-button-wait");
  assert.equal(await styles("#feedback .jsy-spinner", "animationName"), "jsy-spin");
  assert.equal(await styles("#feedback .jsy-skeleton", "animationName", "::before"), "jsy-pulse");
  const number = "#feedback td.jsy-table__number";
  assert.equal(await styles(number, "textAlign"), "end");
  assert.equal(await styles(number, "fontVariantNumeric"), "tabular-nums");
  assert.notEqual(
    await styles('#feedback tr[aria-current="true"]', "backgroundColor"),
    await styles("#feedback .jsy-table-scroll tbody tr", "backgroundColor"),
  );
  assert.equal(await styles("#feedback .jsy-facts--stacked > div", "flexDirection"), "column");
  assert.equal(await styles("#feedback .jsy-facts--grid", "display"), "grid");
  assert.equal(await styles("#feedback .jsy-overview", "display"), "grid");
  assert.equal(await styles("#feedback .jsy-visits a", "display"), "grid");
  assert.equal(await styles("#feedback .jsy-actions", "display"), "flex");
  assert.equal(await styles("#feedback .jsy-features", "listStyleType"), "decimal-leading-zero");
  assert.equal(await styles("#feedback .jsy-answer-card summary", "display"), "grid");
  assert.equal(await styles("#feedback .jsy-page-directory__list", "display"), "grid");
  assert.equal(await styles("#feedback .jsy-page-directory__link", "display"), "flex");
  assert.notEqual(
    await styles("#feedback .jsy-page-directory__link", "backgroundColor"),
    "rgba(0, 0, 0, 0)",
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(await styles("#feedback .jsy-spinner", "animationName"), "none");
  assert.equal(await styles("#feedback .jsy-skeleton", "animationName", "::before"), "none");
  assert.notEqual(await styles("#feedback .jsy-skeleton", "backgroundColor"), "rgba(0, 0, 0, 0)");
  const toggle = '#form [role="switch"]';
  await page.locator(toggle).evaluate((el) => (el.dir = "rtl"));
  assert.equal(await styles(toggle, "translate", "::before"), "-18px");
  await page.locator(toggle).press("Space");
  assert.equal(await styles(toggle, "translate", "::before"), "none");
  assert.equal(await styles("[aria-busy]", "animationName", "::before"), "none");
  const button = page.locator("#form > button:first-child");
  const previous = await styles("#form > button:first-child", "backgroundColor");
  await button.hover();
  const hovered = await styles("#form > button:first-child", "backgroundColor");
  assert.notEqual(hovered, previous);
  await page.mouse.down();
  assert.notEqual(await styles("#form > button:first-child", "backgroundColor"), hovered);
  await page.mouse.up();
  await page.emulateMedia({ forcedColors: "active" });
  // Forced colours can add a Canvas backplate immediately behind each glyph.
  const canvas = await styles("main", "backgroundColor");
  for (const selector of [
    "#form button.jsy-button--primary",
    "#form a.jsy-button--primary",
    "#feedback .jsy-steps__number",
  ]) {
    assert.notEqual(await styles(selector, "color"), canvas, selector);
  }
  assert.notEqual(await styles("#feedback .jsy-file", "color", "::file-selector-button"), canvas);
  assert.equal(await styles("#target textarea", "borderStyle"), "dashed");
  assert.equal(await styles("[aria-pressed]", "borderStyle"), "double");
  assert.equal(await styles("#feedback .jsy-notice", "borderStyle"), "solid");
  assert.match(await styles("#feedback .jsy-pagination__page", "textDecorationLine"), /underline/);
  assert.equal(await styles("#feedback progress", "borderStyle"), "solid");
  if (forces("the switch keeps its own two colours"))
    assert.equal(await styles(toggle, "forcedColorAdjust"), "none");
  await page.setViewportSize({ width: 320, height: 740 });
  await page.locator("main").evaluate((el) => (el.dataset.jsyScale = "200"));
  assert.equal(await styles("#long", "fontSize"), "32px");
  assert.equal(await styles("aside video", "width"), "192px");
  assert.equal(
    await styles("main video", "width"),
    await styles("main .jsy-media:has(> video)", "width"),
  );
  assert.ok((await measured(page, "#long"))[0].height > 44);
  // The aside stands outside `.jsy` and keeps the looks of the browser. In WebKit its file field is wider than a phone.
  await page.locator("aside").evaluate((el) => el.remove());
  await fits(page);
}

// The styles of the buttons alone change the buttons and nothing else. The other styles follow, then the states.
async function checkAlone(browser, files, { states = false, broken = "" } = {}) {
  // A stylesheet that arrives late fades the colours. Measure the result, not the way there.
  const page = await browser.newPage({ reducedMotion: "reduce" });
  try {
    await page.setContent(fixture);
    await page.addStyleTag({ path: files.get("/foundation.css") });
    const plain = await measured(page, "#form > *");
    await page.addStyleTag({ path: files.get("/components/button.css") });
    if (!states) {
      const buttonsOnly = await measured(page, "#form > *");
      const full = await checkOrder(browser, files, ["all.css"]);
      assert.equal(buttonsOnly[0].background, full.regular[0].background);
      for (const i of [2, 4, 5, 6, 7, 8]) assert.deepEqual(buttonsOnly[i], plain[i]);
      return;
    }
    for (const name of components.filter((n) => n !== "components/button.css")) {
      await page.addStyleTag({ path: files.get(`/${name}`) });
    }
    if (broken) await page.addStyleTag({ content: broken });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await checkStates(page);
  } finally {
    await page.close();
  }
}

/** The steps for `runSteps`: every component in one page, from the installed stylesheets and without the guide. */
export function componentSteps(browser, files) {
  const order = (entries, touch) => checkOrder(browser, files, entries, touch);
  const states = (broken) => checkAlone(browser, files, { states: true, broken });
  const refuses = (broken, reason) => () => assert.rejects(states(broken), reason);
  const steps = {
    "single stylesheets": async () =>
      assert.deepEqual(await order(selective), await order(["all.css"])),
    "single stylesheets in reverse": async () =>
      assert.deepEqual(await order(selective.toReversed()), await order(["all.css"])),
    touch: () => order(selective, true),
    "buttons alone": () => checkAlone(browser, files),
    states: () => states(),
    "planted, a button that is on has its usual border": refuses(
      '.jsy button[aria-pressed="true"] { box-shadow: none }',
      /The border of a button that is on isn't thicker/,
    ),
    "planted, the line of a button that is on can't be seen": refuses(
      '.jsy button[aria-pressed="true"] { box-shadow: inset 0 0 0 1px transparent }',
      /The border of a button that is on isn't thicker/,
    ),
    "planted, a button that is on has a second line": refuses(
      '.jsy button[aria-pressed="true"] { box-shadow: inset 0 0 0 1px var(--_jsy-on), 0 0 0 1px var(--_jsy-on) }',
      /The border of a button that is on isn't thicker/,
    ),
    "planted, a wrong field has its usual border": refuses(
      '.jsy textarea[aria-invalid="true"] { box-shadow: none }',
      /The border of a wrong field isn't thicker/,
    ),
  };
  return Object.entries(steps).map(([name, run]) => ({
    name: `components: ${name}`,
    scripts: true,
    run,
  }));
}
