import assert from "node:assert/strict";
import { fits, until } from "../still.mjs";

export default async function (page, origin, scripts) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${origin}/live-events.html`);
  const event = page.locator("#sample .jsy-live");
  const main = event.locator(
    ".jsy-button--primary:visible, .jsy-live__actions > .jsy-button:visible",
  );
  assert.equal(await main.count(), 1);
  const file = decodeURIComponent(await event.locator("[data-calendar]").getAttribute("href"));
  assert.match(file, /BEGIN:VEVENT[\s\S]*DTSTART:\d{8}T\d{6}Z[\s\S]*END:VCALENDAR/);
  if (!scripts) {
    assert.match(await event.locator("time").textContent(), /UTC/);
    await event.locator("[data-countdown]").waitFor({ state: "hidden" });
    return;
  }
  const select = page.locator("#sample select");
  const units = () => event.locator(".jsy-live__unit > span").allTextContents();
  assert.match((await units()).join(" "), /^days? hours? minutes?$/);
  assert.match(await event.locator(".jsy-live__when small").textContent(), /^Your time, .+ UTC/);
  await select.selectOption("soon");
  const seconds = event.locator(".jsy-live__unit").last().locator("strong");
  const before = await seconds.textContent();
  await until(() =>
    page.evaluate(
      (old) =>
        [...document.querySelectorAll("#sample .jsy-live__unit strong")].at(-1).textContent !== old,
      before,
    ),
  );
  for (const [state, label, action] of [
    ["soon", "Starts soon", "Take a seat"],
    ["live", "Live", "Watch now"],
    ["ended", "Ended", "See the next events"],
    ["recording", "Recording", "Watch the recording"],
  ]) {
    await select.selectOption(state);
    assert.equal(await event.getAttribute("data-jsy-state"), state);
    assert.equal(await event.locator("[data-label]").textContent(), label);
    assert.equal(await main.count(), 1, state);
    assert.match(await main.textContent(), new RegExp(action));
    assert.match(await event.locator("output").textContent(), new RegExp(`^${label}`));
  }
  await event.locator("[data-countdown]").waitFor({ state: "hidden" });
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(`${origin}/example-live-events.html?scale=200`);
  await fits(page);
}
