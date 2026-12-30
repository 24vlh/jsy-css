import assert from "node:assert/strict";
import { focused, until } from "../still.mjs";

// Nothing lies on a picture, whatever its size and its shape. The box to tick, the name, the signs and
// the length stand below it, each with a place of its own, and the names of a row line up.
async function checkPlaces(page, origin) {
  await page.goto(`${origin}/example-media-library.html`);
  await page.addStyleTag({ url: `${origin}/all.css` });
  // Here every tile is measured at once, also those that the browser has not drawn yet.
  await page.addStyleTag({ content: ".jsy-tile { content-visibility: visible !important }" });
  const faults = await page.locator("#sample").evaluate((el) => {
    const found = [];
    const tile = (
      marks,
      length,
      select,
    ) => `<li class="jsy-tile"><a class="jsy-tile__open" href="#a">
      <span class="jsy-tile__frame"><span class="jsy-media jsy-media--crop"><img src="./images/south-quay.svg" alt=""></span>${marks}${length}</span>
      <span class="jsy-tile__name">South quay</span><span class="jsy-tile__detail">Picture</span></a>
      ${select ? '<label class="jsy-tile__select"><input type="checkbox" class="jsy-checkbox" aria-label="Select"></label>' : ""}</li>`;
    const count = (number) =>
      `<span class="jsy-tile__marks"><span class="jsy-status jsy-status--warning"></span><span class="jsy-count">${number}</span></span>`;
    const film = '<span class="jsy-tile__length">12:45</span>';
    const box = (part) => part.getBoundingClientRect();
    const words = (part) => {
      const range = document.createRange();
      range.selectNodeContents(part);
      return range.getClientRects()[0];
    };
    const check = ({ scale, direction, size, shape, ratio, marks, length, select }) => {
      el.dataset.jsyScale = scale;
      el.dir = direction;
      el.innerHTML = `<ul class="jsy-tiles" data-jsy-tile-size="${size}" style="--jsy-media-ratio:${ratio}">${tile(marks, length, select)}${tile("", "", select)}</ul>`;
      const at = `${size || "medium"}, ${shape}, ${scale} percent, ${direction}, ${select ? "box" : ""} ${marks ? "sign" : ""} ${length ? "length" : ""}`;
      const [first, second] = el.querySelectorAll(".jsy-tile");
      const whole = box(first);
      const parts = ["media", "tile__select", "tile__marks", "tile__length", "tile__name"]
        .map((name) => [name, first.querySelector(`.jsy-${name}`)])
        .filter(([, part]) => part)
        .map(([name, part]) => [name, name === "tile__name" ? words(part) : box(part)]);
      for (const [name, a] of parts) {
        if (
          a.left < whole.left - 1 ||
          a.right > whole.right + 1 ||
          a.top < whole.top - 1 ||
          a.bottom > whole.bottom + 1
        )
          found.push(`${name} leaves its tile: ${at}`);
        for (const [other, b] of parts)
          if (
            name < other &&
            a.left < b.right - 0.5 &&
            b.left < a.right - 0.5 &&
            a.top < b.bottom - 0.5 &&
            b.top < a.bottom - 0.5
          )
            found.push(`${name} covers ${other}: ${at}`);
      }
      const at100 = scale === 100;
      const picture = box(first.querySelector("img"));
      const [wide, high] = ratio.split("/").map(Number);
      if (Math.abs(picture.width / picture.height - wide / high) > 0.03 * (wide / high))
        found.push(`the picture has another shape: ${at}`);
      if (picture.width < whole.width - 14) found.push(`the picture is narrow: ${at}`);
      const time = first.querySelector(".jsy-tile__length");
      if (time && words(time).height > (30 * scale) / 100) found.push(`the length breaks: ${at}`);
      const names = [first, second].map((part) => words(part.querySelector(".jsy-tile__name")));
      const row = Math.abs(whole.top - box(second).top) < 1;
      if (at100 && !(marks && length) && row && Math.abs(names[0].top - names[1].top) > 1)
        found.push(`the names stand at different heights: ${at}`);
      if (!select) return;
      const target = box(first.querySelector("label"));
      if (target.width < 36 || target.height < 36) found.push(`a small target: ${at}`);
      // The box stands level with the first line of the name, or in the line above it on a narrow tile.
      const middle = (part) => (part.top + part.bottom) / 2;
      const level = Math.abs(middle(box(first.querySelector("input"))) - middle(names[0])) < 2;
      const narrow = size === "small" || (size === "" && (marks || length));
      if (at100 && !(narrow ? names[0].top >= target.bottom - 1 : level))
        found.push(`the box and the name: ${at}`);
      // Chosen, it looks different, and the picture keeps its place and its size.
      const look = () =>
        [".jsy-media", ".jsy-tile__open"].map((name) => {
          const { boxShadow, backgroundColor } = getComputedStyle(first.querySelector(name));
          return `${boxShadow} ${backgroundColor}`;
        });
      const before = look();
      first.querySelector("input").checked = true;
      const after = look();
      if (before[0] === after[0] || before[1] === after[1])
        found.push(`a chosen picture looks like the others: ${at}`);
      const same = box(first.querySelector("img"));
      if (same.width !== picture.width || same.top !== picture.top)
        found.push(`a chosen picture moves: ${at}`);
    };
    el.style.setProperty("--jsy-motion-duration", "0s");
    for (const scale of [100, 150, 200])
      for (const direction of ["ltr", "rtl"])
        for (const size of ["small", "", "large"])
          for (const [shape, ratio] of [
            ["wide", "1800 / 830"],
            ["very wide", "4 / 1"],
            ["screen", "16/10"],
            ["usual", "4 / 3"],
            ["tall", "3 / 4"],
          ])
            for (const select of [true, false])
              for (const [marks, length] of [
                ["", ""],
                [count(7), ""],
                [count(128), ""],
                [count(128), film],
                ["", film],
              ])
                check({ scale, direction, size, shape, ratio, marks, length, select });
    // Without a name the quiet line keeps its distance to the picture.
    el.innerHTML = `<ul class="jsy-tiles">${tile("", "", false).replace(/<span class="jsy-tile__name">.*?<\/span>/, "")}</ul>`;
    const [picture, detail] = [".jsy-media", ".jsy-tile__detail"].map((name) =>
      el.querySelector(name),
    );
    const gap = words(detail).top - box(picture).bottom;
    if (gap < 5 || gap > 10) found.push(`${gap} pixels between picture and detail`);
    return found;
  });
  assert.deepEqual(faults, []);

  // The picture opens and the box chooses, each at its own place.
  await page.goto(`${origin}/example-media-library.html`);
  const first = page.locator("#sample .jsy-tile").first();
  const hit = (part) =>
    first.evaluate((el, name) => {
      const { left, top, width, height } = el.querySelector(name).getBoundingClientRect();
      const under = (x, y) =>
        document.elementFromPoint(left + width * x, top + height * y).closest("a, label").localName;
      return [under(0.1, 0.1), under(0.9, 0.9), under(0.1, 0.9), under(0.5, 0.5)];
    }, part);
  assert.deepEqual(await hit(".jsy-media"), ["a", "a", "a", "a"]);
  assert.deepEqual(await hit("label"), ["label", "label", "label", "label"]);
}

