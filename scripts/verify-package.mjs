import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { promisify } from "node:util";
import postcss from "postcss";
import { entries } from "tar";
import workspace from "../package.json" with { type: "json" };
import { verifyFoundations } from "../tests/foundations.browser.mjs";
import { checkCss } from "./boundaries.mjs";
import { target } from "./build.mjs";
import fonts from "./fonts.json" with { type: "json" };
import { iconFiles } from "./icons.mjs";
import { register } from "./parts.mjs";
import { assertPublicFile } from "./privacy.mjs";

const run = promisify(execFile);
// pnpm tells a script where it lies itself. On Windows its bare name is a command file, and Node starts only programs.
const { npm_execpath: started = "" } = process.env;
const pnpm = /^pnpm(?!.*\.[cm]?js$)/.test(basename(started)) ? started : "pnpm";
const packageName = "@24vlh/jsy-css";
const layers = postcss
  .parse(readFileSync("src/layers.css", "utf8"))
  .nodes.find(({ type }) => type === "atrule")
  .params.replaceAll(/\s+/g, "");
// Every file of a part has to be in the package, also when all.css forgets it.
const exports = [
  "all.css",
  "developer.css",
  "foundation.css",
  "fonts.css",
  "fonts-complete.css",
  ...["components", "patterns"].flatMap((folder) =>
    readdirSync(`src/${folder}`).map((name) => `${folder}/${name}`),
  ),
];
const assets = ["core", "desktop", "website", "saas", "social"].flatMap((id) => [
  `icons/${id}.d.ts`,
  `icons/${id}.js`,
  `icons/${id}.json`,
  `icons/${id}.svg`,
]);
const expected = [
  "package.json",
  "README.md",
  "LICENSE",
  "parts.json",
  "pick.js",
  "values.json",
  ...exports,
  ...assets,
  ...Object.keys(fonts),
];

function checkManifest(pkg) {
  assert.equal(pkg.name, packageName);
  assert.equal(pkg.private, true, "Keep registry publishing disabled for GitHub archives");
  // The release, or a numbered build before it.
  const [release, ...build] = String(pkg.version).split("-");
  assert.equal(release, workspace.version, "Unexpected version");
  assert.match(release, /^\d+\.\d+\.\d+$/);
  if (build.length) assert.match(build.join("-"), /^rc\.\d+\.build\.\d+$/, "Unexpected version");
  assert.ok(
    !pkg.scripts &&
      !pkg.devDependencies &&
      !pkg.dependencies &&
      !pkg.optionalDependencies &&
      !pkg.bundledDependencies,
    "Unexpected package dependencies or scripts",
  );
  assert.ok(!pkg.peerDependencies);
  // The fonts keep their own licence, which lies beside them as OFL.txt.
  assert.equal(pkg.license, "MIT");
  assert.deepEqual(pkg.exports, {
    ".": "./all.css",
    ...Object.fromEntries(
      [...exports, ...assets]
        .filter((name) => !name.endsWith(".d.ts"))
        .map((name) => [`./${name}`, target(name)]),
    ),
    "./parts.json": "./parts.json",
    "./values.json": "./values.json",
    "./package.json": "./package.json",
  });
  assert.deepEqual(pkg.bin, { "jsy-css": "./pick.js" });
  assert.ok(pkg.description && pkg.repository.url.endsWith("/24vlh/jsy-css.git"));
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
    else if (name === "parts.json")
      assert.deepEqual(JSON.parse(new TextDecoder().decode(content)), register);
    else if (name === "LICENSE")
      assert.equal(new TextDecoder().decode(content), await readFile("LICENSE", "utf8"));
    else if (name === "values.json")
      assert.equal(new TextDecoder().decode(content), await readFile("values.json", "utf8"));
    else if (name === "pick.js")
      assert.equal(new TextDecoder().decode(content), await readFile("scripts/pick.mjs", "utf8"));
    else if (name === "README.md")
      assert.doesNotMatch(
        new TextDecoder().decode(content),
        /\]\((?!https:|#)/,
        "Links in the packed start page need a full address",
      );
    else {
      const css = new TextDecoder().decode(content);
      checkCss(css);
      // Any public stylesheet may be the first file a consumer loads.
      const [first] = postcss.parse(css).nodes;
      assert.equal(`${first.name} ${first.params.replaceAll(/\s+/g, "")}`, `layer ${layers}`);
      assert.doesNotMatch(css, /@import\b/i);
      // The signs of the states are inline pictures. No stylesheet asks for a file.
      const own = css.replaceAll(/url\("data:image\/svg\+xml,[^"]*"\)/g, "");
      if (!/^fonts(-complete)?\.css$/.test(name)) assert.doesNotMatch(own, /@font-face|url\(/i);
    }
  }
  assert.equal(missing.size, 0, "Missing archive entries");
}

async function verifyConsumer(archive) {
  const cwd = await mkdtemp(join(tmpdir(), "jsy-consumer-"));
  try {
    // Install only the archive so the consumer cannot resolve workspace files.
    await writeFile(
      join(cwd, "package.json"),
      JSON.stringify({ private: true, dependencies: { [packageName]: "file:./jsy-css.tgz" } }),
    );
    await writeFile(join(cwd, "jsy-css.tgz"), archive);
    await run(
      pnpm,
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
  await run(pnpm, ["--dir", "dist/jsy-css", "pack", "--ignore-scripts", "--out", filename]);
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
