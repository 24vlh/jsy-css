import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { promisify } from "node:util";
import { entries } from "tar";
import { verifyFoundations } from "../tests/foundations.browser.mjs";
import { checkCss } from "./boundaries.mjs";
import fonts from "./fonts.json" with { type: "json" };
import { iconFiles } from "./icons.mjs";
import { assertPublicFile } from "./privacy.mjs";

const run = promisify(execFile);
const packageName = "@24vlh/jsy-css";
const exports = [
  "all.css",
  "developer.css",
  "foundation.css",
  "fonts.css",
  "components/icon.css",
  "components/button.css",
  "components/link.css",
  "components/field.css",
  "components/choice.css",
  "components/combobox.css",
  "components/segmented.css",
  "components/chip.css",
  "components/date-time.css",
  "components/reorder.css",
  "components/toast.css",
  "components/switch.css",
  "components/quantity.css",
  "components/file.css",
  "components/status.css",
  "components/progress.css",
  "components/outcomes.css",
  "components/notice.css",
  "components/disclosure.css",
  "components/tabs.css",
  "components/dialog.css",
  "components/tooltip.css",
  "components/popover.css",
  "components/menu.css",
  "components/data.css",
  "components/table.css",
  "components/pagination.css",
  "components/navigation.css",
  "components/toolbar.css",
  "components/meter.css",
  "components/trend.css",
  "components/timeline.css",
  "components/log.css",
  "components/comparison.css",
  "components/dependencies.css",
  "components/steps.css",
  "components/collection.css",
  "components/card.css",
  "components/figure.css",
  "components/video.css",
  "components/prose.css",
  "components/contents.css",
  "components/code.css",
  "components/identity.css",
  "components/link-groups.css",
  "components/story.css",
  "components/article-list.css",
  "components/overview.css",
  "components/visits.css",
  "components/actions.css",
  "components/features.css",
  "components/answer-card.css",
  "components/page-directory.css",
  "patterns/shell.css",
  "patterns/workspace.css",
  "patterns/project.css",
  "patterns/developer.css",
  "patterns/launcher.css",
  "patterns/plan.css",
  "patterns/directory.css",
  "patterns/carousel.css",
  "patterns/gallery.css",
  "patterns/playlist.css",
  "patterns/document.css",
  "patterns/manual.css",
  "patterns/masthead.css",
  "patterns/footer.css",
  "patterns/cover.css",
  "patterns/featured.css",
  "patterns/place.css",
  "patterns/itinerary.css",
  "patterns/invitation.css",
  "patterns/setup.css",
  "patterns/question.css",
];
const assets = ["core", "desktop", "website", "saas", "social"].flatMap((id) => [
  `icons/${id}.json`,
  `icons/${id}.svg`,
]);
const expected = ["package.json", ...exports, ...assets, ...Object.keys(fonts)];

function checkManifest(pkg) {
  assert.equal(pkg.name, packageName);
  assert.equal(pkg.private, true, "Keep registry publishing disabled for GitHub archives");
  assert.equal(pkg.version, "1.0.0-rc.2");
  assert.ok(
    !pkg.scripts &&
      !pkg.devDependencies &&
      !pkg.dependencies &&
      !pkg.optionalDependencies &&
      !pkg.bundledDependencies,
    "Unexpected package dependencies or scripts",
  );
  assert.ok(!pkg.peerDependencies);
  assert.deepEqual(
    pkg.exports,
    Object.fromEntries([...exports, ...assets].map((name) => [`./${name}`, `./${name}`])),
  );
}

export async function inspectArchive(archive) {
  const missing = new Set(expected.map((name) => `package/${name}`));
  for await (const item of entries(archive, { strict: true })) {
    if (item.type !== "File" || !missing.delete(item.path))
      throw new Error("Unexpected archive entry");
    if (item.uname || item.gname) throw new Error("Archive includes ownership metadata");
    const content = await item.bytes();
    const name = item.path.slice("package/".length);
    assertPublicFile(name, content);
    if (Object.hasOwn(fonts, name)) continue;
    if (assets.includes(name)) {
      assert.equal(new TextDecoder().decode(content), iconFiles[name], "Unexpected icon pack");
      continue;
    }
    if (item.path === "package/package.json")
      checkManifest(JSON.parse(new TextDecoder().decode(content)));
    else {
      const css = new TextDecoder().decode(content);
      checkCss(css);
      // Any public stylesheet may be the first file a consumer loads.
      assert.match(
        css,
        /^\s*(?:\/\*[^*]*\*\/\s*)?@layer jsy\.tokens, jsy\.base, jsy\.layout, jsy\.components, jsy\.patterns, jsy\.utilities;/,
      );
      assert.doesNotMatch(css, /@import\b/i);
      if (name !== "fonts.css") assert.doesNotMatch(css, /@font-face|url\(/i);
    }
  }
  assert.equal(missing.size, 0, "Missing archive entries");
}

async function verifyConsumer(archive) {
  const cwd = await mkdtemp(join(tmpdir(), "jsy-consumer-"));
  try {
    // This preview has no runtime code that uses peers. Resolve only the local archive.
    await writeFile(
      join(cwd, "package.json"),
      JSON.stringify({ private: true, dependencies: { [packageName]: "file:./preview.tgz" } }),
    );
    await writeFile(join(cwd, "preview.tgz"), archive);
    await run(
      "pnpm",
      [
        "install",
        "--offline",
        "--store-dir",
        "./store",
        "--state-dir",
        "./state",
        "--ignore-scripts",
        "--no-frozen-lockfile",
        "--config.auto-install-peers=false",
      ],
      { cwd },
    );
    await verifyFoundations(cwd);
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  const filename = resolve("dist/jsy-css.tgz");
  await run("pnpm", ["--dir", "dist/jsy-css", "pack", "--ignore-scripts", "--out", filename]);
  const archive = await readFile(filename);
  await inspectArchive(archive);
  await verifyConsumer(archive);
  console.log(
    "Verified",
    packageName,
    "SHA-256",
    createHash("sha256").update(archive).digest("hex"),
  );
}
