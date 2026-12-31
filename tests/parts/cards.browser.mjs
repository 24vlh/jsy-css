import assert from "node:assert/strict";
import { completeOnly } from "../complete.mjs";

/** The words of a quiet button begin at the edge of the text, and its field stays inside the card in every density. */
async function keepsAPressedButtonInside(page, origin) {
  await completeOnly(page, origin, "example-cards.html");
  for (const density of ["regular", "compact"]) {
    const { room, words } = await page.locator("#sample").evaluate((root, density) => {
      root.className = "jsy";
      root.dataset.jsyDensity = density;
      root.innerHTML =
        '<article class="jsy-card"><div class="jsy-card__body"><p><span>Tide</span></p><div class="jsy-cluster"><button type="button" class="jsy-button jsy-button--quiet" aria-pressed="true"><span>Follow</span></button></div></div></article>';
      const left = (part) => root.querySelector(part).getBoundingClientRect().left;
      return {
        room: left("button") - left(".jsy-card"),
        words: left("button span") - left("p span"),
      };
    }, density);
    assert.ok(room >= 1, `${density}: a pressed button stands ${room} pixels inside its card`);
    assert.ok(Math.abs(words) < 0.6, `${density}: its words stand ${words} pixels beside the text`);
  }
}

/** A second surface that an application chooses. The usual card stays as it is, and what stands in a card keeps its ground. */
async function hasTwoSurfaces(page, origin) {
  await completeOnly(page, origin, "example-cards.html");
  for (const look of ["light", "dark", "contrast"]) {
    const seen = await page.locator("#sample").evaluate((root, look) => {
      const card = (name, form, inner = "") =>
        `<article class="jsy-card ${form}" data-name="${name}"><div class="jsy-card__body"><h3 class="jsy-card__title">Tide</h3><button type="button" class="jsy-button" data-name="button in ${name}">Go</button>${inner}</div></article>`;
      const framed = "jsy-card--framed";
      root.className = "jsy";
      root.dataset.jsyAppearance = look;
      root.innerHTML =
        `<button type="button" class="jsy-button" data-name="button">Go</button>` +
        card("usual", "", card("usual in usual", "") + card("framed in usual", framed)) +
        card("framed", framed, card("usual in framed", "") + card("framed in framed", framed));
      const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      const paint = (colour) => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = colour;
        ctx.fillRect(0, 0, 1, 1);
        return String(ctx.getImageData(0, 0, 1, 1).data);
      };
      root.dataset.name = "page";
      return Object.fromEntries(
        [root, ...root.querySelectorAll("[data-name]")].map((el) => {
          const { backgroundColor, borderTopColor, borderTopWidth } = getComputedStyle(el);
          const line = borderTopWidth === "0px" ? "0,0,0,0" : paint(borderTopColor);
          return [el.dataset.name, { ground: paint(backgroundColor), line }];
        }),
      );
    }, look);
    const { page: around, usual, framed, button } = seen;
    assert.match(framed.line, /,255$/, `${look}: the second surface has no line`);
    assert.equal(framed.ground, around.ground, `${look}: it does not have the ground it stands on`);
    if (look === "contrast") {
      assert.equal(usual.line, framed.line, "High contrast shows both with the same line");
    } else {
      assert.match(usual.line, /,0$/, `${look}: the usual card has a line`);
      assert.notEqual(usual.ground, framed.ground, `${look}: both surfaces look the same`);
      // The grounds go on by turns, whatever stands in what.
      assert.equal(seen["usual in usual"].ground, around.ground, `${look}: a card in a card`);
      assert.equal(seen["usual in framed"].ground, usual.ground, `${look}: a card in a framed one`);
    }
    assert.equal(
      seen["framed in usual"].ground,
      usual.ground,
      `${look}: a framed card in a usual one`,
    );
    assert.equal(
      seen["framed in framed"].ground,
      around.ground,
      `${look}: a framed card in a framed one`,
    );
    assert.deepEqual(seen["button in framed"], button, `${look}: a button in it changes`);
  }
}

export default async function (page, origin, scripts = true) {
  // The styles alone decide this, so it says nothing new about a page without scripts.
  if (scripts) await keepsAPressedButtonInside(page, origin);
  // A press at this place, whatever lies on top.
  const press = async (locator) => {
    await locator.scrollIntoViewIfNeeded();
    const box = await locator.boundingBox();
    await page.mouse.click(box.x + box.width - 20, box.y + box.height / 2);
  };
  await page.goto(`${origin}/cards.html`);
  const card = page.locator(".jsy-card", { has: page.locator(".jsy-card__open") });
  // Pictures share one shape, so the titles line up.
  const shapes = await card
    .locator("img")
    .evaluateAll((all) => all.map((img) => (img.clientWidth / img.clientHeight).toFixed(2)));
  assert.deepEqual(new Set(shapes), new Set(["1.78"]));
  // The button keeps its own action.
  await card.first().getByRole("button", { name: "About" }).click();
  assert.ok(await page.locator("#hut-note").isVisible());
  assert.match(page.url(), /cards\.html/);
  await page.keyboard.press("Escape");
  // Everything else on the card opens the page.
  await press(card.first().locator("p").first());
  await page.waitForURL(/outer-pier\.html/);
  await page.goto(`${origin}/articles.html`);
  const story = page.locator(".jsy-story", { has: page.locator(".jsy-story__open") });
  await press(story.locator("p").first());
  await page.waitForURL(/essay\.html/);

  if (!scripts) return;
  await hasTwoSurfaces(page, origin);
  // A picture of its own fills the frame. One in .jsy-media stays whole until that part cuts it,
  // whichever of the two stylesheets comes last.
  for (const order of [
    ["figure", "card"],
    ["card", "figure"],
  ]) {
    await page.goto(`${origin}/example-cards.html`);
    await page.evaluate(() => {
      for (const link of document.querySelectorAll('link[href*="components/"]')) link.remove();
    });
    for (const name of order) await page.addStyleTag({ url: `${origin}/components/${name}.css` });
    const fits = await page.locator("#sample").evaluate((el) => {
      const img = '<img src="./images/south-quay.svg" width="1800" height="830" alt="">';
      const frames = {
        image: img,
        picture: `<picture>${img}</picture>`,
        media: `<div class="jsy-media">${img}</div>`,
        "picture in media": `<div class="jsy-media"><picture>${img}</picture></div>`,
        "cut media": `<div class="jsy-media jsy-media--crop">${img}</div>`,
        "cut picture in media": `<div class="jsy-media jsy-media--crop"><picture>${img}</picture></div>`,
      };
      return Object.entries(frames).map(([name, html]) => {
        el.innerHTML = `<article class="jsy-card"><div class="jsy-card__media" style="--jsy-media-ratio:1">${html}</div></article>`;
        const { objectFit, inlineSize, blockSize } = getComputedStyle(el.querySelector("img"));
        return `${name}: ${objectFit}, ${inlineSize === blockSize ? "square" : "not in its frame"}`;
      });
    });
    assert.deepEqual(
      fits,
      [
        "image: cover, square",
        "picture: cover, square",
        "media: contain, square",
        "picture in media: contain, square",
        "cut media: cover, square",
        "cut picture in media: cover, square",
      ],
      order.join(" before "),
    );
  }
}
