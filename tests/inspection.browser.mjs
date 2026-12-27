import assert from "node:assert/strict";
import { iconSets } from "../scripts/icons.mjs";
import { fits, focused, fonts, until } from "./still.mjs";

const inSet = (id) => Object.keys(iconSets[id]).length;
const total = new Set(Object.values(iconSets).flatMap(Object.keys)).size;

async function icons(page, origin, scripts) {
  await page.goto(`${origin}/icons.html?appearance=contrast&theme=blue&scale=100`);
  const sample = page.locator("#sample");
  const glyphs = sample.locator("section svg");
  const icons = await glyphs.evaluateAll((nodes) =>
    nodes.map((node) => {
      const css = getComputedStyle(node);
      return [
        node.parentElement.textContent.trim(),
        node.innerHTML,
        css.width,
        node.getAttribute("aria-hidden"),
      ];
    }),
  );
  assert.equal(icons.length, total);
  assert.equal(new Set(icons.map(([name]) => name)).size, total);
  assert.equal(new Set(icons.map(([, drawing]) => drawing)).size, total);
  // The script puts each icon in a button, which has smaller icons.
  const expected = scripts ? "18px" : "21px";
  assert.ok(icons.every(([, , width, hidden]) => width === expected && hidden === "true"));
  for (const id of ["start", "stop"]) {
    const control = sample.locator(`[data-glyph="${id}"] svg.jsy-icon--solid path:first-child`);
    const [width, height, paint] = await control.evaluate((path) => {
      const { width, height } = path.getBBox();
      return [width, height, getComputedStyle(path).fill];
    });
    assert.ok(width >= 15 && height >= 15, id);
    assert.notEqual(paint, "none");
  }
  assert.equal(await sample.locator("section button").count(), scripts ? total : 0);
  assert.equal(await page.getByRole("link", { name: "Open files", exact: true }).count(), 1);
  if (!scripts) return;
  const filters = sample.locator("[data-filters]");
  const initial = page.viewportSize();
  // The search stays below the header. On a phone it would cover the results, so it scrolls away.
  for (const width of [390, 1366]) {
    await page.setViewportSize({ width, height: 768 });
    await sample
      .locator('[data-glyph="arrowRight"]')
      .evaluate((el) => el.scrollIntoView({ block: "center" }));
    const header = await page.locator(".masthead").boundingBox();
    const bar = await filters.boundingBox();
    if (width === 390) {
      assert.ok(bar.y + bar.height < header.y + header.height);
      continue;
    }
    assert.ok(Math.abs(bar.y - (header.y + header.height)) <= 1);
    assert.ok(bar.y + bar.height < 384);
    assert.ok(await filters.evaluate((el) => el.scrollWidth <= el.clientWidth));
  }
  await page.setViewportSize(initial);
  const choose = filters.locator("[data-group]");
  const search = filters.getByRole("searchbox");
  for (const id of Object.keys(iconSets)) {
    await choose.selectOption(id);
    assert.equal(await sample.locator("section button:visible").count(), inSet(id));
  }
  await choose.selectOption("desktop");
  for (const style of ["", "workstation", "saas", "website", "social", "desktop"]) {
    await filters.getByLabel("Visual class").selectOption(style);
    const chosen = style
      ? `svg.jsy-icon--${style}`
      : 'svg[class="jsy-icon"], svg[class="jsy-icon jsy-icon--solid"], svg[class="jsy-icon jsy-icon--directional"]';
    assert.equal(await glyphs.and(sample.locator(chosen)).count(), total);
    // Paint with a margin so the SVG viewport cannot hide a clipped stroke or end cap.
    const clipped = await glyphs.evaluateAll((nodes) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 104;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.setTransform(4, 0, 0, 4, 4, 4);
      const failures = [];
      for (const svg of nodes) {
        ctx.clearRect(-1, -1, 26, 26);
        for (const path of svg.querySelectorAll("path")) {
          const css = getComputedStyle(path);
          const shape = new Path2D(path.getAttribute("d"));
          if (css.fill !== "none") ctx.fill(shape);
          if (css.stroke !== "none") {
            ctx.lineWidth = parseFloat(css.strokeWidth);
            ctx.lineCap = css.strokeLinecap;
            ctx.lineJoin = css.strokeLinejoin;
            ctx.stroke(shape);
          }
        }
        ctx.clearRect(0, 0, 24, 24);
        if (ctx.getImageData(0, 0, 104, 104).data.some(Boolean))
          failures.push(svg.parentElement.dataset.glyph);
      }
      return failures;
    });
    assert.deepEqual(clipped, [], style);
    assert.equal(await sample.locator("section button:visible").count(), inSet("desktop"));
  }
  await search.fill("Back up");
  assert.equal(await sample.locator("section button:visible").count(), 2);
  await sample.getByRole("button", { name: "Backup", exact: true }).click();
  assert.match(await sample.locator("[data-source]").textContent(), /desktop\.svg#backup/);
  const modal = sample.locator("dialog");
  assert.equal(await modal.getByLabel("Visual class").inputValue(), "desktop");
  await modal.getByLabel("Action label").fill('Save "A" & <B>');
  await modal.getByLabel("Button style").selectOption("negative");
  await modal.locator("[data-tool] button").click();
  assert.match(await modal.locator("pre code").textContent(), /jsy-button--negative/);
  assert.equal(
    await modal.locator("pre code").evaluate((el) => {
      const doc = new DOMParser().parseFromString(el.textContent, "text/html");
      return doc.querySelector("button").getAttribute("aria-label");
    }),
    'Save "A" & <B>',
  );
  await page.keyboard.press("Escape");
  await choose.selectOption("website");
  assert.match(await filters.locator("output").textContent(), /No results/);
  await filters.getByRole("button").click();
  assert.equal(await sample.locator("section button:visible").count(), total);
  await sample.evaluate((root) => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    const use = document.createElementNS(svg.namespaceURI, "use");
    use.setAttribute("href", "./icons/desktop.svg#backup");
    svg.append(use);
    root.append(svg);
  });
  await until(() =>
    page.evaluate(() => document.querySelector("#sample use").getBBox().width === 20),
  );
  const sidebar = sample.getByRole("button", { name: "Sidebar", exact: true });
  await sidebar.press("Enter");
  const sidePreview = sample.getByRole("dialog", { name: "Sidebar" });
  assert.equal(
    await sidePreview.locator("[data-preview] path").first().getAttribute("d"),
    "M5 4H19Q22 4 22 7V17Q22 20 19 20H5Q2 20 2 17V7Q2 4 5 4ZM9 4V20",
  );
  await page.keyboard.press("Escape");
  assert.ok(await sidebar.evaluate((el) => el.matches(":focus")));
  const pdf = sample.getByRole("button", { name: "PDF", exact: true });
  await pdf.press("Enter");
  const dialog = sample.getByRole("dialog", { name: "PDF" });
  for (const [size, width] of [
    ["compact", "12px"],
    ["", "21px"],
    ["large", "42px"],
  ]) {
    await dialog.getByLabel("Icon size").selectOption(size);
    const preview = dialog.locator("[data-preview] svg");
    assert.equal(await preview.evaluate((svg) => getComputedStyle(svg).width), width);
    assert.equal(
      await dialog.locator("pre code").evaluate((block) => {
        const svg = new DOMParser()
          .parseFromString(block.textContent, "text/html")
          .querySelector("svg");
        for (const child of [...svg.childNodes]) if (child.nodeType === 3) child.remove();
        return svg.outerHTML;
      }),
      await preview.evaluate((svg) => svg.outerHTML),
    );
  }
  await dialog.getByRole("button", { name: "Copy SVG" }).click();
  await dialog.locator("output").filter({ hasText: "SVG copied" }).waitFor();
  assert.equal(
    await page.evaluate(() => navigator.clipboard.readText()),
    await dialog.locator("pre code").textContent(),
  );
  await page.keyboard.press("Escape");
  await focused(pdf);
}

