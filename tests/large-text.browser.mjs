import assert from "node:assert/strict";

/** Somebody who needs large text needs large signs too. Every sign of a page doubles with its words. */
export async function checkLargeText(page, origin, id) {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(`${origin}/${id}.html`);
  const small = await page.evaluate(() => {
    // A chart is a drawing, and the frame of a preview stands for a picture. The frame of the guide has a
    // size of its own.
    const apart = ".jsy-chart, .jsy-upload__preview, .masthead, .sidebar";
    const signs = [];
    for (const el of document.querySelectorAll(".jsy *")) {
      if (el.closest(apart) || !el.checkVisibility()) continue;
      if (el.matches("svg.jsy-icon")) signs.push([el, null]);
      else if (getComputedStyle(el, "::before").maskImage.startsWith("url"))
        signs.push([el, "::before"]);
    }
    // A narrow place can take another arrangement with smaller words. A sign still belongs to its words.
    const size = ([el, part]) => {
      const { inlineSize } = getComputedStyle(el, part);
      const words = getComputedStyle(part ? el : el.parentElement).fontSize;
      return { sign: Number.parseFloat(inlineSize), words: Number.parseFloat(words) };
    };
    const before = signs.map(size);
    for (const el of document.querySelectorAll(".jsy")) el.dataset.jsyScale = "200";
    return signs.flatMap((sign, i) => {
      const was = before[i];
      const now = size(sign);
      if (!(was.sign > 0) || !(now.sign > 0)) return [];
      const together = now.sign / now.words > 0.95 * (was.sign / was.words);
      if (together && now.words > 1.7 * was.words) return [];
      const name = sign[0].getAttribute("class") ?? sign[0].tagName;
      const sizes = `${was.sign} beside ${was.words} to ${now.sign} beside ${now.words}`;
      return `${name} in ${sign[0].parentElement.className}, ${sizes}`;
    });
  });
  assert.equal(
    small.length,
    0,
    `${small.length} signs stay small\n${small.slice(0, 20).join("\n")}`,
  );
}
