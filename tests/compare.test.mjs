import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { transform } from "esbuild";
import { declarations, differences, fragile, result } from "../scripts/compare.mjs";

const name = "src/components/tally.css";
const source = readFileSync(name, "utf8").replace(/@import[^;]+;/, "");

test("a package without spaces and comments says the same as its source", async () => {
  const { code } = await transform(source, { loader: "css", minifyWhitespace: true });
  assert.ok(code.length < source.length);
  assert.deepEqual(differences(name, code), []);
});

test("a rule, a declaration or a value that the package lost is found", () => {
  const [, first] = source.match(/( {2}:where\(\.jsy \.jsy-tally\) \{[\s\S]*?\n {2}\}\n)/);
  for (const [lost, kept] of [
    [first, ""],
    ["    overflow: clip;\n", ""],
    ["min(0.25rem,", "min(0.5rem,"],
    ["@media (forced-colors: active)", "@media (forced-colors: none)"],
    ["display: flex;", "display: grid;"],
  ]) {
    assert.ok(source.includes(lost), lost);
    assert.ok(differences(name, source.replace(lost, kept)).length, `Found without ${lost}`);
  }
});

test("a space that means “inside of” is part of a selector", () => {
  const read = (selector) => declarations(`${selector} { color: red }`)[0];
  assert.notEqual(read(":where(.jsy .a :hover)"), read(":where(.jsy .a:hover)"));
  assert.notEqual(read(":where(.jsy .a [hidden])"), read(":where(.jsy .a[hidden])"));
  assert.equal(read(":where( .jsy .a  >  .b , .c )"), read(":where(.jsy .a>.b,.c)"));
});

test("the declarations are read in their order, inside every rule around them", () => {
  assert.deepEqual(declarations("@layer a { @media print { .b , .c { color : red } } }"), [
    "@layer a { @media print { .b,.c { color: red",
  ]);
});

test("a sum has the same result however it is written", () => {
  const same = (a, b) => assert.ok(Math.abs(result(a)[0] - result(b)[0]) < 1e-9, `${a} and ${b}`);
  same("calc(2 * (1rem + var(--gap)))", "calc(2rem + 2 * var(--gap))");
  same("calc(var(--x, 1px) * .5)", "calc(var(--x, 1px) / 2)");
  same("clamp(1px, 5px, 3px)", "3px");
  same("max(1em, 2em) - -1em", "3em");
});

test("a value that another minifier breaks does not enter the package", async () => {
  const broken = "a{width:calc(min(1, var(--part, 0)) * 0.25rem)}";
  assert.deepEqual(await fragile(broken), ["calc(min(1, var(--part, 0)) * 0.25rem)"]);
  assert.deepEqual(await fragile("a{width:min(0.25rem, var(--part, 0) * 1rem)}"), []);
});
