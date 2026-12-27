import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import test from "node:test";
import postcss from "postcss";

// These stand for a picture, a value in a drawing or a place to press. No words are beside them.
const apart = [
  ".jsy-upload__preview",
  ".jsy-chart__point",
  ".jsy-carousel__track--dots > li)::scroll-marker",
];

test("A sign grows with the words beside it", () => {
  const fixed = [];
  for (const file of globSync("src/**/*.css"))
    postcss.parse(readFileSync(file, "utf8")).walkRules((rule) => {
      if (apart.some((part) => rule.selector.includes(part))) return;
      const values = Object.fromEntries(
        rule.nodes.filter(({ type }) => type === "decl").map(({ prop, value }) => [prop, value]),
      );
      // One pixel hides words that only a screen reader reads.
      const square =
        values["inline-size"] === values["block-size"] &&
        values["block-size"] !== "1px" &&
        values["block-size"];
      for (const size of [values["--jsy-icon-size"], square])
        if (/^[\d.]+(?:rem|px)$/.test(size || "")) fixed.push(`${file} ${rule.selector} ${size}`);
    });
  assert.deepEqual(fixed, []);
});
