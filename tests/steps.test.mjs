import assert from "node:assert/strict";
import test from "node:test";
import { runSteps } from "./steps.mjs";

// The runner decides what counts as passed, so it is a check of all checks.
const page = {};
const open = async () => ({ page, errors: [], look() {}, close() {} });
const step = (name, run, more) => ({ name, run, ...more });
const quiet = (t) => t.mock.method(console, "log", () => {});

test("a run counts its checks and lets one failure hide no other", async (t) => {
  const log = quiet(t);
  assert.equal(await runSteps([step("first", () => {}), step("second", () => {})], open), 2);
  const wrong = () => {
    throw new Error("The dialog stays open");
  };
  await assert.rejects(
    runSteps([step("dialogs", wrong), step("menus", wrong), step("tables", () => {})], open),
    /2 of 3 checks failed[\s\S]*dialogs[\s\S]*menus/,
  );
  assert.ok(log.mock.calls.some(({ arguments: [line] }) => line.startsWith("passed tables")));
});

test("a check with two answers fails, also when it passes alone", async (t) => {
  quiet(t);
  let runs = 0;
  const sometimes = () => {
    runs++;
    if (runs === 1) throw new Error("Too early");
  };
  await assert.rejects(
    runSteps([step("menus", sometimes)], open),
    /menus has two answers[\s\S]*Too early/,
  );
  assert.equal(runs, 2);
});

test("an error that the page reports is a failure", async (t) => {
  quiet(t);
  const failing = async () => ({ page, errors: ["404 picture.svg"], look() {}, close() {} });
  await assert.rejects(runSteps([step("pictures", () => {})], failing), /404 picture\.svg/);
});

test("what the last look at a page finds is a failure", async (t) => {
  quiet(t);
  const finding = async () => {
    const errors = [];
    return { page, errors, look: async () => errors.push("no styles"), close() {} };
  };
  await assert.rejects(runSteps([step("bars", () => {})], finding), /no styles/);
});

test("a run of some checks says at its end how many it left out", async (t) => {
  const said = [];
  t.mock.method(console, "log", (line) => said.push(line));
  t.after(() => delete process.env.ONLY);
  const steps = [step("menus", () => {}), step("bars", () => {}), step("dates", () => {})];
  await runSteps(steps, open);
  assert.match(said.at(-1), /3 checks passed\. None was left out/);
  process.env.ONLY = "menus";
  await runSteps(steps, open);
  assert.match(said.at(-1), /1 checks passed\. 2 of all 3 checks did not run/);
  const failing = [step("menus", () => assert.fail("broken")), ...steps.slice(1)];
  await assert.rejects(runSteps(failing, open), /2 of all 3 checks did not run$/);
});

test("a name that no check has is refused", async (t) => {
  quiet(t);
  t.after(() => delete process.env.ONLY);
  process.env.ONLY = "nothing";
  await assert.rejects(runSteps([step("menus", () => {})], open), /No check has "nothing"/);
});
