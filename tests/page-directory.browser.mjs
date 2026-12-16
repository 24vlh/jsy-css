import assert from "node:assert/strict";
import { compositions, pages } from "../scripts/guide.mjs";
import { profiles } from "../scripts/places.mjs";

function destinations(links) {
  return links.evaluateAll((items) => items.map((item) => new URL(item.href).pathname).sort());
}

function paths(entries) {
  return Object.keys(entries)
    .map((id) => `/${id}.html`)
    .sort();
}

async function verifySearch(page, all) {
  const trigger = page.getByRole("button", { name: "Search guide" });
  const dialog = page.getByRole("dialog", { name: "Search guide" });
  const input = dialog.getByRole("searchbox");
  const scope = dialog.getByRole("combobox");
  const links = dialog.getByRole("link");
  const count = dialog.locator("output");
  const focused = (control) => control.evaluate((el) => el === document.activeElement);

  await trigger.click();
  assert.ok(await focused(input));
  assert.deepEqual(await destinations(links), all);
  assert.equal(await dialog.locator('[aria-current="page"]').count(), 1);
  await scope.selectOption("examples");
  assert.deepEqual(await destinations(links), paths(compositions));
  await input.fill("Wéstern INLET");
  assert.deepEqual(await destinations(links.first()), ["/western-inlet.html"]);
  await input.fill("never-matches-xyz");
  assert.equal(await links.count(), 0);
  assert.equal(await count.textContent(), "0 pages");
  assert.ok(await dialog.getByText("No matching pages").isVisible());
  await input.press("Enter");
  await dialog.getByRole("button", { name: "Clear" }).click();
  assert.ok(await focused(input));
  assert.equal(await scope.inputValue(), "");
  assert.equal(await input.inputValue(), "");
  assert.equal(await count.textContent(), `${all.length} pages`);

  await scope.selectOption("guide");
  assert.deepEqual(await destinations(links), paths(pages));
  await input.fill(".jsy-answer-card__stub");
  assert.equal(await count.textContent(), "1 page");
  assert.equal(await links.getAttribute("aria-current"), null);
  await input.fill(".jsy-answer-card");
  assert.equal(await count.textContent(), "2 pages");
  assert.deepEqual(await destinations(links), ["/answer-cards.html", "/reading-journey.html"]);
  await input.press("ArrowDown");
  assert.ok(await focused(dialog.getByRole("link", { name: "Answer cards" })));
  await page.keyboard.press("ArrowUp");
  assert.ok(await focused(input));
  await input.press("Escape");
  assert.ok(await dialog.isHidden());
  assert.ok(await focused(trigger));

  await page.setViewportSize({ width: 320, height: 640 });
  await trigger.press("Control+k");
  assert.ok(await focused(input));
  await dialog.getByRole("button", { name: "Clear" }).click();
  await input.fill("jsy-answer-card");
  assert.deepEqual(await destinations(links.first()), ["/answer-cards.html"]);
  assert.ok(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth));
  await input.press("Enter");
  await page.waitForURL("**/answer-cards.html*");
  assert.equal(new URL(page.url()).search, "?appearance=dark&theme=blue");
}

export async function verifyPageDirectory(page, origin, scripts) {
  const wide = { width: 1280, height: 800 };
  await page.setViewportSize(wide);
  await page.goto(`${origin}/page-directory.html?appearance=dark&theme=blue`);
  const all = paths({ ...pages, ...compositions });
  assert.deepEqual(await destinations(page.locator(".sidebar nav a")), all);
  const directory = page.getByRole("navigation", { name: "Related guide pages" });
  const list = directory.locator("ul").first();
  const columns = () =>
    list.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
  assert.equal(await directory.getByRole("heading").count(), 2);
  assert.equal(await directory.getByRole("link").count(), 6);
  assert.ok(await directory.locator('[aria-current="page"]').getByText("Current page").isVisible());
  assert.equal(await columns(), 2);
  await list.evaluate((el) => el.classList.add("jsy-page-directory__list--single"));
  assert.equal(await columns(), 1);
  await list.evaluate((el) => el.classList.remove("jsy-page-directory__list--single"));
  await directory.evaluate((el) => {
    el.style.inlineSize = "20em";
    el.dir = "rtl";
  });
  assert.equal(await columns(), 1);
  assert.match(
    await list
      .locator(".jsy-page-directory__arrow")
      .first()
      .evaluate((el) => getComputedStyle(el).transform),
    /^matrix\(-1,/,
  );
  if (scripts) {
    await verifySearch(page, all);
  } else {
    assert.ok(await page.locator(".guide-find").isHidden());
    await directory.getByRole("link", { name: "Site headers" }).press("Enter");
    await page.waitForURL("**/masthead.html");
  }

  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(`${origin}/site.html?theme=blue`);
  await page.getByRole("link", { name: /Browse all pages/ }).press("Enter");
  await page.waitForURL("**/contents.html*");
  const site = page.getByRole("navigation", { name: "Field guide pages" });
  assert.equal(await site.getByRole("heading").count(), 5);
  const { desktop, panel, rounds, desk, ...coastalPages } = compositions;
  assert.deepEqual(await destinations(site.getByRole("link")), paths(coastalPages));
  assert.deepEqual(
    await destinations(site.locator("section").last().locator("a")),
    paths(profiles),
  );
  assert.ok(await site.locator('[aria-current="page"]').getByText("Current page").isVisible());
  assert.ok(
    await site.locator("a").evaluateAll((links) =>
      links.every((link) =>
        link
          .getAttribute("aria-describedby")
          .split(" ")
          .every((id) => link.querySelector(`#${id}`)?.textContent),
      ),
    ),
  );
  await site.getByRole("link", { name: "Western inlet" }).press("Enter");
  await page.waitForURL("**/western-inlet.html*");
  await page.locator("footer").getByRole("link", { name: "Field guide directory" }).click();
  await page.waitForURL("**/contents.html*");
  assert.equal(new URL(page.url()).search, scripts ? "?theme=blue" : "");
  await page.setViewportSize(wide);
}
