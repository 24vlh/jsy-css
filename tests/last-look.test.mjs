import assert from "node:assert/strict";
import test from "node:test";
import { styledBy, unstyled } from "./last-look.mjs";

const all = styledBy(`
  @layer jsy.components {
    :where(.jsy .jsy-toolbar) { color: red }
    :where(.jsy :is(button, a).jsy-button):hover { color: red }
    :where(.jsy .jsy-media--crop > img, .jsy .jsy-media--crop > picture > img) { color: red }
    :where(.jsy .jsy-place .jsy-place__media.jsy-media--crop) { color: red }
    :where(.jsy .jsy-list > li:not(.jsy-list__end)) { color: red }
  }
  @layer jsy.joins { :where(.jsy .jsy-toolbar > .jsy-word) { color: red } }
`);

test("a rule belongs to the part that it changes, and an element without a name to the part around it", () => {
  assert.deepEqual([...all].sort(), [
    "jsy-button",
    "jsy-list",
    "jsy-media--crop",
    "jsy-place__media",
    "jsy-toolbar",
  ]);
});

test("a part is bare when the page has no rule of its own for it", () => {
  const bare = (used, ...selectors) => unstyled({ hidden: false, selectors, used }, all);
  const button = ":where(.jsy .jsy-toolbar > .jsy-button)";
  assert.deepEqual(bare(["jsy-toolbar", "jsy-button"], button), ["jsy-toolbar"]);
  assert.deepEqual(bare(["jsy-media--crop"], ":where(.jsy .jsy-media--crop > img)"), []);
  assert.deepEqual(bare(["jsy-media--crop"], ":where(.jsy .jsy-toolbar)"), ["jsy-media--crop"]);
  // A name that the library doesn't have is a matter for another check, and so is a page without our styles.
  assert.deepEqual(bare(["mine"], button), []);
  assert.deepEqual(bare(["jsy-toolbar"], ".mine"), []);
});
