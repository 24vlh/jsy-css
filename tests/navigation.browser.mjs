import assert from "node:assert/strict";
import { focused, fonts } from "./still.mjs";

async function disclosures(page) {
  const summaries = page.locator("#sample summary");
  await summaries.nth(0).press("Enter");
  await summaries.nth(1).press("Space");
  await summaries.nth(2).press("Enter");
  assert.deepEqual(
    await page.locator("#sample details").evaluateAll((items) => items.map((el) => el.open)),
    [true, false, true, false],
  );
  await page.keyboard.press("Space");
  assert.equal(await page.locator("#sample details[open]").count(), 1);
}

async function tabs(page, enhanced) {
  assert.equal(await page.getByRole("tablist").count(), enhanced ? 4 : 0);
  assert.equal(await page.locator(".jsy-tabs__panel:visible").count(), enhanced ? 4 : 15);
  if (!enhanced) return;
  await page.locator("#queue-tab").press("ArrowRight");
  await page.locator("#sent:visible").waitFor();
  await focused(page.locator("#sent-tab"));
  const selected = async (id) => {
    const tab = page.locator(`#${id}-tab`);
    assert.equal(await tab.getAttribute("aria-selected"), "true");
    assert.equal(await tab.getAttribute("aria-controls"), id);
    const panel = page.locator(`#${id}`);
    assert.ok(await panel.isVisible());
    assert.equal(await panel.getAttribute("aria-labelledby"), `${id}-tab`);
    assert.equal(await page.getByRole("tabpanel").count(), 4);
    assert.equal(await page.locator('[role="tab"][tabindex="0"]').count(), 4);
  };
  await page.locator("#current-tab").focus();
  for (const [key, id] of [
    ["ArrowRight", "events"],
    ["ArrowRight", "notes"],
    ["ArrowRight", "current"],
    ["ArrowLeft", "notes"],
    ["Home", "current"],
    ["End", "notes"],
  ]) {
    await page.keyboard.press(key);
    await focused(page.locator(`#${id}-tab`));
    await selected(id);
  }
  await page.locator("#sample").evaluate((el) => {
    el.dir = "rtl";
  });
  await page.keyboard.press("ArrowLeft");
  await selected("current");
  await page.locator("#summary-tab").press("ArrowDown");
  await focused(page.locator("#delays-tab"));
  await selected("summary");
  await page.keyboard.press("Enter");
  await selected("delays");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Space");
  await selected("sources");
  await page.keyboard.press("Home");
  await page.keyboard.press("Tab");
  await focused(page.locator("#sources"));
  await page.keyboard.press("Shift+Tab");
  await focused(page.locator("#sources-tab"));
  await page.getByRole("button", { name: "Reset" }).click();
  await page.locator("#summary").waitFor();
  await selected("summary");
}

async function openModal(page, id) {
  const trigger = `[commandfor="${id}"]`;
  await page.locator(trigger).press("Enter");
  const modal = page.locator(`#${id}:modal`);
  await modal.waitFor();
  await focused(page.locator(`#${id} button`));
  assert.equal(await modal.evaluate((el) => el.scrollTop), 0);
  return modal;
}

async function dialogs(page, enhanced) {
  const modal = await openModal(page, "report-preview");
  const trigger = '[commandfor="report-preview"]';
  await page.locator(trigger).evaluate((el) => el.focus());
  await focused(page.locator("#report-preview button"));
  await page.keyboard.press("Tab");
  await focused(page.locator("#report-preview a"));
  await page.keyboard.press("Shift+Tab");
  await focused(page.locator("#report-preview button"));
  await page.keyboard.press("Escape");
  await modal.waitFor({ state: "hidden" });
  await focused(page.locator(trigger));
  await page.keyboard.press("Enter");
  await modal.locator("button").click();
  await focused(page.locator(trigger));
  assert.equal(await page.locator("#key-button").isVisible(), enhanced);
  if (!enhanced) return;
  await page.locator("#key-button").click();
  assert.ok(await page.locator("#reading-key[open]:not(:modal)").isVisible());
  await page.locator(trigger).focus();
  await focused(page.locator(trigger));
  await page.locator("#reading-key button").press("Escape");
  await page.locator("#reading-key").waitFor({ state: "hidden" });
  await focused(page.locator("#key-button"));
}

