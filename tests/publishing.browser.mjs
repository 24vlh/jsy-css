import assert from "node:assert/strict";
import { until } from "./still.mjs";

async function galleryMenu(page, origin, enhanced) {
  await page.goto(`${origin}/gallery.html?theme=blue#film-outer-pier`);
  const menu = page.locator("[data-site-menu]");
  const open = menu.locator("[aria-haspopup]");
  const dialog = menu.locator("dialog");
  assert.equal(await open.isVisible(), enhanced);
  assert.equal(await menu.locator("[data-menu-directory]").isVisible(), !enhanced);
  if (!enhanced) {
    await menu.getByRole("link", { name: "Prints" }).press("Enter");
    await page.locator("#prints:target:focus").waitFor();
    return;
  }
  await open.press("Enter");
  await dialog.locator("img").waitFor();
  await page.keyboard.press("Escape");
  await menu.locator("[aria-haspopup]:focus").waitFor();
  await open.click();
  await dialog.locator('[href$="#prints"]').press("Enter");
  await page.locator("#prints:target:focus").waitFor();
  await dialog.waitFor({ state: "hidden" });
  assert.ok(await page.locator("#film-outer-pier").isVisible());

  // A missing feature image must never block the links.
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(`${origin}/site-menu.html?scale=200&appearance=contrast`);
  const image = dialog.locator("img");
  await image.evaluate((img) => {
    img.dataset.src = "data:image/svg+xml,invalid";
  });
  await open.click();
  const retry = dialog.locator("[data-retry]");
  await retry.waitFor();
  assert.ok(await dialog.locator(".jsy-link-groups__feature a").isVisible());
  await image.evaluate((img) => {
    img.dataset.src = "./images/north-basin.svg";
  });
  await retry.press("Enter");
  await dialog.locator(".jsy-link-groups__feature a:focus img").waitFor();
  await dialog.locator(".jsy-identity").evaluate((el) => {
    el.style.setProperty("--jsy-mark-width", "9em");
    el.querySelector("span").textContent = "NorthBasinIllustratedObservationStation";
  });
  assert.ok(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth));
  await dialog.locator("[data-close]").click();
  await dialog.waitFor({ state: "hidden" });
}

async function reader(page, origin, enhanced) {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${origin}/article.html`);
  for (const id of ["curve", "time", "film"]) {
    const source = id === "film" ? "source-films" : "source-basin";
    await page.locator(`#cite-${id}`).press("Enter");
    await page.locator(`#${source}:target:focus`).waitFor();
    await page.locator(`#${source} a[href="#cite-${id}"]`).press("Enter");
    await page.locator(`#cite-${id}:target:focus`).waitFor();
  }
  const controls = page.locator("[data-reader]");
  assert.equal(await controls.isVisible(), enhanced);
  if (!enhanced) return;
  const markers = page.locator(".jsy-document__markers");
  const save = markers.nth(1).locator("button");
  const resume = controls.locator("[data-resume]");
  const focus = controls.locator("[data-focus]");
  assert.equal(await controls.locator("[data-count]").textContent(), "0 read");
  await markers.first().locator("input").check();
  await markers.first().locator("button").click();
  await save.click();
  assert.equal(await markers.locator("[aria-pressed=true]").count(), 1);
  assert.equal(await resume.getAttribute("href"), "#intervals");
  assert.equal(await controls.locator("[data-count]").textContent(), "1 read");
  assert.equal(await page.locator(".jsy-document__read:visible").count(), 1);
  await resume.press("Enter");
  await page.locator("#intervals:target:focus").waitFor();
  await controls.getByText("Section 2 of 5").waitFor();
  await focus.click();
  assert.equal(await page.locator(".jsy-masthead").isVisible(), false);
  await page.locator("#intervals:focus").waitFor();
  await page.keyboard.press("Escape");
  await page.locator(".jsy-masthead").waitFor();
  await controls.locator("summary").click();
  await controls.locator("#text-size").selectOption("150");
  await controls.locator("#line-length").selectOption("52ch");
  await focus.click();
  await controls.locator("[type=reset]").click();
  assert.equal(await resume.isVisible(), false);
  assert.equal(await controls.locator("[data-count]").textContent(), "0 read");
  assert.equal(await focus.getAttribute("aria-pressed"), "false");
  assert.equal(await controls.locator("#line-length").inputValue(), "66ch");
  await until(() =>
    page.evaluate(() => !document.querySelector(".jsy-document__body").dataset.jsyScale),
  );
  await page.setViewportSize({ width: 360, height: 740 });
  await save.click();
  await markers.nth(1).locator("a").click();
  await resume.click();
  await page.locator("#intervals:target:focus").waitFor();
  await page.reload();
  assert.equal(await resume.isVisible(), false);
}

