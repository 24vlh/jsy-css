import assert from "node:assert/strict";
import { rewritten } from "../rewritten.mjs";
import { until } from "../still.mjs";

export default async function (page, origin, scripts) {
  if (scripts) {
    await page.goto(`${origin}/quantities.html`);
    // A step tells the page the same as typing does.
    await page.evaluate(() => {
      window.heard = [];
      for (const name of ["input", "change"])
        document.addEventListener(name, (event) => window.heard.push(`${name} ${event.target.id}`));
    });
    await page.getByRole("button", { name: "Increase reports per page" }).click();
    assert.deepEqual(await page.evaluate(() => window.heard), ["input reports", "change reports"]);
    // A number without limits, whose name stands in the field itself.
    await rewritten(page, `${origin}/example-quantities.html`, (html) =>
      html
        .replace(/<label[^>]*for="reports">.*?<\/label>/, "")
        .replace('value="5" min="1" max="10"', 'value="0" aria-label="Reports"'),
    );
    const reports = page.getByRole("spinbutton", { name: "Reports" });
    const less = page.getByRole("button", { name: "Decrease reports per page" });
    assert.equal(await less.getAttribute("aria-disabled"), "false", "No limit is not zero");
    await less.click();
    assert.equal(await reports.inputValue(), "-1");
    assert.match(
      await page.locator('#sample [role="status"]').first().textContent(),
      /^Reports -1/,
    );
  }
  // A rejected file turns the whole drop area red.
  await page.goto(`${origin}/inspection.html`);
  const area = page.locator(".jsy-drop-area").first();
  const colour = () => area.evaluate((el) => getComputedStyle(el).borderTopColor);
  const red = await area.evaluate((el) => {
    const probe = document.createElement("i");
    probe.style.color = "var(--jsy-color-negative)";
    el.append(probe);
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  });
  assert.notEqual(await colour(), red);
  await area.locator("input").evaluate((el) => el.setAttribute("aria-invalid", "true"));
  await until(colour, red, "The area turns red");
}
