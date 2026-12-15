import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { printFiles } from "../scripts/figures.mjs";
import films from "../scripts/films.json" with { type: "json" };
import fonts from "../scripts/fonts.json" with { type: "json" };
import prints from "../scripts/prints.json" with { type: "json" };

test("video and poster bytes are pinned in both the checkout and guide", () => {
  assert.equal(Object.keys(films).length, 6);
  for (const path of Object.keys(films)) {
    const bytes = readFileSync(`docs/${path}`);
    assertPublicFile(path, bytes);
    assertPublicFile(`docs/${path}`, bytes);
    assert.throws(() => assertPublicFile(`other/${path}`, bytes), /Unreviewed/);
    bytes[1] ^= 1;
    assert.throws(() => assertPublicFile(path, bytes), /Unreviewed/);
    assert.throws(() => assertPublicFile(`docs/${path}`, bytes), /Unreviewed/);
  }
});

import { assertPublicFile } from "../scripts/privacy.mjs";

test("the guide accepts each reviewed print only at its matching path", () => {
  const files = printFiles();
  assert.equal(files.length, 6);
  assert.deepEqual(
    files.map(([path]) => path),
    Object.keys(prints),
  );
  for (const [path, svg] of files) {
    const bytes = Buffer.from(svg);
    assertPublicFile(path, bytes);
    assert.throws(() => assertPublicFile(`copy/${path}`, bytes), /Unreviewed/);
    bytes[0] ^= 1;
    assert.throws(() => assertPublicFile(path, bytes), /Unreviewed/);
  }
});

test("the approved fonts and licence require both the reviewed path and exact bytes", () => {
  assert.equal(Object.keys(fonts).length, 4);
  for (const name of Object.keys(fonts)) {
    const data = readFileSync(name);
    assertPublicFile(name, data);
    if (name.endsWith(".ttf"))
      assert.throws(() => assertPublicFile("other.ttf", data), /Unreviewed/);
    data[0] ^= 1;
    assert.throws(() => assertPublicFile(name, data), /Unreviewed/);
  }
});

test("ordinary files, package scopes and relative links are allowed", () => {
  assertPublicFile("docs/demo.md", Buffer.from("@example/package ./images/banner"));
});
test("private files and unreviewed artwork are rejected even when nested", () => {
  for (const name of [
    "docs/.tmp/a",
    "a/.codex-work/note",
    "private/draft",
    "app/.env.local",
    "logo.svg",
  ]) {
    assert.throws(() => assertPublicFile(name, Buffer.from("data")), /Restricted|Unreviewed/);
  }
  assert.throws(() => assertPublicFile("sample.txt", Buffer.from([0, 1, 2])), /binary/);
});
test("sensitive content is rejected without echoing it", () => {
  for (const input of [
    ["", "home", "example", "demo"].join("/"),
    ["C:", "Users", "example"].join("\\"),
    ["test", "example.invalid"].join("@"),
    `ghp_${"x".repeat(36)}`,
    ["-----BEGIN", "PRIVATE KEY-----"].join(" "),
  ]) {
    assert.throws(
      () => assertPublicFile("guide.md", Buffer.from(input)),
      (error) => /path|address|credential/.test(error.message) && !error.message.includes(input),
    );
  }
});