async function sharing(page, origin, enhanced) {
  // Keep the synthetic device API on a separate page so it cannot affect other examples.
  const example = await page.context().newPage();
  await example.addInitScript(() => {
    Object.defineProperty(navigator, "share", {
      value: async (payload) => {
        window.shared = payload;
        if (window.failure) throw new DOMException("Test", window.failure);
      },
    });
  });
  await example.goto(`${origin}/sharing.html?theme=blue#sample`);
  const group = example.locator("[data-share]");
  const address = group.locator("input");
  const share = group.locator("[data-send]");
  const status = group.getByRole("status");
  assert.equal(await group.locator("nav a").count(), 3);
  assert.equal(await share.isVisible(), enhanced);
  const url = "https://example.org/field-notes/tide-chart";
  assert.equal(await address.inputValue(), enhanced ? url : url.slice(8));
  if (enhanced) {
    await share.click();
    assert.deepEqual(await example.evaluate(() => window.shared), {
      title: "How to read a tide chart",
      url,
    });
    await example.evaluate(async () => {
      await navigator.clipboard.writeText("Unchanged");
      window.failure = "AbortError";
    });
    await share.click();
    assert.match(await status.textContent(), /cancelled/);
    await example.evaluate(() => {
      window.failure = "NotAllowedError";
    });
    await share.click();
    assert.match(await status.textContent(), /unavailable/);
    assert.equal(await example.evaluate(() => navigator.clipboard.readText()), "Unchanged");
    await group.locator("[data-copy-link]").click();
    await group.getByText("Link copied.").waitFor();
    assert.equal(await example.evaluate(() => navigator.clipboard.readText()), url);
    await example.evaluate(() =>
      Object.defineProperty(navigator, "clipboard", { value: undefined }),
    );
    await group.locator("[data-copy-link]").click();
    await group.locator("input:focus").waitFor();
    assert.ok(
      await address.evaluate(
        (el) => el.selectionStart === 0 && el.selectionEnd === el.value.length,
      ),
    );
  }
  await example.close();
}

async function codeFiles(page, origin, enhanced) {
  await page.goto(`${origin}/technical.html#check`);
  const group = page.locator("[data-code-files]");
  const open = group.locator("[data-preview]");
  const code = group.locator("pre:visible");
  assert.equal(await open.isVisible(), enhanced);
  assert.equal(await code.count(), enhanced ? 1 : 2);
  assert.match(await code.first().textContent(), /1.5, null, 1.8/);
  if (!enhanced) return;
  await group.locator("select").selectOption("mean.js");
  const mean = await code.textContent();
  assert.match(mean, /import .*readings.js/);
  await open.press("Enter");
  await group.locator("dialog[open]").waitFor();
  await group.locator("[data-copy]").click();
  await group.getByText("Copied").waitFor();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), mean);
  await group.locator("[data-wrap]").click();
  await group.locator("select").selectOption("readings.js");
  assert.equal(await group.locator("output").textContent(), "");
  await page.keyboard.press("Escape");
  await group.locator("[data-preview]:focus").waitFor();
  assert.equal(await group.locator("[data-wrap]").getAttribute("aria-pressed"), "false");
  assert.match(await code.textContent(), /export const heights/);
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await group.locator("[data-copy]").click();
  assert.equal(await page.evaluate(() => getSelection().toString()), await code.textContent());
  await open.click();
  await group.locator("[data-close]").click();
  await group.locator("[data-preview]:focus").waitFor();
}

export async function verifyPublishing(page, origin, enhanced) {
  await galleryMenu(page, origin, enhanced);
  await reader(page, origin, enhanced);
  await sharing(page, origin, enhanced);
  await codeFiles(page, origin, enhanced);
  await page.setViewportSize({ width: 1280, height: 800 });
}
