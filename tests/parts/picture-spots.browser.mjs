import assert from "node:assert/strict";
import { drawn, still, until } from "../still.mjs";

const near = (a, b, about, room = 1) =>
  assert.ok(Math.abs(a - b) <= room, `${about}: ${a.toFixed(1)} and ${b.toFixed(1)}`);
const middle = ({ x, y, width, height }) => ({ x: x + width / 2, y: y + height / 2 });

export default async function (page, origin, scripts = true) {
  await page.goto(`${origin}/example-picture-spots.html`);
  const pane = page.locator(".jsy-spots");
  const picture = page.locator(".jsy-spots__picture");
  const number = (name) => page.getByRole("button", { name, exact: true });
  const resize = (style) =>
    pane.evaluate((el, value) => Object.assign(el.style, value), { inlineSize: "", ...style });

  // The whole picture stays in view with its own shape, in a wide pane and in a low one.
  for (const [inlineSize, height] of [
    ["", "24rem"],
    ["", "14rem"],
    ["18rem", "40rem"],
    ["", "60rem"],
  ]) {
    await resize({ inlineSize });
    await pane.evaluate((el, value) => el.style.setProperty("--jsy-spots-height", value), height);
    const [outer, inner] = [await pane.boundingBox(), await picture.boundingBox()];
    near(inner.width / inner.height, 1.6, "The shape of the file", 0.01);
    assert.ok(inner.width <= Math.min(outer.width, 800) + 1 && inner.height <= outer.height + 1);
    const full = [inner.width - outer.width, inner.height - outer.height, inner.width - 800];
    assert.ok(Math.max(...full) > -1.5, `As large as it can be: ${inner.width} in ${outer.width}`);
  }

  // A place stays where it belongs in both directions of reading, and a number inside the picture.
  await resize({});
  await pane.evaluate((el) => el.style.setProperty("--jsy-spots-height", "24rem"));
  for (const direction of ["ltr", "rtl"]) {
    await page.evaluate((dir) => {
      document.documentElement.dir = dir;
    }, direction);
    const box = await picture.boundingBox();
    const at = middle(await number("Note 2").boundingBox());
    near(at.x, box.x + box.width * 0.4625, `From the left in ${direction}`);
    near(at.y, box.y + box.height * 0.516, `From the top in ${direction}`);
    const area = await page.locator(".jsy-spot--area").first().boundingBox();
    near(area.x, box.x + box.width * 0.2625, `An area in ${direction}`);
    near(area.width, box.width * 0.345, "Its width");
  }
  await page.evaluate(() => document.documentElement.removeAttribute("dir"));
  const second = number("Note 2");
  for (const [x, y] of [
    [0, 0],
    [100, 100],
  ]) {
    await second.evaluate(
      (el, place) => {
        const old = el.getAttribute("style");
        el.setAttribute("style", `--jsy-spot-x:${place[0]};--jsy-spot-y:${place[1]}`);
        el.dataset.old = old;
      },
      [x, y],
    );
    const [box, dot] = [await picture.boundingBox(), await second.boundingBox()];
    assert.ok(dot.x >= box.x - 0.5 && dot.y >= box.y - 0.5, `Inside at ${x}`);
    assert.ok(dot.x + dot.width <= box.x + box.width + 0.5, `Inside at ${x}`);
    await second.evaluate((el) => el.setAttribute("style", el.dataset.old));
  }

  // Numbers at one place are both in reach. The one in use comes to the front.
  const [third, fourth] = [number("Note 3"), number("Note 4")];
  if (scripts) {
    const [a, b] = [await third.boundingBox(), await fourth.boundingBox()];
    assert.ok(b.x >= a.x + a.width - 2, "The second number stands beside the first");
  }
  await third.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await drawn(page);
  assert.ok(
    await third.evaluate((el) => {
      const { x, y, width, height } = el.getBoundingClientRect();
      return document.elementFromPoint(x + width / 2, y + height / 2) === el;
    }),
    "The number with the focus lies in front",
  );
  await page.keyboard.press("Enter");
  await page.getByText("Both buttons are in reach").waitFor();
  await page.keyboard.press("Escape");

  if (scripts) {
    // While somebody marks a place, a stroke with the mouse arrives whole, however the picture is put in. A number on
    // it still takes a press. Only a script can listen for it.
    const paths = await picture.evaluate((el) => {
      el.classList.add("jsy-spots__picture--marking");
      window.strokes = [];
      for (const type of ["pointerdown", "pointerup", "pointercancel", "dragstart"])
        el.addEventListener(type, () => window.strokes.push(type));
      return ["img", "picture", "media"];
    });
    for (const path of paths) {
      await picture.evaluate((el, path) => {
        const image = el.querySelector("img");
        if (path === "img") return;
        const frame = document.createElement(path === "media" ? "span" : "picture");
        if (path === "media") frame.className = "jsy-media";
        (image.parentElement === el ? image : image.parentElement).replaceWith(frame);
        frame.append(image);
      }, path);
      await drawn(page);
      const box = await picture.boundingBox();
      await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.7, { steps: 5 });
      await page.mouse.up();
      const strokes = await page.evaluate(() => window.strokes.splice(0).join());
      assert.equal(strokes, "pointerdown,pointerup", `A stroke over ${path} is cut off`);
    }
    await second.click();
    await page.getByText("Offer five minutes too").waitFor();
    await page.keyboard.press("Escape");
  }

  await cards(page, origin);

  // Marks differ by their line and not only by their colour, and a print shows them.
  await page.goto(`${origin}/picture-spots.html`);
  await page.emulateMedia({ forcedColors: "active" });
  const line = (kind) =>
    page
      .locator(`.jsy-spot--${kind}`)
      .first()
      .evaluate((el) => {
        const { outlineStyle, outlineWidth } = getComputedStyle(el);
        return `${outlineWidth} ${outlineStyle}`;
      });
  const kinds = [await line("next"), await line("change"), "3px solid"];
  assert.equal(new Set(kinds).size, 3, kinds.join());
  await page.emulateMedia({ forcedColors: "none", media: "print" });
  assert.ok(await page.locator(".jsy-spot--change").first().isVisible());
  await page.emulateMedia({ media: "screen" });

  // Before and now: beside each other, and below each other in a narrow place.
  const views = page.locator("#compare .jsy-spots__view");
  const places = async () =>
    (await Promise.all((await views.all()).map((v) => v.boundingBox()))).map(({ x, y }) => ({
      x,
      y,
    }));
  await page.locator("#compare .jsy-spots").evaluate((el) => {
    el.style.inlineSize = "44rem";
  });
  let [before, now] = await places();
  assert.ok(now.x > before.x && now.y === before.y);
  await page.locator("#compare .jsy-spots").evaluate((el) => {
    el.style.inlineSize = "22rem";
  });
  [before, now] = await places();
  assert.ok(now.x === before.x && now.y > before.y);

  // A place on a small picture still has room for a finger, and its hit area follows the mark.
  const link = page.getByRole("link", { name: "Reports, leads to the report desk" });
  await link.evaluate((el) => {
    el.closest(".jsy-spots__picture").style.setProperty("--jsy-picture-width", 200);
    el.closest(".jsy-spots__picture").style.setProperty("--jsy-picture-height", 125);
  });
  const size = await link.evaluate((el) =>
    Number.parseFloat(getComputedStyle(el, "::after").height),
  );
  assert.ok(size >= 24, `Room to press: ${size}`);
}