async function drawers(page) {
  for (const direction of ["ltr", "rtl"]) {
    await page.locator("#sample").evaluate((el, dir) => {
      el.dir = dir;
    }, direction);
    for (const id of ["station-details", "navigation"]) {
      const drawer = await openModal(page, id);
      const left = (direction === "ltr") === (id === "navigation");
      const box = await drawer.boundingBox();
      assert.equal(box.x, left ? 0 : page.viewportSize().width - box.width);
      assert.equal(box.height, page.viewportSize().height);
      assert.equal(await drawer.evaluate((el) => getComputedStyle(el).animationName), "none");
      await drawer.locator("button").click();
      await focused(page.locator(`[commandfor="${id}"]`));
    }
  }
}

async function tooltips(page, enhanced) {
  const hint = page.locator("#curve-hint");
  assert.equal(await hint.isVisible(), !enhanced);
  assert.equal(await page.locator(".jsy-tooltip :is(a,button,input,[tabindex])").count(), 0);
  if (!enhanced) return;
  const trigger = '[aria-describedby="curve-hint"]';
  await page.locator(trigger).hover();
  await hint.waitFor();
  await hint.hover();
  await page.keyboard.press("Escape");
  await hint.waitFor({ state: "hidden" });
  await page.mouse.move(0, 0);
  await page.locator(trigger).focus();
  assert.ok(await hint.isVisible());
  await page.keyboard.press("Escape");
  await focused(page.locator(trigger));
  await hint.waitFor({ state: "hidden" });
  await page.keyboard.press("Tab");
  assert.ok(await page.locator("#station-hint:popover-open").isVisible());
  await page.keyboard.press("Tab");
  await page.locator("#station-hint").waitFor({ state: "hidden" });
}

async function popovers(page) {
  const trigger = '[popovertarget="report-links"]:not([popovertargetaction])';
  const links = page.locator("#report-links");
  await page.locator(trigger).press("Enter");
  await page.keyboard.press("Tab");
  await focused(page.locator("#report-links a:first-of-type"));
  await page.keyboard.press("Escape");
  await links.waitFor({ state: "hidden" });
  await focused(page.locator(trigger));
  await page.locator(trigger).click();
  await links.locator("button").click();
  await focused(page.locator(trigger));
  await page.locator(trigger).click();
  await page.locator('[popovertarget="time-note"]').first().click();
  await links.waitFor({ state: "hidden" });
  assert.ok(await page.locator("#time-note").isVisible());
  await page.mouse.click(2, 2);
  await page.locator("#time-note").waitFor({ state: "hidden" });
  // Leave some space below the trigger, but enough above for the entire surface.
  await page.setViewportSize({ width: 1150, height: 550 });
  await page.locator(trigger).evaluate((el) => el.scrollIntoView({ block: "start" }));
  await page.evaluate(() => window.scrollBy(0, -400));
  await page.locator(trigger).press("Enter");
  const box = await links.boundingBox();
  const button = await page.locator(trigger).boundingBox();
  assert.ok(box.y >= 0 && box.y + box.height <= button.y);
  assert.ok(await links.evaluate((el) => el.scrollHeight <= el.clientHeight));
}

async function narrowOverlays(page, origin) {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const [name, id] of [
    ["dialogs", "report-preview"],
    ["drawers", "station-details"],
    ["panel", "report-guide"],
  ]) {
    await page.goto(`${origin}/${name}.html?scale=200&appearance=contrast`);
    const modal = await openModal(page, id);
    assert.ok(
      await modal.evaluate((el) => {
        const title = el.querySelector("h2").getBoundingClientRect();
        const close = el.querySelector("button").getBoundingClientRect();
        return el.scrollWidth <= el.clientWidth && title.top >= 0 && close.bottom <= innerHeight;
      }),
      id,
    );
    await page.keyboard.press("Escape");
    await modal.waitFor({ state: "hidden" });
  }
  await page.locator('[popovertarget="report-times"]').first().click();
  const times = page.locator("#report-times");
  assert.ok(
    await times.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return (
        rect.left >= 0 &&
        rect.right <= innerWidth &&
        rect.top >= 0 &&
        rect.bottom <= innerHeight &&
        el.scrollWidth <= el.clientWidth
      );
    }),
  );
  await times.locator("button").click();
  await times.waitFor({ state: "hidden" });
}

export async function verifyNavigation(page, origin, enhanced) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const check of [disclosures, tabs, dialogs, drawers, tooltips, popovers]) {
    await page.goto(`${origin}/${check.name}.html`);
    await fonts(page);
    await check(page, enhanced);
  }
  await narrowOverlays(page, origin);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
}
