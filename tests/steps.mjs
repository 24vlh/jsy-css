import { mkdir } from "node:fs/promises";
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
 * LATE=400 lets each style sheet and each font arrive that many milliseconds late. A check that reads a page
 * before it is complete then fails every time and not only now and then.
 * SHOTS names a folder for a picture of each page that failed.
 */
export async function runSteps(steps, open) {
  const { ONLY: only = "", SHOTS: shots } = process.env;
  const slow = Number(process.env.SLOW) || 1;
  const timed = slow === 1 && !process.env.LATE;
  const workers = Number(process.env.WORKERS) || Math.min(4, availableParallelism());
  const chosen = steps.filter(
    ({ name, alone }) => only.split(",").some((word) => name.includes(word)) && (timed || !alone),
  );
  if (!chosen.length) throw new Error(`No check has "${only}" in its name`);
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