export default async function (page, origin, scripts) {
  await page.goto(`${origin}/media-library.html`);
  const library = page.locator("#sample [data-library]");
  const tiles = library.locator(".jsy-tile");
  const links = tiles.locator("a");
  const details = library.locator("[data-details]");
  assert.equal(await tiles.count(), 11);
  const groups = page.locator("[data-tiles]").first();
  if (!scripts) {
    assert.equal(await groups.locator("input:visible, button:visible").count(), 0);
    // Every tile opens its file. Nothing to tick is offered.
    assert.match(await links.first().getAttribute("href"), /north-basin\.svg$/);
    assert.equal(await library.locator("input:visible").count(), 0);
    return;
  }
  assert.equal(await library.locator('a.jsy-tile__open[tabindex="0"]').count(), 1);

  // The keyboard moves in rows and columns, selects and opens.
  await links.first().focus();
  await page.keyboard.press("ArrowRight");
  await focused(links.nth(1));
  await page.keyboard.press("ArrowDown");
  const [above, below] = [
    await links.nth(1).boundingBox(),
    await page.locator(":focus").boundingBox(),
  ];
  assert.ok(Math.abs(above.x - below.x) < 1 && below.y > above.y, "The tile below");
  await page.keyboard.press("Home");
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Shift+Space");
  assert.equal(await library.locator(":checked").count(), 3);
  assert.equal(await library.locator("[data-count]").textContent(), "3 files selected");
  assert.equal(await library.locator("output").textContent(), "3 files selected");
  await page.keyboard.press("Control+a");
  assert.equal(await library.locator(":checked").count(), 11);
  await page.keyboard.press("Escape");
  assert.equal(await library.locator(":checked").count(), 0);

  // Open details follow the arrow keys. A film loads only when somebody plays it.
  await page.keyboard.press("Enter");
  await focused(library.locator("#media-title"));
  assert.equal(await details.locator("video").getAttribute("preload"), "none");
  await links.nth(2).focus();
  await page.keyboard.press("ArrowRight");
  assert.equal(await library.locator("#media-title").textContent(), "Red roofs");
  assert.equal(await details.locator("dd[data-file]").textContent(), "south-quay.svg");
  assert.equal(await links.nth(3).getAttribute("aria-current"), "true");
  await details.getByLabel("Description").fill("Red roofs behind a boat.");
  await details.getByRole("button", { name: "Save description" }).click();
  await focused(links.nth(3));
  assert.equal(await links.nth(3).locator("img").getAttribute("alt"), "Red roofs behind a boat.");

  // The pointer ticks a range with Shift and deletes after a question.
  const box = (i) => tiles.nth(i).locator("input");
  await box(4).click();
  await box(6).click({ modifiers: ["Shift"] });
  assert.equal(await library.locator(":checked").count(), 3);
  await library.getByRole("button", { name: "Delete" }).click();
  const question = library.locator("dialog");
  assert.match(await question.textContent(), /Delete 3 files\?/);
  await question.getByRole("button", { name: "Keep" }).click();
  await question.waitFor({ state: "hidden" });
  assert.equal(await tiles.count(), 11);
  await library.getByRole("button", { name: "Delete" }).click();
  await question.getByRole("button", { name: "Delete" }).click();
  await until(() =>
    page.evaluate(() => document.querySelectorAll("#sample .jsy-tile").length === 8),
  );
  await focused(links.nth(4));

  // Display settings or a signature in the address change neither the name nor the kind of a file.
  for (const name of ["media-library", "example-media-library"]) {
    await page.goto(`${origin}/${name}.html?appearance=light`);
    for (const [title, file, kind] of [
      ["Tide over one day", "north-basin.webm", "video"],
      ["Red roofs", "south-quay.svg", "img"],
    ]) {
      const link = tiles.filter({ hasText: title }).locator("a");
      await link.evaluate((el) => el.setAttribute("href", `${el.pathname}?appearance=light`));
      await link.click();
      assert.equal(await details.locator("dd[data-file]").textContent(), file);
      assert.equal(await details.locator(`[data-preview] > ${kind}`).count(), 1);
      if (kind === "img") await details.locator("[data-preview] img").evaluate((el) => el.decode());
      await page.keyboard.press("Escape");
    }
  }
  await page.goto(`${origin}/media-library.html?appearance=light`);
  // The bar keeps to the list. Where only the top of the list is in view, the buttons stay free.
  await page.addStyleTag({
    content: ".jsy-selection__bar { position: sticky !important; inset-block-end: 0.5rem }",
  });
  for (const [root, above] of [
    [
      library,
      library
        .getByRole("link", { name: "Add files" })
        .or(library.getByRole("button", { name: "Add files" })),
    ],
    [groups, groups.locator("[data-sizes]")],
  ]) {
    await root.locator(".jsy-tile input").first().click();
    await above.evaluate((el) =>
      window.scrollBy(0, el.getBoundingClientRect().bottom + 30 - window.innerHeight),
    );
    const button = await above.boundingBox();
    const bar = await root.locator("[data-chosen]").boundingBox();
    assert.ok(bar.y >= button.y + button.height, "The bar covers nothing above the list");
    // Every tile is drawn as soon as it comes into view.
    await root.locator(".jsy-tile").last().scrollIntoViewIfNeeded();
    const last = root.locator(".jsy-tile img").last();
    await until(() => last.evaluate((el) => el.complete && el.naturalWidth > 0));
    // The browser decides that with its next drawing.
    await until(
      () => last.evaluate((el) => el.checkVisibility({ contentVisibilityAuto: true })),
      true,
      "The last tile is never drawn",
    );
    // Drawn, not only loaded: the same field without its picture is the measure.
    const field = async () => (await last.screenshot()).length;
    await last.evaluate((el) => el.style.setProperty("opacity", "0"));
    const empty = await field();
    await last.evaluate((el) => el.style.removeProperty("opacity"));
    await until(field, (full) => full >= 1.5 * empty, `Without the picture ${empty} bytes`);
  }
  await page.goto(`${origin}/media-library.html`);

  // Groups: three sizes, and a range that runs from one group into the next.
  const pictures = groups.locator(".jsy-tile");
  const width = () => pictures.first().evaluate((el) => el.offsetWidth);
  const medium = await width();
  await groups.getByText("Large", { exact: true }).click();
  assert.ok((await width()) > medium);
  await groups.getByText("Small", { exact: true }).click();
  assert.ok((await width()) < medium);
  assert.match(await pictures.nth(1).textContent(), /Approved\s*2 notes/);
  await pictures.nth(5).locator("input").click();
  await pictures
    .nth(8)
    .locator("input")
    .click({ modifiers: ["Shift"] });
  assert.equal(await groups.locator("[data-count]").textContent(), "4 pictures selected");
  await pictures.nth(6).locator("a").focus();
  await page.keyboard.press("ArrowDown");
  assert.ok(
    await page.locator(":focus").evaluate((el) => el.closest("section").matches(":nth-child(2)")),
  );
  await page.keyboard.press("Escape");
  await groups.locator("[data-chosen]").waitFor({ state: "hidden" });
  await pictures
    .first()
    .locator("img")
    .evaluate((el) => {
      el.src = "data:image/png,none";
    });
  await pictures.first().locator('[data-jsy-state="failed"]').getByText("No picture").waitFor();

  await checkPlaces(page, origin);

  for (const [width, scale] of [
    [360, "100"],
    [320, "200"],
  ]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(`${origin}/media-library.html?scale=${scale}`);
    await links.first().click();
    assert.ok(await links.first().isHidden(), "The details cover the grid");
    const sizes = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    assert.ok(sizes[0] <= sizes[1], `${width} at ${scale}`);
    await details.getByRole("button", { name: "Back to the library" }).click();
    await focused(links.first());
  }
}
