import assert from "node:assert/strict";

async function checkFacts(page) {
  const facts = page.locator(".jsy-setup__summary .jsy-facts").first();
  const values = await facts.locator("dd").allTextContents();
  assert.equal(values.length, 6);
  assert.deepEqual(await page.locator(".jsy-cover dd").allTextContents(), values.slice(0, 3));
  assert.deepEqual(
    await page.locator(".jsy-comparison__field").allTextContents(),
    await facts.locator("dt").allTextContents(),
  );
  assert.deepEqual(
    await page.locator(".jsy-comparison__values > div:nth-child(2) dd").allTextContents(),
    values,
  );
  const weights = page.getByLabel("Weight", { exact: true });
  assert.deepEqual(await weights.locator("dt").allTextContents(), [
    "Pocket 1",
    "Field 2",
    "Deck 4",
  ]);
  assert.deepEqual(
    await weights.locator("dd").allTextContents(),
    await page
      .locator("input[name=recorder]")
      .evaluateAll((inputs) => inputs.map((el) => `${el.dataset.grams} g`)),
  );
  const styles = await weights
    .locator("dd")
    .evaluateAll((items) => items.map((el) => getComputedStyle(el).fontWeight));
  assert.equal(new Set(styles).size, 1);
}

async function checkDividers(summary) {
  const facts = summary.locator(".jsy-facts");
  const disclosure = summary.locator(".jsy-disclosure");
  assert.equal(
    await disclosure.evaluate((el) => getComputedStyle(el).borderBlockStartWidth),
    "1px",
  );
  for (const [columns, count] of [
    [1, 6],
    [2, 6],
    [2, 5],
    [3, 5],
  ]) {
    const rows = await facts.evaluate(
      (list, { columns, count }) => {
        list.style.setProperty(
          "--jsy-fact-column",
          `calc((100% - ${columns - 1} * var(--jsy-gap)) / ${columns})`,
        );
        while (list.childElementCount > count) list.lastElementChild.remove();
        const cells = [...list.children];
        const last = cells.at(-1).offsetTop;
        return {
          rows: new Set(cells.map((el) => el.offsetTop)).size,
          bottom: cells
            .filter((el) => el.offsetTop === last)
            .map((el) => getComputedStyle(el).borderBlockEndWidth),
          separator: getComputedStyle(cells[columns]).borderBlockStartWidth,
        };
      },
      { columns, count },
    );
    assert.equal(rows.rows, Math.ceil(count / columns));
    assert.deepEqual(rows.bottom, Array(count % columns || columns).fill("0px"));
    assert.equal(rows.separator, "1px");
  }
  await disclosure.evaluate((el) => {
    el.hidden = true;
  });
  assert.equal(
    await facts
      .locator("div")
      .last()
      .evaluate((el) => getComputedStyle(el).borderBlockEndWidth),
    "1px",
  );
}

