import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { runSteps } from "./steps.mjs";
import { together } from "./together.mjs";

// A run on several computers has to be as complete as one on a single computer.
const names = ["menus", "bars", "dates", "speed", "tables", "films", "size"];
const timed = ["speed", "size"];

/** Runs every part as its own computer would, and returns the lists that they leave. */
async function parts(t, count, wrong = []) {
  t.mock.method(console, "log", () => {});
  const folder = await mkdtemp(join(tmpdir(), "jsy-parts-"));
  t.after(() => rm(folder, { recursive: true, force: true }));
  t.after(() => {
    delete process.env.SPLIT;
    delete process.env.RECORD;
  });
  const open = async () => ({ page: {}, errors: [], look() {}, close() {} });
  const lists = [];
  for (let part = 1; part <= count; part++) {
    process.env.SPLIT = `${part}/${count}`;
    process.env.RECORD = join(folder, String(part));
    const steps = names.map((name) => ({
      name,
      alone: timed.includes(name),
      run: () => assert.ok(!wrong.includes(name), "broken"),
    }));
    await runSteps(steps, open).catch(() => {});
    lists.push(JSON.parse(await readFile(join(folder, String(part), "checks.json"), "utf8")));
  }
  return lists;
}

test("all parts together hold every check once, also what measures time", async (t) => {
  for (const count of [1, 2, 3, 5]) {
    const lists = await parts(t, count);
    assert.deepEqual(lists.flatMap(({ passed }) => passed).toSorted(), names.toSorted());
    const { faults, says } = together(lists);
    assert.deepEqual(faults, []);
    assert.equal(says, `7 of 7 checks passed, in ${count} of ${count} parts. None was left out`);
  }
  const [first, second] = await parts(t, 2);
  for (const { passed } of [first, second])
    assert.equal(passed.filter((name) => timed.includes(name)).length, 1);
});

test("a part that is missing, came twice or knows other checks is a fault", async (t) => {
  const lists = await parts(t, 3);
  assert.match(
    together(lists.slice(1)).faults.join("\n"),
    /Part 1 of 3[\s\S]*menus passed 0 times/,
  );
  assert.match(
    together([...lists, lists[0]]).faults.join("\n"),
    /Part 1 of 3[\s\S]*menus passed 2 times/,
  );
  const other = { ...lists[2], all: [...names, "sounds"] };
  assert.match(together([lists[0], lists[1], other]).faults.join("\n"), /know different checks/);
  assert.throws(() => together([]), /No part left a list/);
});

test("a check that failed is named with its part", async (t) => {
  const { faults, says } = together(await parts(t, 2, ["dates"]));
  assert.deepEqual(faults, ["dates failed in part 1/2"]);
  assert.match(says, /^6 of 7 checks passed/);
});

test("a part that does not exist is refused", async (t) => {
  t.after(() => delete process.env.SPLIT);
  for (const split of ["0/4", "5/4", "2", "two"]) {
    process.env.SPLIT = split;
    await assert.rejects(runSteps([{ name: "menus", run() {} }]), /SPLIT is a part/);
  }
});
