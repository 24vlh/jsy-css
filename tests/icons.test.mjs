import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { iconFiles, iconSets } from "../scripts/icons.mjs";
import { assertPublicFile } from "../scripts/privacy.mjs";

test("Icon sets preserve keys and drawings across catalogue, JSON and SVG", () => {
  const all = new Map();
  for (const [name, icons] of Object.entries(iconSets)) {
    const sprite = iconFiles[`icons/${name}.svg`];
    assert.deepEqual(JSON.parse(iconFiles[`icons/${name}.json`]), icons);
    for (const [id, icon] of Object.entries(icons)) {
      assert.match(id, /^[a-z][A-Za-z0-9]*$/);
      if (all.has(id)) assert.deepEqual(all.get(id), icon);
      all.set(id, icon);
      const symbol = sprite.split(`<symbol id="${id}"`)[1].split("</symbol>")[0];
      assert.ok(symbol.includes(`d="${icon.d}"`));
      assert.ok(symbol.includes(`d="${icon.surface}"`));
      assert.equal(symbol.includes('<path fill="currentColor" stroke="none" d='), icon.solid);
    }
  }
  assert.equal(all.size, 159);
  assert.equal(Object.keys(iconSets.core).length, 107);
  // Every app needs these, so no app has to load a second set for them.
  for (const id of ["notifications", "calendar", "mail", "refresh", "hint", "question"])
    assert.ok(iconSets.core[id], id);
  const controls = [
    iconSets.desktop.start,
    iconSets.desktop.stop,
    iconSets.core.play,
    iconSets.core.pause,
  ];
  assert.ok(controls.every((entry) => entry.solid));
  assert.equal(new Set(controls.map((entry) => entry.d)).size, controls.length);
  assert.ok(iconSets.core.contrast.solid);
  assert.ok(iconSets.desktop.backup && iconSets.desktop.restore && iconSets.desktop.clone);
  assert.ok(iconSets.desktop.fileBackup && iconSets.desktop.openTerminal);
  const { backup, fileBackup, download, restore, clone, copy, driveCheck, diskLock } =
    iconSets.desktop;
  assert.equal(
    new Set(
      [backup, fileBackup, download, restore, clone, copy, driveCheck, diskLock].map(
        (icon) => icon.d,
      ),
    ).size,
    8,
  );
  assert.ok(iconSets.saas.apiToken && iconSets.website.mapPin && iconSets.social.liveStream);
  assert.equal(iconSets.website.backup, undefined);
  for (const [name, content] of Object.entries(iconFiles)) {
    assertPublicFile(name, Buffer.from(content));
    assert.throws(() => assertPublicFile(name, Buffer.from(`${content} `)), /Unreviewed icon set/);
  }
});

test("Every icon is also a named export with a type", async () => {
  for (const [name, icons] of Object.entries(iconSets)) {
    const code = Buffer.from(iconFiles[`icons/${name}.js`]).toString("base64");
    const module = await import(`data:text/javascript;base64,${code}`);
    const types = iconFiles[`icons/${name}.d.ts`];
    assert.equal(Object.keys(module).length, Object.keys(icons).length);
    for (const [id, icon] of Object.entries(icons)) {
      assert.deepEqual(module[`${id}Icon`], icon);
      assert.ok(types.includes(`export declare const ${id}Icon: JsyIcon;`));
    }
  }
});

test("The signs of a state are the drawings of the icons", async () => {
  const css = await readFile(new URL("../src/tokens/signs.css", import.meta.url), "utf8");
  const { check, warning, error, information, question, pending, neverDone } = iconSets.core;
  const signs = {
    positive: check,
    warning,
    negative: error,
    information,
    asked: question,
    waiting: pending,
  };
  for (const [name, icon] of Object.entries(signs)) {
    assert.ok(css.includes(` d='${icon.d}'`), name);
    assert.ok(
      css.split(`--_jsy-fill-${name}: url(`)[1].split(";")[0].includes(` d='${icon.surface}'`),
      name,
    );
    // Contrast and forced colours leave the soft fill out.
    assert.equal(css.split(`--_jsy-fill-${name}: none;`).length, 3, name);
  }
  assert.ok(css.split("--jsy-sign-none: ")[1].includes(` d='${neverDone.d}'`));
});
