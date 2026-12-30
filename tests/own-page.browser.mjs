import assert from "node:assert/strict";
import { until } from "./still.mjs";

/** An example on a page of its own keeps its look up to the edge of the window. On paper it stands on white. */
export async function verifyOwnPage(page, origin) {
  const seen = () =>
    page.evaluate(() =>
      [document.documentElement, document.getElementById("sample")].map((el) => {
        const { backgroundColor, colorScheme } = getComputedStyle(el);
        return `${backgroundColor} ${colorScheme}`;
      }),
    );
  for (const appearance of ["light", "dark", "contrast"]) {
    await page.goto(`${origin}/example-buttons.html?appearance=${appearance}`);
    const [edge, sample] = await seen();
    assert.equal(edge, sample, `${appearance}: the page has a border of another colour`);
  }
  await page.goto(`${origin}/example-buttons.html?appearance=dark`);
  await page.emulateMedia({ media: "print" });
  assert.match((await seen())[0], /^rgba\(0, 0, 0, 0\)/, "Paper is printed dark");
  await page.emulateMedia({ media: "screen" });
}

/** A listing of a page colours its tags and values. The words between them stay words. */
export async function verifyCodeWords(page, origin) {
  await page.goto(`${origin}/installation.html`);
  const words = page.locator(".manual-quick .jsy-code__keyword");
  await words.first().waitFor({ state: "attached" });
  const coloured = await words.allTextContents();
  const text = await page.locator(".manual-quick code").textContent();
  assert.match(text, /storage for each station/, "The listing has an ordinary word of this kind");
  assert.deepEqual(
    coloured.filter((word) => !word.startsWith("<")),
    [],
    "An ordinary word has the colour of code",
  );
  // A browser ends a comment with --> and with --!>. What follows is no comment.
  for (const start of ["<p>", "const tide; "]) {
    const [comments, whole] = await page.evaluate((text) => {
      const code = document.createElement("code");
      document.createElement("pre").append(code);
      window.paint(code, text);
      const found = Array.from(code.querySelectorAll(".jsy-code__comment"), (el) => el.textContent);
      return [found, code.textContent === text];
    }, `${start}<!-- low --!> tide <!-- high -->`);
    assert.deepEqual(comments, ["<!-- low --!>", "<!-- high -->"], "A comment has another end");
    assert.ok(whole, "A character of the listing is gone");
  }
  // A script gets its colours once a reader opens it.
  await page.getByRole("button", { name: "Code for Follow a setup manual" }).click();
  const script = page.locator("#example-source .manual-script");
  await script.locator("summary").click();
  const known = script.locator(".jsy-code__keyword").filter({ hasText: /^const$/ });
  await until(async () => (await known.count()) > 0, true, "A script has lost its colours");
}