async function walkthrough(page, origin) {
  await page.clock.install();
  await page.goto(`${origin}/inspection.html?appearance=dark&theme=blue&density=compact&scale=100`);
  await fonts(page);
  const local = [];
  page.on("request", (request) => local.push(request.resourceType()));
  const sample = page.locator("#sample");
  const get = (selector) => sample.locator(selector);
  const text = (selector) => get(selector).textContent();
  const click = (selector) => get(selector).click();
  const step = () => page.clock.fastForward(2500);
  const checkSelected = async (number) => {
    assert.equal(await text("#position"), `Signature ${number} of 3`);
    assert.match(await text('#rows [aria-current="true"]'), new RegExp(`^Signature ${number}`));
    assert.match(await text("#conclusion"), /^Review needed/);
  };
  const pdf = get('section[aria-labelledby="document-name"] .jsy-icon--large');
  const shape = await pdf.innerHTML();
  await checkSelected(1);
  await click("#evidence summary");
  assert.deepEqual(
    await get("#evidence").evaluate((detail) =>
      [detail, detail.querySelector("dl > div:last-child")].map(
        (el) => getComputedStyle(el).borderBlockEndWidth,
      ),
    ),
    ["1px", "0px"],
  );
  assert.equal(await text("#version"), "Revision 1 of 3");
  assert.match(await text("#finding"), /revision 1 only/);
  await click("#next");
  await checkSelected(2);
  await click("#explain");
  await get("dialog:modal").waitFor();
  await page.keyboard.press("Escape");
  assert.ok(await get("#explain:focus").isVisible());
  await checkSelected(2);
  await get("#next").press("Enter");
  await checkSelected(3);
  assert.ok(await get("#previous:focus").isVisible());
  await click("#outputs summary");
  assert.match(await text("#preview"), /Signature 1.*Signature 2.*Signature 3/);
  await click('[data-scope="extract"]');
  assert.match(await text("#preview"), /Review needed.*Signature 3 · Changed.*11:40 UTC/);
  await click('[data-scope="certificate"]');
  assert.match(await text("#preview"), /Certificate · Reed 03/);
  await click("#previous");
  await checkSelected(2);
  assert.doesNotMatch(await text("#preview"), /Reed 03/);
  assert.match(await text("#preview"), /Certificate · Unavailable/);
  assert.ok(await get("#save").isHidden());

  // Large text leaves no room for both, so the details follow the list.
  const stacked = () =>
    get(".jsy-panel-layout__detail").evaluate(
      (detail) => detail.offsetTop > detail.previousElementSibling.offsetTop,
    );
  assert.equal(await stacked(), false);
  const scale = page.getByRole("combobox", { name: "Example text size" });
  await scale.selectOption("200");
  assert.equal(await stacked(), true);
  await page.setViewportSize({ width: 320, height: 780 });
  await checkSelected(2);
  await fits(page);
  await page.setViewportSize({ width: 1400, height: 940 });
  await scale.selectOption("100");
  assert.equal(await stacked(), false);
  await click("#settings summary");
  await get("#policy").selectOption({ index: 1 });
  await click("#discard");
  assert.equal(await text("#applied"), "Revision and certificate");
  await checkSelected(2);
  await click("#settings summary");
  await get("#policy").selectOption({ index: 1 });
  await click("#apply");
  assert.ok(await get("progress").isVisible());
  assert.equal(await pdf.innerHTML(), shape);
  await step();
  await checkSelected(2);
  assert.equal(await text("#applied"), "Revision only");
  await click("#outputs summary");
  await click("#save");
  assert.match(await text("#receipt"), /taken/);
  await get("#filename").fill("second.txt");
  await click("#save");
  await step();
  assert.match(await text("#receipt"), /complete for second.txt/);
  await click("#settings summary");
  await click("#save");
  await click("#update");
  await click("#run");
  await step();
  assert.match(await text("#conclusion"), /Cancelled.*pending recheck/);
  assert.equal(await text("#receipt"), "");
  await click("#run");
  await step();
  await checkSelected(2);
  assert.equal(await text("#certificate"), "Reed 02");
  assert.equal(await pdf.innerHTML(), shape);

  async function simulate(result) {
    await click("#settings summary");
    await get("#scenario").selectOption(result);
    await click("#apply");
  }
  for (const [result, message] of [
    ["none", "No signatures"],
    ["unreadable", "Unreadable"],
    ["partial", "Partial check"],
    ["timeout", "Timed out"],
  ]) {
    await simulate(result);
    await step();
    assert.ok((await text("#conclusion")).includes(message));
    assert.doesNotMatch(await text("#conclusion"), /verified|passed/i);
    assert.equal(await text("#rows"), "");
    assert.equal(await text("#preview"), "");
    assert.ok(await get("#outputs").isHidden());
  }
  await click("#run");
  await step();
  await checkSelected(2);

  const picker = get('[type="file"]');
  const mixed = get('[data-document="mixed"]');
  const single = get('[data-document="single"]');
  // Replace both a slow success and a late error with the shorter sample.
  for (const late of ["default", "unreadable"]) {
    await mixed.press("Enter");
    if (late !== "default") await simulate(late);
    await single.dragTo(picker);
    await step();
    assert.equal(await text("#document-name"), "Pier plan.pdf");
    assert.equal(await text("#position"), "Signature 1 of 1");
    assert.doesNotMatch(await text("#preview"), /Basin|Signature [23]/);
    assert.equal(await get('[data-scope="report"]').getAttribute("aria-pressed"), "true");
  }
  await picker.evaluate((el) => {
    const transfer = new DataTransfer();
    for (const name of ["one.pdf", "two.pdf"]) transfer.items.add(new File(["sample"], name));
    el.dispatchEvent(
      new DragEvent("drop", { dataTransfer: transfer, bubbles: true, cancelable: true }),
    );
  });
  assert.match(await text("#file-error"), /one non-empty PDF/);
  for (const name of ["empty.pdf", "wrong.txt"]) {
    await picker.setInputFiles({
      name,
      mimeType: "application/pdf",
      buffer: Buffer.from(name === "empty.pdf" ? "" : "example"),
    });
    assert.ok(await get("#file-error").isVisible());
    assert.equal(await text("#document-name"), "Pier plan.pdf");
  }
  const name = "sample<mark>.pdf";
  await picker.setInputFiles({
    name,
    mimeType: "application/pdf",
    buffer: Buffer.from("synthetic"),
  });
  await step();
  await checkSelected(1);
  assert.equal(await text("#document-name"), name);
  assert.equal(await get("#document-name mark").count(), 0);
  assert.ok(await get("#file-error").isHidden());
  await scale.selectOption("125");
  assert.doesNotMatch(
    await page.locator(".source code").textContent(),
    /sample<mark|sample&lt;mark/,
  );
  assert.doesNotMatch(page.url(), /sample/);
  assert.deepEqual(
    local.filter((type) => type !== "font"),
    [],
  );
}

export async function verifyInspection(page, origin, scripts) {
  await icons(page, origin, scripts);
  if (!scripts) {
    await page.goto(`${origin}/inspection.html`);
    assert.ok(await page.locator("#inspection-fallback").isVisible());
    assert.ok(await page.locator("#inspection-demo").isHidden());
    await page
      .locator(".jsy-manual__example:not(:has(#sample)) .jsy-disclosure summary")
      .press("Enter");
    assert.ok(await page.locator(".jsy-manual__example:not(:has(#sample)) .jsy-facts").isVisible());
    return;
  }
  const test = await page
    .context()
    .browser()
    .newPage({ viewport: { width: 1400, height: 940 } });
  const errors = [];
  test.on("pageerror", (error) => errors.push(error.message));
  test.setDefaultTimeout(5000);
  try {
    await walkthrough(test, origin);
    assert.deepEqual(errors, []);
  } finally {
    await test.close();
  }
}
