import assert from "node:assert/strict";
import { focused } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.setViewportSize({ width: 1280, height: 900 });
  const asked = [];
  const listen = (request) => {
    if (request.url().includes("frame-player")) asked.push(request.url());
  };
  page.on("request", listen);
  await page.goto(`${origin}/example-consent.html`);
  const root = page.locator("#sample");
  const notice = root.locator(".jsy-consent");
  const gate = root.locator(".jsy-gate");
  assert.ok(await notice.isVisible());
  // Both answers look the same and nothing takes the focus.
  const answers = await notice.locator(".jsy-consent__answers button").evaluateAll((buttons) =>
    buttons.map((button) => {
      const { width, height } = button.getBoundingClientRect();
      const style = getComputedStyle(button);
      return [
        Math.round(width),
        Math.round(height),
        style.backgroundColor,
        style.color,
        style.fontWeight,
      ];
    }),
  );
  assert.deepEqual(answers[0], answers[1]);
  assert.equal(await page.evaluate(() => document.activeElement.localName), "body");
  assert.ok(await gate.getByRole("link").isVisible());
  if (!scripts) {
    assert.deepEqual(asked, []);
    page.off("request", listen);
    return;
  }
  const reopen = root.getByRole("button", { name: "Privacy choices" });
  await reopen.waitFor({ state: "hidden" });
  await notice.getByRole("button", { name: "Refuse all" }).press("Enter");
  await notice.waitFor({ state: "hidden" });
  await focused(reopen);
  assert.deepEqual(asked, []);
  assert.equal(await gate.locator("iframe").count(), 0);

  await reopen.press("Enter");
  await notice.locator("h3:focus").waitFor();
  await notice.getByRole("switch", { name: /^Films/ }).check();
  await notice.getByRole("button", { name: "Save my choice" }).click();
  await gate.locator("iframe").waitFor();
  await gate.locator(".jsy-state__message").waitFor({ state: "hidden" });
  assert.match(await root.locator("output").textContent(), /films/);
  // The question keeps its room until it has faded. Then the page gets shorter and everything on it moves.
  await notice.waitFor({ state: "hidden" });
  // Refusing later takes the film away again.
  await reopen.click();
  await notice.getByRole("button", { name: "Refuse all" }).click();
  assert.equal(await gate.locator("iframe").count(), 0);
  await notice.waitFor({ state: "hidden" });
  await gate.getByRole("button", { name: "Allow films" }).click();
  await gate.locator("iframe").waitFor();

  // On a phone the notice leaves room to read, and it never covers the last line.
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(`${origin}/example-consent.html`);
  assert.ok((await notice.boundingBox()).height <= 0.7 * 740 + 1);
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  const [text, question] = [await root.locator("footer").boundingBox(), await notice.boundingBox()];
  assert.ok(text.y + text.height <= question.y);
  page.off("request", listen);
}
