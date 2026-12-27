import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { test } from "node:test";
import { reach } from "../scripts/reach.mjs";

const why = (selector) => reach(`${selector} { color: red }`).flatMap((rule) => rule.why);

test("no rule makes a long page slow", async () => {
  const source = new URL("../src/", import.meta.url);
  const slow = [];
  for (const file of await readdir(source, { recursive: true }))
    if (file.endsWith(".css"))
      for (const rule of reach(await readFile(new URL(file, source), "utf8"), file))
        slow.push(`${file}:${rule.line} ${rule.why} ${rule.selector}`);
  assert.deepEqual(slow, []);
});

test("a rule that asks and then styles anything else is found", () => {
  for (const selector of [
    ":where(.jsy .list:has(> li:nth-child(20)) > li)",
    ":where(.jsy:has(.bar) *)",
    ":where(.jsy:has(.bar) :is(.name, button))",
    ":where(.jsy .row:has(> .button) > :not(.mark))",
    ":where(.jsy .labels:has(> :nth-child(10)) > :nth-child(even))",
    ":where(.jsy :where(.group:has(.clear) > input))::before",
  ])
    assert.deepEqual(why(selector), ["page"], selector);
});

test("a question about the neighbours is found when nothing stands before it", () => {
  assert.deepEqual(why(":where(.jsy .list > li:has(~ li:not([hidden])))"), ["asked", "later"]);
  assert.deepEqual(why(":where(.jsy :has(+ .button))"), ["asked"]);
  assert.deepEqual(why(":where(.jsy .bar ~ *)"), ["walk"]);
  assert.deepEqual(why(":where(.jsy .table > tr:not([hidden]) ~ tr)"), ["walk"]);
});

test("a part of every row that follows a question is found, and a part that stands once is free", () => {
  assert.deepEqual(why(":where(.jsy .row:has(:checked) .row__name)"), ["each"]);
  assert.deepEqual(why(":where(.jsy .row:not(:has(.sign)) :is(a, button).jsy-button)"), ["each"]);
  assert.deepEqual(why(":where(.jsy .jsy-shell__body:has(> .menu) > .jsy-shell__content)"), []);
});

test("a row that asks for a later one is found, and the last one of its kind is free", () => {
  assert.deepEqual(why(":where(:where(.jsy .list > li):has(~ li:not([hidden])))::after"), [
    "later",
  ]);
  assert.deepEqual(why(":where(.jsy .list > .entry:not(:has(~ .entry)))"), ["later"]);
  assert.deepEqual(why(":where(.jsy .list > li:nth-last-child(1 of li:not([hidden])))"), []);
});

test("a neighbour without a name in front of the others is found", () => {
  assert.deepEqual(why(":where(.jsy .bar:has(.panel) ~ .jsy-shell__footer)"), []);
  assert.deepEqual(why(":where(.jsy :has(.panel) ~ .jsy-shell__footer)"), ["after"]);
  assert.deepEqual(why(":where(.jsy :is(.menu, :not([class])) ~ .jsy-shell__content)"), ["after"]);
});

test("a neighbour that could be anything is found, and with its parent in front it is free", () => {
  assert.deepEqual(why(":where(.jsy .text > * + *)"), ["beside"]);
  assert.deepEqual(why(":where(.jsy .text > * + :not(dialog))"), ["beside"]);
  assert.deepEqual(why(":where(.jsy .switch:not([hidden]) + *)"), ["beside"]);
  assert.deepEqual(why(":where(.jsy .name + *)"), ["beside"]);
  assert.deepEqual(why(":where(:where(.jsy .text > *):is(* + *))"), ["beside"]);
  assert.deepEqual(why(":where(:where(.jsy .text > *):is(section + *))"), ["beside"]);
  assert.deepEqual(why(":where(:where(.jsy .text > *):is(.name + *))"), []);
  assert.deepEqual(why(":where(.jsy .text > :not(:first-child, dialog))"), []);
  assert.deepEqual(why(":where(.jsy .text > li + li)"), []);
});

test("the same rules with a name in front, or with a value that the others read, are free", () => {
  for (const selector of [
    ":where(.jsy .list:has(> li:nth-child(20)))",
    ":where(.jsy :has(> .bar))",
    ":where(:where(.jsy .list > *):is(.bar ~ *))",
    ":where(.jsy .bar ~ .name)",
  ])
    assert.deepEqual(why(selector), [], selector);
});
