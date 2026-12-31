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
    ":where(.jsy .labels:has(> li:nth-child(10)) > li:nth-child(even))",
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

test("a question that Firefox and Safari ask again for everything that comes is found", () => {
  const plain = [
    ":where(.jsy .bar:has(~ * .panel))",
    ":where(.jsy :where(.labels > *):is(:nth-child(n + 7), :has(~ :not([hidden]))))",
    ":where(.jsy .page:has(> .bar ~ * .panel) > .bar)",
  ];
  for (const selector of plain) assert.ok(why(selector).includes("along"), selector);
  assert.deepEqual(why(":where(.jsy .page:has(> * .panel) > .jsy-shell__header)"), []);
});

test("children that are counted inside of a question are found, and with a tag or by neighbours it is free", () => {
  assert.deepEqual(why(":where(.jsy .rest:not(:has(> :nth-child(4))))"), ["count"]);
  assert.deepEqual(why(":where(.jsy .rest:has(> :first-child:nth-last-child(-n + 5)))"), ["count"]);
  assert.deepEqual(why(":where(.jsy .labels:has(~ :nth-child(10)))"), ["along", "count", "later"]);
  assert.deepEqual(why(":where(.jsy .rest:not(:has(> * + * + * + *)))"), []);
  assert.deepEqual(why(":where(.jsy .labels:has(> span:nth-child(10)))"), []);
});

test("an only child is asked for by its own class", () => {
  assert.deepEqual(why(":where(.jsy *:has(> :not([class]) > :is(.bar, .menu):only-child))"), [
    "only",
  ]);
  assert.deepEqual(
    why(
      ":where(.jsy *:has(> :not([class]) > .bar:only-child, > :not([class]) > .menu:only-child))",
    ),
    [],
  );
  assert.deepEqual(why(":where(.jsy :not([class]):has(> :is(.bar, .menu):only-child))"), []);
});

test("a counted child without a name or a tag before it is found", () => {
  assert.deepEqual(why(":where(.jsy .table > tr > :nth-last-child(1 of :not([hidden])))::after"), [
    "nth",
  ]);
  assert.deepEqual(why(":where(.jsy :is(.bar, .legend) > :nth-child(6n + 1))"), ["nth"]);
  assert.deepEqual(why(":where(:where(.jsy :is(.bar, .legend) > *):nth-child(6n + 1))"), []);
  assert.deepEqual(why(":where(.jsy .table > tr > td:nth-last-child(1 of :not([hidden])))"), []);
  assert.deepEqual(why(":where(.jsy .table > tr > :is(td, th):nth-last-child(2))"), []);
  assert.deepEqual(
    why(":where(.jsy .list > .entry:not(:nth-last-child(1 of :not([hidden]))))"),
    [],
  );
});

test("rows that are counted in every table are found, and with their table in front they are free", () => {
  assert.deepEqual(why(":where(.jsy .jsy-manual__table tr:nth-child(even))"), ["rows"]);
  assert.deepEqual(why(":where(:where(.jsy .jsy-manual__table tr):nth-child(even))"), []);
});

test("what follows a part in any stack is found, and the part itself is free", () => {
  assert.deepEqual(why(":where(:where(.jsy .jsy-stack > *):is(.jsy-steps--list + *))"), ["stack"]);
  const part = ".jsy-steps--list:not(:nth-last-child(1 of :not([hidden])))";
  assert.deepEqual(why(`:where(.jsy .jsy-stack > ${part})`), []);
});
