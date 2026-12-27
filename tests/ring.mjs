import assert from "node:assert/strict";

// How far around a part the picture goes. The ring of the focus ends well before.
const reach = 10;

/** A picture of the part and what lies directly around it. */
export async function picture(page, part) {
  const box = await part.boundingBox();
  const { width, height } = page.viewportSize();
  const left = Math.max(0, Math.floor(box.x) - reach);
  const top = Math.max(0, Math.floor(box.y) - reach);
  const clip = {
    x: left,
    y: top,
    width: Math.min(width, Math.ceil(box.x + box.width) + reach) - left,
    height: Math.min(height, Math.ceil(box.y + box.height) + reach) - top,
  };
  const shot = await page.screenshot({ clip, animations: "disabled" });
  return { shot: shot.toString("base64"), box: { ...box, x: box.x - left, y: box.y - top } };
}

/**
 * Walks from the edge of the part outwards, at three places of each side, and compares two pictures of it.
 * The answer is the number of pixels that differ by 3 to 1 or more, at the weakest place of each side.
 * Without a second picture each pixel is compared with the one outside of it, so the answer says how many
 * clear edges somebody sees between the part and its surroundings.
 */
export const outwards = (page, first, second) =>
  page.evaluate(
    async ({ first, second, reach }) => {
      const decode = async ({ shot }) => {
        const image = new Image();
        image.src = `data:image/png;base64,${shot}`;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.width;
        canvas.height = image.height;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(image, 0, 0);
        const { data } = ctx.getImageData(0, 0, image.width, image.height);
        return (x, y) => {
          if (x < 0 || y < 0 || x >= image.width || y >= image.height) return null;
          const at = (Math.floor(y) * image.width + Math.floor(x)) * 4;
          const [r, g, b] = Array.from(data.slice(at, at + 3), (part) => {
            const share = part / 255;
            return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
      };
      const [one, two] = [await decode(first), second && (await decode(second))];
      const clear = (a, b) =>
        a !== null && b !== null && (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 3;
      const { x, y, width, height } = first.box;
      const [right, bottom] = [Math.round(x + width), Math.round(y + height)];
      const [left, top] = [Math.round(x), Math.round(y)];
      const lines = {
        left: (share, step) => [left - 1 - step, y + height * share],
        right: (share, step) => [right + step, y + height * share],
        top: (share, step) => [x + width * share, top - 1 - step],
        bottom: (share, step) => [x + width * share, bottom + step],
      };
      return Object.fromEntries(
        Object.entries(lines).map(([side, at]) => {
          const counts = [0.3, 0.5, 0.7].map((share) => {
            let count = 0;
            // The edge itself stands between the last pixel of the part and the first one outside.
            for (let step = two ? 0 : -1; step < reach - 1; step++) {
              const here = at(share, step);
              if (
                two
                  ? clear(one(...here), two(...here))
                  : clear(one(...here), one(...at(share, step + 1)))
              )
                count++;
            }
            return count;
          });
          return [side, Math.min(...counts)];
        }),
      );
    },
    { first, second, reach },
  );

/** Two pixels of the focus on every side, as somebody sees it who works without a pointer. */
export function seen(sides, words) {
  const weak = Object.entries(sides).filter(([, count]) => count < 2);
  assert.deepEqual(weak, [], `${words}: the focus can't be seen`);
}
