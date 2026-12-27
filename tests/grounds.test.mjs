import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import postcss from "postcss";

const group = "var(--jsy-color-group)";
// These hold one text and its buttons. No other group can stand in them.
const texts = [".jsy .jsy-code", ".jsy .jsy-copy", ".jsy .jsy-log"];

const canvas = "var(--jsy-color-canvas)";
const soft = "var(--jsy-color-surface-soft)";
const words = (text) => text.replaceAll(/\s+/g, " ").trim();
const query = (at) => at.type === "atrule" && at.name === "container" && words(at.params);

test("what stands on the ground of a group never has the same colour", async () => {
  const forgotten = [];
  for (const name of await readdir("src", { recursive: true })) {
    if (!name.endsWith(".css")) continue;
    const root = postcss.parse(await readFile(`src/${name}`, "utf8"));
    const value = (rule, property) =>
      rule.nodes.findLast(({ prop }) => prop === property)?.value ?? null;
    root.walkRules((rule) => {
      const painted = value(rule, "background-color") ?? value(rule, "background");
      const part = words(/^:where\((.*)\)$/s.exec(rule.selector)?.[1] ?? "");
      if (painted !== group || texts.includes(part)) return;
      const block = /\.jsy-(?!sr)[a-z_-]+/.exec(part.replace(/^\.jsy /, ""))?.[0];
      // On a soft part the next one is light, and on a light part it is soft again.
      let light = false;
      let again = false;
      root.walkRules((other) => {
        if (!words(other.selector).includes(" > *") || !other.selector.includes(block)) return;
        const next = value(other, "--jsy-color-group");
        if (query(other.parent) === `style(${group.slice(4, -1)}: ${canvas})`)
          again ||= next === soft;
        else light ||= next === canvas;
      });
      if (value(rule, "--jsy-color-ground") !== group || !light || !again)
        forgotten.push(`${name}: ${part}`);
    });
  }
  assert.deepEqual(forgotten, []);
});

test("a window above the page is a sheet of its own", async () => {
  for (const [name, part] of [
    ["dialog", ".jsy dialog.jsy-dialog"],
    ["popover", ".jsy .jsy-popover[popover]"],
  ]) {
    const root = postcss.parse(await readFile(`src/components/${name}.css`, "utf8"));
    const said = {};
    root.walkRules((rule) => {
      const selector = words(rule.selector);
      if (selector === `:where(${part})`)
        rule.walkDecls(/^(background|--jsy-color-ground)$/, ({ prop, value }) => {
          said[prop] = value;
        });
      if (selector === `:where(${part} > *)`)
        rule.walkDecls("--jsy-color-group", ({ value }) => {
          said.group = value;
        });
    });
    assert.equal(said["--jsy-color-ground"], said.background, name);
    assert.equal(said.group, soft, name);
  }
});
