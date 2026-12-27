import assert from "node:assert/strict";

export default async function (page, origin) {
  await page.goto(`${origin}/code.html`);
  const source = page
    .locator(".jsy-code__source", { has: page.locator(".jsy-code__line--added") })
    .first();
  const text = await source.evaluate((el) => {
    getSelection().selectAllChildren(el);
    return getSelection().toString();
  });
  assert.match(text, /^function formatHeight/);
  assert.doesNotMatch(text, /^\s*[+−-]\s/m, "The signs stay out of the copy");
  assert.equal(await source.locator("del").count(), 1);
  assert.equal(await source.locator("ins").count(), 2);
  // Source reads from left to right on a page that does not.
  await source.evaluate((el) => el.closest(".jsy-code").setAttribute("dir", "rtl"));
  assert.equal(await source.evaluate((el) => getComputedStyle(el).direction), "ltr");
  // A command breaks at its spaces. A copy holds what the source says, without a mark or a break.
  const listing = page
    .locator(".guide-demo", { has: page.getByRole("heading", { name: "A long command" }) })
    .locator(".jsy-manual__stage .jsy-code__source");
  for (let width = 60; width >= 14; width -= 2) {
    const { torn, copied, source } = await listing.evaluate((el, size) => {
      el.style.inlineSize = `${size}em`;
      const code = el.querySelector("code");
      const room = el.clientWidth - 2 * Number.parseFloat(getComputedStyle(el).paddingInlineStart);
      getSelection().selectAllChildren(code);
      return {
        torn: [...code.querySelectorAll(".jsy-whole")]
          .filter((word) => {
            const range = document.createRange();
            range.selectNodeContents(word);
            const parts = [...range.getClientRects()];
            return parts.length > 1 && parts.reduce((sum, part) => sum + part.width, 0) <= room;
          })
          .map((word) => word.textContent),
        copied: getSelection().toString(),
        source: code.textContent,
      };
    }, width);
    assert.deepEqual(torn, [], `Whole at ${width}em`);
    assert.equal(copied, source);
  }
  // An address ends its lines where it makes sense, so nobody reads half of a port as the whole.
  const address = page.locator(".jsy-copy__value", { hasText: "192.168.1.20:8096" });
  let several = 0;
  for (let width = 30; width >= 12; width -= 1) {
    const { lines, copied, value } = await address.evaluate((el, size) => {
      el.parentElement.style.inlineSize = `${size}em`;
      const found = [];
      let top;
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (walker.nextNode())
        for (let i = 0; i < walker.currentNode.length; i++) {
          const range = document.createRange();
          range.setStart(walker.currentNode, i);
          range.setEnd(walker.currentNode, i + 1);
          const box = range.getBoundingClientRect();
          if (!box.width) continue;
          if (top === undefined || Math.abs(box.top - top) > 4) found.push("");
          top = box.top;
          found[found.length - 1] += range.toString();
        }
      getSelection().selectAllChildren(el);
      return { lines: found, copied: getSelection().toString(), value: el.textContent };
    }, width);
    assert.equal(copied, value);
    assert.equal(value, "http://192.168.1.20:8096/readings");
    if (lines.length > 1) several += 1;
    for (const [i, line] of lines.entries())
      if (i)
        assert.match(`${lines[i - 1]}|${line}`, /[/.]\||\|:/, `At ${width}em: ${lines.join(" ")}`);
  }
  assert.ok(several > 3, "The address took more than one line");
  await page.emulateMedia({ media: "print" });
  assert.ok(
    await source.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    "Paper cannot scroll",
  );
}
