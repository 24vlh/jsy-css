import assert from "node:assert/strict";
import { fits, focused, fonts, scroll, still, until } from "../still.mjs";

async function wide(page, origin, scripts) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${origin}/example-masthead.html`);
  await fonts(page);
  const header = page.locator("#sample .jsy-masthead");
  const [guides, stations] = [0, 1].map((i) => header.locator("details").nth(i));
  await header.locator(".jsy-masthead__toggle").waitFor({ state: "hidden" });
  assert.ok(await header.locator(".jsy-masthead__action").isVisible());
  // Everything stands in one row.
  const row = await header
    .locator(
      ".jsy-identity, .jsy-masthead__links > a, .jsy-masthead__links summary, .jsy-masthead__tools",
    )
    .evaluateAll((items) =>
      items.map((item) => {
        const { top, bottom } = item.getBoundingClientRect();
        return Math.round((top + bottom) / 2);
      }),
    );
  assert.ok(Math.max(...row) - Math.min(...row) <= 1, `Uneven row ${row}`);

  // One section closes the other, with or without a script.
  await guides.locator("summary").press("Enter");
  await guides.locator(".jsy-masthead__panel").waitFor();
  await stations.locator("summary").click();
  await stations.locator(".jsy-masthead__panel").waitFor();
  await guides.locator(".jsy-masthead__panel").waitFor({ state: "hidden" });
  if (scripts) {
    await page.keyboard.press("Tab");
    await page.keyboard.press("Escape");
    await stations.locator("summary:focus").waitFor();
    await stations.locator(".jsy-masthead__panel").waitFor({ state: "hidden" });
    await stations.locator("summary").click();
    await page.mouse.click(640, 800);
    await stations.locator(".jsy-masthead__panel").waitFor({ state: "hidden" });
  } else await stations.locator("summary").click();

  // The search covers the row exactly and gives it back.
  const open = header.getByRole("button", { name: "Search", exact: true });
  const search = header.locator(".jsy-masthead__search");
  await open.click();
  const field = search.locator("input");
  await search.locator("input:focus").waitFor();
  await still(search);
  const [bar, cover] = [await header.boundingBox(), await search.boundingBox()];
  for (const side of ["x", "y", "width", "height"])
    assert.ok(Math.abs(bar[side] - cover[side]) <= 1, `${side}: ${bar[side]}, ${cover[side]}`);
  await field.fill("lighthouse");
  await search.getByRole("button", { name: "Cancel" }).click();
  await search.waitFor({ state: "hidden" });
  await focused(open);
  await open.click();
  await search.locator("input:focus").waitFor();
  // Some browsers use the first Escape to clear the words.
  await field.fill("");
  await page.keyboard.press("Escape");
  await search.waitFor({ state: "hidden" });

  // Language is a list of links. The appearance needs the script.
  await header.getByRole("button", { name: /^Language/ }).click();
  assert.equal(await header.locator('a[hreflang="fr"]').getAttribute("lang"), "fr");
  await page.keyboard.press("Escape");
  const appearance = header.locator("[data-appearance]");
  assert.equal(await appearance.isVisible(), scripts);
  if (scripts) {
    await appearance.getByRole("button").click();
    await appearance.getByText("Dark").click();
    assert.equal(await page.locator("#sample").getAttribute("data-jsy-appearance"), "dark");
    await page.keyboard.press("Escape");
  }
}

async function phone(page, origin, scripts) {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(`${origin}/example-masthead.html`);
  await fonts(page);
  const header = page.locator("#sample .jsy-masthead");
  const toggle = header.locator(".jsy-masthead__toggle");
  const menu = header.locator(".jsy-masthead__menu");
  await fits(page);
  assert.ok((await header.boundingBox()).height < 80, "The phone header has one line");
  await menu.waitFor({ state: "hidden" });
  await toggle.click();
  const close = menu.getByRole("button", { name: "Close menu" });
  await menu.locator(".jsy-masthead__head button:focus").waitFor();
  await still(menu);
  assert.ok(await menu.evaluate((el) => el.scrollWidth <= el.clientWidth), "The menu fits");
  const box = await menu.boundingBox();
  assert.deepEqual([box.width, box.height], [360, 740]);
  // No menu inside the menu: language, account and the main button are already there.
  const seen = (locator) =>
    locator.evaluate((el) =>
      el.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
    );
  const german = menu.locator('a[hreflang="de"]');
  assert.ok(await seen(german), "The languages can be seen");
  // Nothing lies over it. A trial press would do as well, but without scripts it really presses in WebKit.
  assert.ok(
    await german.evaluate((el) => {
      const { left, top, width, height } = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(left + width / 2, top + height / 2));
    }),
    "The languages can be pressed",
  );
  assert.ok(await seen(menu.getByRole("link", { name: "Join the reading room" })));
  await menu.locator("details").last().locator("summary").click();
  assert.ok(await menu.getByRole("link", { name: "Outer pier", exact: true }).isVisible());
  if (scripts) {
    assert.equal(await menu.getAttribute("aria-modal"), "true");
    assert.ok(await toggle.evaluate((el) => Boolean(el.closest("[inert]"))));
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press("Tab");
      const inside = await menu.evaluate(
        (el) => el.contains(document.activeElement) || document.activeElement === document.body,
      );
      assert.ok(inside, "Tab left the open menu");
    }
  }
  await close.click();
  await menu.waitFor({ state: "hidden" });
  await focused(toggle);
  assert.equal(await page.locator("[inert]").count(), 0);
  assert.equal(await menu.getAttribute("role"), null);

  // Large text and a narrow window together.
  if (scripts) {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto(`${origin}/example-masthead.html?scale=200&appearance=contrast`);
    await fits(page, "200 percent, closed");
    await toggle.click();
    await menu.locator("details").first().locator("summary").click();
    const wide = await menu.evaluate((el) =>
      el.scrollWidth <= el.clientWidth
        ? []
        : [...el.querySelectorAll("*")]
            .filter((part) => part.getBoundingClientRect().right > el.clientWidth)
            .map((part) => part.className || part.localName),
    );
    assert.deepEqual(wide, [], "200 percent, open");
    assert.ok(await menu.evaluate((el) => el.scrollWidth <= el.clientWidth), "200 percent, open");
    await page.keyboard.press("Escape");
    await menu.waitFor({ state: "hidden" });
    // The window gets wide while the menu is open.
    await page.goto(`${origin}/example-masthead.html`);
    await toggle.click();
    await page.setViewportSize({ width: 1280, height: 800 });
    await toggle.waitFor({ state: "hidden" });
    await header.locator(".jsy-masthead__links :is(a, summary):focus").waitFor();
    assert.equal(await page.locator("[inert]").count(), 0);
    // It gets narrow while the keyboard is in the links, and wide while it is at the button.
    await header.locator(".jsy-masthead__links summary").last().focus();
    await page.setViewportSize({ width: 360, height: 740 });
    await header.locator(".jsy-masthead__toggle:focus").waitFor();
    await page.setViewportSize({ width: 1280, height: 800 });
    await header.locator(".jsy-masthead__links :is(a, summary):focus").waitFor();
  }
}

async function sticky(page, origin, scripts) {
  await page.setViewportSize({ width: 900, height: 700 });
  await page.goto(`${origin}/frame-long-page.html`);
  await fonts(page);
  const header = page.locator("#sample > .jsy-masthead");
  const whole = page.locator("html");
  const bottom = () => header.evaluate((el) => el.getBoundingClientRect().bottom);
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  // A place that somebody jumps to stays clear of the header, also when large text makes it higher.
  for (const scale of ["100", "200"]) {
    const [high, room] = await header.evaluate((el, value) => {
      const area = el.closest(".jsy");
      area.dataset.jsyScale = value;
      const place = [...area.querySelectorAll("a, [id]")].find(
        (one) => !el.contains(one) && one !== el,
      );
      return [
        el.getBoundingClientRect().height,
        parseFloat(getComputedStyle(place).scrollMarginTop),
      ];
    }, scale);
    assert.ok(room >= high, `${scale} percent: ${room} of room below a header of ${high}`);
  }
  await header.evaluate((el) => {
    el.closest(".jsy").dataset.jsyScale = "100";
  });
  await page.mouse.move(450, 400);
  await scroll(whole, () => page.mouse.wheel(0, 700));
  if (scripts) {
    await until(() =>
      page.evaluate(
        () => document.querySelector(".jsy-masthead").getBoundingClientRect().bottom <= 0,
      ),
    );
    const place = await page.evaluate(() => scrollY);
    await scroll(whole, () => page.mouse.wheel(0, -60));
    await until(() =>
      page.evaluate(() => document.querySelector(".jsy-masthead").getBoundingClientRect().top >= 0),
    );
    // The page moved by the wheel only.
    assert.ok(Math.abs(place - 60 - (await page.evaluate(() => scrollY))) <= 2);
  } else {
    assert.ok((await page.evaluate(() => scrollY)) > 0);
    assert.ok((await bottom()) > 40);
  }
  assert.equal(await page.evaluate(() => document.documentElement.scrollHeight), height);
  // A heading that a link jumps to is never below the header.
  await page.goto(`${origin}/frame-long-page.html#noon`);
  const place = () =>
    page.evaluate(() => ({
      scrolled: scrollY > 0,
      heading: document.querySelector("#noon").getBoundingClientRect().top,
    }));
  const below = await header.evaluate((el) => el.offsetHeight);
  await until(place, ({ scrolled, heading }) => scrolled && heading >= below, "Below the header");
}

export default async function (page, origin, scripts) {
  await wide(page, origin, scripts);
  await phone(page, origin, scripts);
  await sticky(page, origin, scripts);
}