// The card of a note stands beside its area, wherever that is, and stays with it.
async function cards(page, origin) {
  const trigger = page.getByRole("button", { name: "Note 3", exact: true });
  const card = page.locator("#note-3");
  const area = page.locator(".jsy-spot--area:has(+ [popovertarget='note-3'])");
  const boxes = () => Promise.all([card, area, trigger].map((one) => one.boundingBox()));
  const meet = (a, b) =>
    a.x < b.x + b.width - 1 &&
    b.x < a.x + a.width - 1 &&
    a.y < b.y + b.height - 1 &&
    b.y < a.y + a.height - 1;
  const level = (a, b) => a.y < b.y + b.height && b.y < a.y + a.height;
  const open = async () => {
    await trigger.focus();
    await page.keyboard.press("Enter");
    await still(card);
  };
  const close = async () => {
    await page.keyboard.press("Escape");
    await card.waitFor({ state: "hidden" });
  };
  for (const [width, scale, direction, where, side] of [
    [1280, "100", "ltr", [2, 10, 30, 20], "right"],
    [1280, "100", "rtl", [2, 10, 30, 20], "right"],
    [1280, "200", "ltr", [2, 84, 30, 14], "right"],
    [1280, "100", "ltr", [68, 10, 30, 20], "left"],
    [1280, "200", "rtl", [68, 84, 30, 14], "left"],
    [390, "100", "ltr", [10, 22, 70, 30], "below"],
    [1000, "100", "ltr", [2, 2, 96, 96], "over"],
  ]) {
    const words = `${side} at ${width}, ${scale}% and ${direction}`;
    await page.setViewportSize({ width, height: 760 });
    await page.goto(`${origin}/example-picture-spots.html?scale=${scale}`);
    // Only what the page has scrolled before the first opening shows whether the card takes it into account.
    await page.evaluate((dir) => {
      document.documentElement.dir = dir;
      document.body.style.paddingBlock = "600px 1500px";
      document.querySelector(".jsy-spots").scrollIntoView({ block: "center" });
    }, direction);
    await area.evaluate((el, [x, y, w, h]) => {
      const place = { x, y, width: w, height: h };
      for (const [name, value] of Object.entries(place)) {
        el.style.setProperty(`--jsy-spot-${name}`, value);
        if (name.length === 1) el.nextElementSibling.style.setProperty(`--jsy-spot-${name}`, value);
      }
    }, where);
    await drawn(page);
    await open();
    let [note, place, number] = await boxes();
    assert.ok(note.x >= 0 && note.x + note.width <= width, `${words}: inside the window`);
    assert.ok(note.y >= 0 && note.y + note.height <= 760, `${words}: inside the window`);
    if (side === "over") {
      assert.ok(!meet(note, number), `${words}: the card covers its number`);
      await close();
      continue;
    }
    assert.ok(!meet(note, place), `${words}: the card covers its area`);
    const gap = {
      right: note.x - place.x - place.width,
      left: place.x - note.x - note.width,
      below: note.y - place.y - place.height,
    }[side];
    assert.ok(gap >= 0 && gap <= 28, `${words}: the card stands ${gap}px away`);
    if (side === "below") continue;
    assert.ok(level(note, place), `${words}: the card has left its area`);
    // It goes along with the page, and stands there again when somebody has scrolled between two readings.
    await page.evaluate(() => scrollBy(0, 90));
    await until(
      async () => {
        [note, place] = await boxes();
        return level(note, place) && !meet(note, place);
      },
      true,
      `${words}: the card has left its area after scrolling`,
    );
    await close();
    await page.evaluate(() => scrollBy(0, 60));
    await open();
    [note, place] = await boxes();
    assert.ok(level(note, place) && !meet(note, place), `${words}: opened again it left its area`);
    await close();
  }
  // Of two notes about one area only the open one is there, so none crosses the picture while it fades.
  await open();
  const left = await page.getByRole("button", { name: "Note 4", exact: true }).evaluate((el) => {
    el.click();
    return getComputedStyle(document.querySelector("#note-3")).display;
  });
  assert.equal(left, "none", "It lingers");
  await page.keyboard.press("Escape");
}
