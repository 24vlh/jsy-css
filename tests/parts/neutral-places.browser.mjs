import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { outwards, picture } from "../ring.mjs";

// Somebody can give every main button of an application the neutral colour. So every main button of the
// examples gets it here, where it stands: in a bar, a card, a form, a page header. Only its colour may change,
// and its focus shows on every side where the one of the coloured button does.

const folder = new URL("../../docs/examples/", import.meta.url);

/** The examples that show a main button. Some files are only a piece of another example. */
async function examples(origin) {
  const found = [];
  for (const name of (await readdir(folder)).filter((file) => file.endsWith(".html")).sort()) {
    if (!(await readFile(new URL(name, folder), "utf8")).includes("jsy-button--primary")) continue;
    for (const path of [`example-${name}`, name])
      if ((await fetch(`${origin}/${path}`)).ok) {
        found.push(path);
        break;
      }
  }
  return found;
}

const shape = (part) =>
  part.evaluate((el) => {
    const { x, y, width, height } = el.getBoundingClientRect();
    const { backgroundColor: field, color: words } = getComputedStyle(el);
    const off = el.matches(":disabled, [aria-disabled=true]");
    return { at: [x, y, width, height].map(Math.round), field, words, off };
  });

async function ring(page, part) {
  await part.evaluate((el) => el.focus());
  const focus = await picture(page, part);
  await part.evaluate((el) => el.blur());
  const rest = await picture(page, part);
  return outwards(page, focus, rest);
}

export default async function (page, origin, scripts) {
  if (!scripts) return;
  await page.emulateMedia({ reducedMotion: "reduce" });
  const colours = {};
  const faults = [];
  let visited = 0;
  let compared = 0;
  for (const path of await examples(origin)) {
    await page.goto(`${origin}/${path}`);
    // A key has been pressed last, so the browser shows where the focus is.
    await page.keyboard.press("Shift");
    const main = page.locator(".jsy-button--primary:not(.jsy-button--neutral)");
    for (const place of await main.all()) {
      const free = await place.evaluate((el) => {
        if (
          !el.checkVisibility({ visibilityProperty: true }) ||
          el.matches("[aria-current], [aria-pressed]")
        )
          return false;
        el.scrollIntoView({ block: "center" });
        const { x, y, width, height } = el.getBoundingClientRect();
        const top = document.elementFromPoint(x + width / 2, y + height / 2);
        el.toggleAttribute("data-here", el.contains(top));
        return el.contains(top);
      });
      if (!free) continue;
      visited++;
      const part = page.locator("[data-here]");
      const before = await shape(part);
      const coloured = before.off ? {} : await ring(page, part);
      await part.evaluate((el) => el.classList.add("jsy-button--neutral"));
      const now = await shape(part);
      const words = `${path}, "${(await part.innerText()).trim()}"`;
      if (String(now.at) !== String(before.at))
        faults.push(`${words} moves: ${before.at} to ${now.at}`);
      const look = await part.evaluate(
        (el) =>
          `${el.closest("[data-jsy-appearance]")?.dataset.jsyAppearance} ${getComputedStyle(el).colorScheme}`,
      );
      const [kind, painted] = [`${look} ${now.off}`, `${now.field} ${now.words}`];
      colours[kind] ??= painted;
      if (painted !== colours[kind])
        faults.push(`${words} has other colours: ${painted}, not ${colours[kind]}`);
      if (!now.off) {
        const neutral = await ring(page, part);
        for (const [side, count] of Object.entries(coloured)) {
          if (count < 2) continue;
          compared++;
          if (neutral[side] < 2) faults.push(`${words}: no focus on the ${side}`);
        }
      }
      await part.evaluate((el) => {
        el.classList.remove("jsy-button--neutral");
        el.removeAttribute("data-here");
      });
    }
  }
  assert.deepEqual(faults, []);
  assert.ok(visited > 40, `Only ${visited} main buttons were found`);
  assert.ok(compared > 3 * visited, `Only ${compared} sides of ${visited} buttons show the focus`);
  console.log("Main buttons that also stand in the neutral colour:", visited);
}
