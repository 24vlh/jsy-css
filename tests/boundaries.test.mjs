import assert from "node:assert/strict";
import test from "node:test";
import { checkCss } from "../scripts/boundaries.mjs";

test("native tags, public classes, semantic attributes and local imports work", () => {
  checkCss(
    '@import "../foundation.css"; .jsy-panel :where(button[data-jsy-density], [aria-pressed]) {color: var(--jsy-text)}',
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
test("foreign and out-of-tree styles cannot be imported", () => {
  for (const name of ["../elsewhere.css", "@angular/core", "https://example.invalid/a.css"]) {
    assert.throws(() => checkCss(`@import "${name}";`), /Imports/);
  }
});
