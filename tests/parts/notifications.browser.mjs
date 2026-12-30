import assert from "node:assert/strict";
import { focused, held, hidden, until } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/notices.html`);
  const close = page.getByRole("button", { name: "Close reporting schedule" });
  if (!scripts) await hidden(page.locator('#schedule [aria-label="Close reporting schedule"]'));
  else {
    // The cross stands in the top corner and does not cover the words.
    const words = await page.locator("#schedule .jsy-notice__content").boundingBox();
    const cross = await close.boundingBox();
    assert.ok(cross.x >= words.x + words.width - 1);
  }
  await page.goto(`${origin}/notifications.html`);
  if (!scripts) {
    await hidden(page.locator("#sample [data-dialog]"));
    return;
  }
  const region = page.locator('.jsy-toast-region[aria-label="Report notifications"]');
  const dialog = page.locator("#report-details");
  await page.locator('[commandfor="report-details"]').click();
  // The message leaves by itself after some seconds, so its time stands still here.
  await held(page, async () => {
    await dialog.getByRole("button", { name: "Save report" }).click();
    // The message is in front of the dialog and answers there.
    const cross = region.locator("#saved [data-dismiss]");
    await cross.waitFor();
    assert.ok(await region.evaluate((el) => Boolean(el.closest("dialog:modal"))));
    const reachable = await cross.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
      return el.contains(top);
    });
    assert.ok(reachable);
    await cross.click();
    await region.locator("#saved").waitFor({ state: "hidden" });
    assert.ok(await dialog.evaluate((el) => el.contains(document.activeElement)));
    await dialog.getByRole("button", { name: "Save report" }).click();
    await dialog.getByRole("button", { name: "Close" }).first().click();
    await dialog.waitFor({ state: "hidden" });
    await focused(page.locator('[commandfor="report-details"]'));
    // It leaves the dialog when the browser tells the page that this one has closed.
    await until(() => region.evaluate((el) => Boolean(el.closest("dialog"))), false);
    assert.ok(
      await region.locator("#saved").isVisible(),
      "The message stays after the dialog closes",
    );
  });
}
