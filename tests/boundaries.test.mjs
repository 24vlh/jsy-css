import assert from "node:assert/strict";
import test from "node:test";
import { checkCss, checkExample } from "../scripts/boundaries.mjs";
import { checkStyles, withoutDemo } from "../scripts/guide.mjs";

test("native tags, public classes, semantic attributes and local imports work", () => {
  checkCss(
    '@import "../foundation.css"; :where(.jsy-panel :is(button[data-jsy-density], [aria-pressed]))::before {color: var(--jsy-text)}',
    "src/components/base.css",
  );
});
test("framework selectors fail, including inside pseudo-classes", () => {
  for (const selector of [
    "jsy-card-carousel > section",
    ":is(jsy-track, button)",
    "[jsyButton]",
    "[_ngcontent-x]",
    ":host",
    ":host-context(.x)",
    ".ng-valid",
    "::ng-deep .part",
  ]) {
    assert.throws(() => checkCss(`${selector} {display:block}`), /selector|class/);
  }
});
test("a rule asks for the full box, because older versions of Safari miss the first part in an empty one", () => {
  for (const selector of [
    ":where(.jsy .jsy-toast-region__stack:not(:has(> :not([hidden]))))",
    ":where(.jsy .jsy-button:not(.jsy-button--icon, :active, :has(svg, img)))",
    ":where(.jsy .jsy-card > div:not(:has(*)))",
  ])
    assert.throws(
      () => checkCss(`${selector} {display:none}`),
      /asks for something empty/,
      selector,
    );
  for (const fine of [
    ":where(.jsy .jsy-toast-region__stack:has(> :not([hidden])))",
    ":where(.jsy .jsy-calendar__month > tbody > tr > td:not(:has(.jsy-calendar__entry)))",
  ])
    checkCss(`${fine} {display:grid}`);
});
test("no selector outweighs another, because then the order of the layers would not decide", () => {
  for (const selector of [
    ":where(.jsy) .jsy-card",
    ":where(.jsy .jsy-card) > img",
    ":where(.jsy .jsy-card, .jsy .jsy-card > picture) > :is(img, .jsy-media)",
    ":where(.jsy .jsy-bell):hover",
    ":where(.jsy), .jsy-menu",
  ])
    assert.throws(() => checkCss(`${selector} {display:block}`), /outweighs/, selector);
  for (const fine of [
    ":where(.jsy .jsy-card:has(> img))",
    ":where(.jsy .jsy-bell)::after",
    ":where(.jsy .jsy-carousel)::scroll-button(*):hover",
  ])
    checkCss(`${fine} {display:block}`);
  checkCss("@keyframes turn {to {rotate:1turn}}");
});
test("foreign and out-of-tree styles cannot be imported", () => {
  for (const name of ["../elsewhere.css", "@angular/core", "https://example.invalid/a.css"]) {
    assert.throws(() => checkCss(`@import "${name}";`), /Imports/);
  }
});
test("an example sets JSY properties and brings no styling of its own", () => {
  const file = "docs/examples/files.html";
  checkExample('<div class="jsy-grid" style="--jsy-column-min:26em;--stop-x:4%">', file);
  checkExample('<i style="background:var(--jsy-color-info)">', "docs/examples/colour.html");
  for (const style of [
    "margin:0",
    "--jsy-column-min:26em;gap:1em",
    "color:var(--jsy-color-action)",
  ]) {
    assert.throws(() => checkExample(`<div style="${style}">`, file), /needs a JSY class/);
  }
});
test("a page takes in an example without the parts for its own page only", () => {
  const part = '<label class="jsy-switch" data-demo hidden><input> Pretend</label>\n  ';
  assert.equal(withoutDemo(`<p>One</p>${part}<p>Two</p>`), "<p>One</p><p>Two</p>");
  assert.equal(withoutDemo(`${part}<p>One</p>${part}<p>Two</p>`), "<p>One</p><p>Two</p>");
  assert.equal(withoutDemo("<label>data-demo</label>"), "<label>data-demo</label>");
  // The first end belongs to the inner one, and the rest would stay on the page.
  const inside = "<div data-demo><div>One</div><script>stays()</script></div>";
  assert.throws(() => withoutDemo(inside), /holds another div/);
  assert.throws(() => withoutDemo("<div data-demo>One"), /has no end/);
});
test("an example loads the stylesheet of every JSY class that it uses", () => {
  const files = new Map([
    ["all.css", Buffer.from(".jsy-stack{} .jsy-chip{} .jsy-chip__remove{}")],
    ["foundation.css", Buffer.from(".jsy-stack{}")],
    ["components/chip.css", Buffer.from(".jsy-chip{} .jsy-chip__remove{}")],
  ]);
  const page = (...sheets) =>
    `${sheets.map((file) => `<link rel="stylesheet" href="./${file}">`).join("")}
    <p class="jsy-stack my-own"><b class="jsy-chip"></b></p>`;
  files.set("example-chips.html", Buffer.from(page("foundation.css", "components/chip.css")));
  checkStyles(files);
  files.set("example-chips.html", Buffer.from(page("foundation.css")));
  assert.throws(() => checkStyles(files), /example-chips\.html needs the stylesheet of jsy-chip$/);
  // A class that exists nowhere, in a page and in the code that somebody copies.
  files.delete("example-chips.html");
  for (const wrong of [
    '<i class="jsy-chipp">',
    '<pre>&lt;i class=<span class="text">&quot;jsy jsy-chipp&quot;</span>&gt;</pre>',
  ]) {
    files.set("chips.html", wrong);
    assert.throws(() => checkStyles(files), /chips\.html uses jsy-chipp, which has no styles$/);
  }
});
