import assert from "node:assert/strict";
import test from "node:test";
import { compact, filedSelector, shortValue } from "../scripts/compact.mjs";
import { differences } from "../scripts/compare.mjs";

test("a selector that ends with a choice becomes selectors that end with a name", () => {
  for (const [before, after] of [
    [":where(.jsy :is(.a, .b))", ":where(.jsy .a),:where(.jsy .b)"],
    [":where(.jsy .a, .jsy button:not(.b, .c))", ":where(.jsy .a),:where(.jsy button:not(.b, .c))"],
    [
      ":where(.jsy .a > :is(td, th))::after",
      ":where(.jsy .a > td)::after,:where(.jsy .a > th)::after",
    ],
    [':where(.jsy :is(.a[title="x, (y"], h1))', ':where(.jsy .a[title="x, (y"]),:where(.jsy h1)'],
    [":where(html), :where(.jsy :is(h1, h2))", ":where(html),:where(.jsy h1),:where(.jsy h2)"],
  ])
    assert.equal(filedSelector(before), after);
});

test("a selector stays when it would say something else, or when nothing is won", () => {
  for (const selector of [
    ":where(.jsy .a)",
    // Its parts have parents of their own, which need not stand below the first part.
    ":where(.jsy > :is(.a .b, .c))",
    // One part has no name, so a browser asks every element anyway.
    ":where(.jsy :is(.a, [tabindex]))",
    ":where(.jsy, .jsy *)",
    // The choice is not the whole end.
    ":where(.jsy :is(.a, .b):hover)",
    ":where(.jsy :is(.a, .b) > .c)",
    ":where(.jsy, .jsy *):where(.a, .b)",
    // It has a weight of its own, and each part has another.
    ".jsy :is(.a, h1)",
  ])
    assert.equal(filedSelector(selector), selector);
});

test("a value loses only the spaces that nothing needs", () => {
  assert.equal(
    shortValue('calc( 100% / (var(--a, 16 / 9)) - 0.5em * 2 + 1.05px ) "a , b"'),
    'calc(100%/(var(--a,16/9)) - .5em*2 + 1.05px) "a , b"',
  );
});

test("blocks of one layer that follow each other become one, and others keep their place", () => {
  assert.equal(
    compact("@layer a{.b{c:d}}@layer a{.e{f:g}}@layer h{.i{--j: ;}}@layer a{.k{l:m}}"),
    "@layer a{.b{c:d}.e{f:g}}@layer h{.i{--j: ;}}@layer a{.k{l:m}}",
  );
  assert.equal(compact("@keyframes a{from,to{b:c}}"), "@keyframes a{from,to{b:c}}");
});

test("the comparison with the source notices a selector that was split wrongly", async () => {
  const { readFileSync } = await import("node:fs");
  const name = "src/components/table.css";
  const right = compact(readFileSync(name, "utf8").replace(/@import[^;]+;/, ""));
  assert.deepEqual(differences(name, right), []);
  const pair = ":where(.jsy .jsy-table>:last-child>tr:last-child>th),";
  const built = right.replace(/ ?> ?/g, ">");
  assert.ok(built.includes(pair), "The example is no longer in the table");
  assert.deepEqual(differences(name, built), []);
  assert.ok(differences(name, built.replace(pair, "")).length);
  assert.ok(differences(name, built.replace(pair, pair.replace(">th", ">.th"))).length);
});
