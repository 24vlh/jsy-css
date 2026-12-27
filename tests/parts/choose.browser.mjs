import assert from "node:assert/strict";
import { each } from "../still.mjs";

// Somebody who knows no name finds the part by what they want to say, and gets from there to the real thing.
export default async function (page, origin) {
  await page.goto(`${origin}/choose.html`);
  const ways = await each(page.locator("#sample > section"));
  assert.equal(ways.length, 4);
  for (const way of ways) {
    const [task, part] = [
      await way.locator("h4").boundingBox(),
      await way.locator("small").boundingBox(),
    ];
    assert.match(await way.locator("small").innerText(), /^\p{Lu}\p{Ll}+\. /u, "It names the part");
    assert.ok(task.y < part.y);
  }
  for (const [words, sign] of [
    ["Try a notification", ".jsy-toast-region"],
    ["Try a dialog", "dialog.jsy-dialog"],
  ]) {
    await page.goto(`${origin}/choose.html`);
    await page.locator("#sample").getByRole("link", { name: words }).click();
    await page.waitForURL((url) => !url.pathname.endsWith("/choose.html"));
    assert.ok((await page.locator(sign).count()) > 0, `${words} leads to one`);
  }
}
