import assert from "node:assert/strict";
import { look } from "./paint.mjs";

// What lies behind the words of a button is a choice beside its weight and its colour. Two of the choices stand
// on any picture. The other two stand where ordinary words can be read, such as a coloured section.
export const anywhere = ["solid", "glass"];
export const onText = ["soft", "line"];
export const every = [...anywhere, ...onText];
export const looks = ["light", "dark"];

export const button = (words = "Details", more = "", kind = "") =>
  `<button type="button" class="jsy-button ${kind}" ${more}>${words}</button>`;
export const place = (ground, style, inner, more = "") =>
  `<div class="${ground ? `jsy-buttons-${ground}` : ""}" style="padding:24px;${style}" ${more}>${inner}</div>`;

/** Somebody reads the words and sees where the button ends. */
export function recognised({ field, line, lined, words }, where, least = lined ? 1.9 : 1.3) {
  assert.ok(words >= 4.5, `${where}: the words have ${words.toFixed(2)} to 1`);
  const edge = lined ? Math.max(field, line) : field;
  assert.ok(edge >= least, `${where}: its edge has ${edge.toFixed(2)} to 1`);
}

/**
 * At rest, under the pointer and pressed. Each step is seen, and none changes the size. A picture can have any
 * colour, so there the edge has to be found at rest. Whoever points at the button has found it already.
 */
export async function hasItsStates(page, where, onPicture = false) {
  const part = page.locator("#place .jsy-button");
  const rest = await look(part);
  recognised(rest, where, onPicture ? 1.7 : undefined);
  await part.hover();
  const under = await look(part);
  await page.mouse.down();
  const pressed = await look(part);
  await page.mouse.up();
  const least = onPicture ? 1.3 : undefined;
  recognised(under, `${where}, under the pointer`, least);
  recognised(pressed, `${where}, pressed`, least);
  for (const [name, a, b] of [
    ["the pointer", rest, under],
    ["a press", under, pressed],
  ]) {
    const step = Math.max(a.light, b.light) / Math.min(a.light, b.light);
    assert.ok(step >= 1.05, `${where}: ${name} changes the field by ${step.toFixed(2)} to 1`);
  }
  assert.deepEqual([under.size, pressed.size], [rest.size, rest.size], `${where}: its size`);
}
