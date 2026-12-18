import assert from "node:assert/strict";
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
  assert.equal(all.size, 144);
  assert.equal(Object.keys(iconSets.core).length, 88);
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
