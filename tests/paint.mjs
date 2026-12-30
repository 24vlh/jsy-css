import { away } from "./still.mjs";

export const sign =
  '<svg class="jsy-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3l14 9-14 9z"/></svg>';

/** The colours of a button as the browser paints them, each against the one it meets. */
export const look = (part) =>
  part.evaluate((el) => {
    const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const paint = (...layers) => {
      ctx.clearRect(0, 0, 1, 1);
      for (const layer of layers) {
        ctx.fillStyle = layer;
        ctx.fillRect(0, 0, 1, 1);
      }
      return [...ctx.getImageData(0, 0, 1, 1).data];
    };
    const light = (colour) => {
      const [r, g, b] = colour.slice(0, 3).map((part) => {
        const share = part / 255;
        return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (a, b) => {
      const [high, low] = [light(a), light(b)].sort((x, y) => y - x);
      return (high + 0.05) / (low + 0.05);
    };
    const below = ["white"];
    for (let part = el.parentElement; part; part = part.parentElement)
      below.splice(1, 0, getComputedStyle(part).backgroundColor);
    const own = getComputedStyle(el);
    const { width, height } = el.getBoundingClientRect();
    const [ground, field] = [paint(...below), paint(...below, own.backgroundColor)];
    const side = (name) =>
      paint(own[`border${name}Color`])[3] > 0 && Number.parseFloat(own[`border${name}Width`]) > 0;
    return {
      field: ratio(field, ground),
      line: ratio(paint(...below, own.backgroundColor, own.borderTopColor), ground),
      lined: side("Top"),
      start: side("InlineStart"),
      end: side("InlineEnd"),
      words: ratio(paint(...below, own.backgroundColor, own.color), field),
      // How light the field is, so two states can be compared.
      light: light(field) + 0.05,
      solid: paint(own.backgroundColor)[3] === 255,
      // Firefox gives equal widths some millionths of a pixel apart. A tenth can part them at its edge, a hundredth can't.
      size: [width, height].map((side) => side.toFixed(2)).join(" by "),
      paint: [own.backgroundColor, own.borderTopColor, own.fontWeight].join(", "),
    };
  });

/** An example of our own in the look that is asked for. */
export async function show(page, appearance, inner) {
  await away(page);
  await page.evaluate(
    ({ appearance, inner }) => {
      const root = document.querySelector("#sample");
      root.dataset.jsyAppearance = appearance;
      root.innerHTML = `<div id="place" class="jsy-stack" style="padding:24px">${inner}</div>`;
    },
    { appearance, inner },
  );
}

/** The script of the guide gives its example the look from the address again. After this it is ours. */
export const ownSample = (page) =>
  page.evaluate(() => {
    const sample = document.querySelector("#sample");
    sample.replaceWith(sample.cloneNode(false));
  });