export async function verifyEquipment(page, origin, scripts) {
  const wide = { width: 1280, height: 800 };
  await page.setViewportSize(wide);
  await page.goto(`${origin}/specifications.html?theme=blue`);
  await checkDividers(page.locator("#sample .jsy-setup__summary"));
  await page.goto(`${origin}/reading-room.html?theme=teal`);
  await page.getByRole("link", { name: /Explore the field recording kit/ }).press("Enter");
  await page.waitForURL("**/equipment.html*");
  if (scripts) assert.equal(new URL(page.url()).search, "?theme=teal");
  assert.equal(await page.locator(".jsy-masthead [aria-current]").textContent(), "Journal");
  assert.equal(
    await page.locator(".jsy-footer [aria-current]").textContent(),
    "Field recording kit",
  );
  await page.getByRole("img", { name: /handheld recorder/ }).waitFor();
  await checkFacts(page);
  await page.evaluate(() => document.fonts.ready);
  const features = page.locator(".jsy-features");
  const specs = page.locator(".jsy-setup__summary").first();
  const list = await features.boundingBox();
  assert.ok(list.x + list.width <= (await specs.boundingBox()).x);
  assert.equal(await features.locator("li").count(), 3);
  assert.equal(
    await features
      .locator("li")
      .first()
      .evaluate((el) => getComputedStyle(el, "::marker").fontWeight),
    "600",
  );
  // A narrow host should stack the summary even on a desktop.
  await page
    .locator(".jsy-setup")
    .first()
    .evaluate((el) => (el.style.inlineSize = "24em"));
  const narrow = await features.boundingBox();
  assert.ok(narrow.y + narrow.height <= (await specs.boundingBox()).y);
  await page
    .locator(".jsy-setup")
    .first()
    .evaluate((el) => el.style.removeProperty("inline-size"));
  await specs.locator("summary").press("Enter");
  assert.equal(await specs.locator(".jsy-disclosure__body").isVisible(), true);
  await page.getByRole("link", { name: "Compare models" }).press("Enter");
  await page.locator("#compare:target:focus").waitFor();
  const filter = page.locator("[data-models] input");
  const labels = page.locator(".jsy-comparison__field:visible");
  assert.equal(await labels.count(), 6);
  assert.equal(await filter.isVisible(), scripts);
  if (scripts) {
    await filter.press("Space");
    assert.deepEqual(await labels.allTextContents(), [
      "Channels",
      "Weight",
      "Battery life",
      "Storage",
    ]);
    assert.equal(await page.locator("[data-models] output").textContent(), "4 of 6 specifications");
  }
  await page.setViewportSize({ width: 320, height: 740 });
  const first = page.locator(".jsy-comparison__values > div").first();
  assert.equal(await first.evaluate((el) => getComputedStyle(el).display), "flex");
  await page.getByRole("link", { name: /Choose a recorder/ }).press("Enter");
  await page.locator("#kit:target:focus").waitFor();
  const kit = page.locator("[data-kit]");
  const total = kit.locator("output");
  const initial = kit.getByRole("radio", { name: /Field 2/ });
  assert.equal(await kit.locator("[data-manual]").isVisible(), !scripts);
  assert.equal(await total.isVisible(), scripts);
  if (scripts) assert.equal(await total.textContent(), "Total weight · 192 g");
  await initial.press("ArrowRight");
  await kit.getByRole("checkbox", { name: /Windscreen/ }).press("Space");
  await kit.getByRole("checkbox", { name: /Headphones/ }).press("Space");
  assert.equal(await kit.getByRole("radio", { name: /Deck 4/ }).isChecked(), true);
  if (scripts) {
    assert.deepEqual(await kit.locator("dt").allTextContents(), ["Deck 4", "Headphones"]);
    assert.equal(await total.textContent(), "Total weight · 492 g");
  }
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
  await kit.getByRole("button", { name: "Reset kit" }).press("Enter");
  assert.equal(await initial.isChecked(), true);
  if (scripts) await total.filter({ hasText: "192 g" }).waitFor();
  await kit.getByRole("link", { name: "Compare again" }).press("Enter");
  await page.locator("#compare:target:focus").waitFor();
  assert.equal(await labels.count(), scripts ? 4 : 6);
  await page
    .locator(".jsy-invitation")
    .getByRole("link", { name: "Watch South quay" })
    .press("Enter");
  await page.waitForURL("**/gallery.html*#film-south-quay");
  await page.locator("video:target").waitFor();
  await page.setViewportSize(wide);
  if (scripts) {
    const reset = page.getByRole("button", { name: "Reset", exact: true });
    await page.goto(`${origin}/comparisons.html`);
    await filter.check();
    await reset.click();
    await page.locator("[data-models] output").filter({ hasText: "6 of 6" }).waitFor();
    assert.equal(await labels.count(), 6);
    await page.goto(`${origin}/kits.html`);
    await kit.getByRole("checkbox", { name: /Table stand/ }).check();
    assert.equal(await total.textContent(), "Total weight · 288 g");
    await reset.click();
    await total.filter({ hasText: "192 g" }).waitFor();
  }
}
