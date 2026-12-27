import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { create } from "tar";
import { inspectArchive } from "../scripts/verify-package.mjs";

async function candidate(t, file, content) {
  const cwd = await mkdtemp(join(tmpdir(), "jsy-check-"));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  await mkdir(join(cwd, "package"));
  await writeFile(join(cwd, "package", file), content);
  const archive = join(cwd, "test.tgz");
  await create({ cwd, file: archive, gzip: true, portable: true }, [`package/${file}`]);
  return readFile(archive);
}

test("unlisted files cannot enter an archive", async (t) => {
  await assert.rejects(
    inspectArchive(await candidate(t, "notes.md", "none")),
    /Unexpected archive entry/,
  );
});

test("restricted content fails even in an allowed file", async (t) => {
  const content = JSON.stringify({ name: ["person", "example.invalid"].join("@") });
  await assert.rejects(
    inspectArchive(await candidate(t, "package.json", content)),
    /Email address/,
  );
});

test("a package with a different identity fails", async (t) => {
  await assert.rejects(
    inspectArchive(await candidate(t, "package.json", '{"name":"other"}')),
    assert.AssertionError,
  );
});

test("a package says which release or which build before it it is", async (t) => {
  const { version } = JSON.parse(await readFile("package.json", "utf8"));
  const named = async (version) =>
    inspectArchive(
      await candidate(
        t,
        "package.json",
        JSON.stringify({ name: "@24vlh/jsy-css", private: true, version }),
      ),
    );
  for (const wrong of ["9.9.9", `${version}-rc.1`, `${version}-rc.1.build.7-changed`, "", null])
    await assert.rejects(named(wrong), /Unexpected version/, String(wrong));
  // These two go on to the next check, which misses the other files.
  for (const right of [version, `${version}-rc.1.build.7`])
    await assert.rejects(named(right), (error) => !/Unexpected version/.test(error.message));
});
