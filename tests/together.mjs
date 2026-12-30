import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * A complete run divided among several computers is complete only when every check passed in exactly one part. Each part
 * leaves its list with RECORD, see tests/steps.mjs. This reads all of them: node tests/together.mjs FOLDER
 */
export function together(lists) {
  if (!lists.length) throw new Error("No part left a list");
  const parts = Number(lists[0].split.split("/")[1]);
  const faults = [];
  for (let part = 1; part <= parts; part++)
    if (lists.filter(({ split }) => split === `${part}/${parts}`).length !== 1)
      faults.push(`Part ${part} of ${parts} left no list, or more than one`);
  // Two parts that know other checks have divided different lists, and then nobody knows what is missing.
  const same = (what) => new Set(lists.map((list) => JSON.stringify(list[what]))).size === 1;
  if (!same("all") || !same("wanted")) faults.push("The parts know different checks");
  const { all, wanted } = lists[0];
  if (new Set(all).size !== all.length) faults.push("Two checks have the same name");
  const passed = lists.flatMap((list) => list.passed);
  for (const { split, failed } of lists)
    for (const name of failed) faults.push(`${name} failed in part ${split}`);
  const times = Map.groupBy(passed, (name) => name);
  const failed = new Set(lists.flatMap((list) => list.failed));
  for (const name of wanted) {
    const count = times.get(name)?.length ?? 0;
    if (count !== 1 && !failed.has(name)) faults.push(`${name} passed ${count} times`);
  }
  for (const name of times.keys())
    if (!wanted.includes(name)) faults.push(`${name} belongs to no list`);
  const left = all.length - wanted.length;
  return {
    faults,
    says: `${passed.length} of ${wanted.length} checks passed, in ${lists.length} of ${parts} parts. ${left ? `${left} of all ${all.length} checks did not run` : "None was left out"}`,
  };
}

if (import.meta.main) {
  const [folder] = process.argv.slice(2);
  const files = (await readdir(folder, { recursive: true })).filter((name) =>
    /(^|[\\/])checks\.json$/.test(name),
  );
  const { faults, says } = together(
    await Promise.all(
      files.map(async (name) => JSON.parse(await readFile(join(folder, name), "utf8"))),
    ),
  );
  for (const fault of faults) console.log(fault);
  console.log(says);
  process.exitCode = faults.length ? 1 : 0;
}
