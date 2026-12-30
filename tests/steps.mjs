import { mkdir, writeFile } from "node:fs/promises";
import { availableParallelism } from "node:os";
import { join } from "node:path";

// The longest check needs about two minutes. One that waits for something that never comes ends here.
const limit = 5 * 60_000;
async function within(run) {
  let timer;
  const late = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`No end after ${limit / 60_000} minutes`)), limit);
  });
  try {
    await Promise.race([run, late]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * One part of the checks. "2/4" is the second of four, and all four together hold each check once. What measures time is
 * divided for itself, so that no part gets all of it.
 */
function partOf(steps, split) {
  const [part, parts] = split.split("/").map(Number);
  if (!(part >= 1 && part <= parts)) throw new Error(`SPLIT is a part such as 2/4, not ${split}`);
  const mine = (some) => some.filter((_, at) => at % parts === part - 1);
  return [
    ...mine(steps.filter(({ alone }) => !alone)),
    ...mine(steps.filter(({ alone }) => alone)),
  ];
}

/**
 * Runs checks side by side, each in a page of its own, so one failure hides no other.
 * `open(step)` returns the page, the errors that it reports, a last look at it and a way to close it.
 * A step with `broken` gets no last look.
 * A step with `alone` measures time. It waits until the others are done, so it measures the page and
 * not how busy the computer is.
 *
 * A check that fails runs once more alone. When it passes then, it has two answers for the same page, and
 * nobody can rely on it. That is a failure too, of the check.
 *
 * ONLY=selection,motion runs the checks with one of these words in their name. WORKERS sets how many run at once.
 * SLOW=4 gives each page a quarter of the processor. The answers have to stay the same.
 * LATE=400 lets each style sheet and each font arrive that many milliseconds late, and each movement begin as
 * late. A check that reads a page before it is complete, before a menu has taken the focus or before a dialog has
 * told its end, then fails every time and not only now and then. In WebKit the page is also busy between the focus
 * and the scroll to it.
 * SHOTS names a folder for a picture of each page that failed.
 * SPLIT=2/4 runs the second of four parts, each on a computer of its own. RECORD names a folder for the names of the
 * checks and what became of them. tests/together.mjs reads these lists of all parts and says whether one is missing.
 */
export async function runSteps(steps, open) {
  const { ONLY: only = "", RECORD: record, SHOTS: shots, SPLIT: split = "1/1" } = process.env;
  const slow = Number(process.env.SLOW) || 1;
  const timed = slow === 1 && !process.env.LATE;
  const workers = Number(process.env.WORKERS) || Math.min(4, availableParallelism());
  const wanted = steps.filter(
    ({ name, alone }) => only.split(",").some((word) => name.includes(word)) && (timed || !alone),
  );
  const chosen = partOf(wanted, split);
  if (!wanted.length) throw new Error(`No check has "${only}" in its name`);
  // A run of some checks says so at its end, or its result is taken for the whole.
  const left = steps.length - chosen.length;
  const rest = left ? `${left} of all ${steps.length} checks did not run` : "None was left out";

  async function attempt(step) {
    const begun = performance.now();
    const { page, errors, look, close } = await open(step);
    let fault;
    try {
      if (slow > 1) {
        const line = await page.context().newCDPSession(page);
        await line.send("Emulation.setCPUThrottlingRate", { rate: slow });
      }
      await within(step.run(page));
      // Somebody broke this page on purpose, so it lacks what the check has to notice.
      if (!step.broken) await look();
      if (errors.length) fault = new Error([...new Set(errors)].join("\n"));
    } catch (error) {
      fault = error;
    }
    if (fault && shots) {
      await mkdir(shots, { recursive: true });
      const path = join(shots, `${step.name.replaceAll(/\W+/g, "-")}.png`);
      await page.screenshot({ path, timeout: 5000 }).catch(() => {});
    }
    await close();
    console.log(
      `${fault ? "failed" : "passed"} ${step.name} ${((performance.now() - begun) / 1000).toFixed(1)}s`,
    );
    // Say why at once. A run that is stopped before its end still names the fault.
    if (fault) console.log(String(fault.message).replaceAll(/^/gm, "  | "));
    return fault;
  }

  const queue = chosen.filter(({ alone }) => !alone);
  const failed = [];
  await Promise.all(
    Array.from({ length: workers }, async () => {
      for (let step = queue.shift(); step; step = queue.shift()) {
        const first = await attempt(step);
        if (first) failed.push({ step, first });
      }
    }),
  );
  for (const step of chosen.filter(({ alone }) => alone)) {
    const first = await attempt(step);
    if (first) failed.push({ step, first });
  }
  if (record) {
    const names = (some) => some.map(({ name }) => name);
    const wrong = new Set(failed.map(({ step }) => step));
    await mkdir(record, { recursive: true });
    await writeFile(
      join(record, "checks.json"),
      JSON.stringify({
        split,
        all: names(steps),
        wanted: names(wanted),
        passed: names(chosen.filter((step) => !wrong.has(step))),
        failed: names([...wrong]),
      }),
    );
  }
  const faults = [];
  for (const { step, first } of failed) {
    const fault = await attempt(step);
    if (fault) faults.push(`${step.name}\n${fault.stack}`);
    else
      faults.push(`${step.name} has two answers. Alone it passed, beside others:\n${first.stack}`);
  }
  if (faults.length)
    throw new Error(
      `${faults.length} of ${chosen.length} checks failed\n\n${faults.join("\n\n")}\n\n${rest}`,
    );
  console.log(`${chosen.length} checks passed. ${rest}`);
  return chosen.length;
}
