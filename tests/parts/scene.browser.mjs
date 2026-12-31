import assert from "node:assert/strict";
import { glyph } from "../../scripts/icons.mjs";
import { forces } from "../browser.mjs";
import { completeOnly } from "../complete.mjs";
import { away, drawn, focused, until } from "../still.mjs";

// Words that an application lays over a picture on purpose. Whatever the picture shows, somebody can read them.
// Nothing is cut when they are longer or larger, and a corner never takes the press from its picture.

const plain = (colour) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540"><path fill="${colour}" d="M0 0h960v540H0z"/></svg>`)}`;
const image = (colour) => `<img src="${plain(colour)}" width="960" height="540" alt="">`;
const lines = `<p>Outer pier</p><h2 class="jsy-scene__title">A quiet morning</h2>
  <p>The lamp goes out, and the first boat is late.</p><small>Filmed in March</small>
  <div class="jsy-cluster"><button type="button" class="jsy-button jsy-button--primary">Watch</button>
  <button type="button" class="jsy-button jsy-button--primary jsy-button--neutral">Begin</button>
  <button type="button" class="jsy-button">Save</button><button type="button" class="jsy-button jsy-button--quiet">Later</button>
  <a class="jsy-link" href="./outer-pier.html">Read about it</a></div>`;
const scene = (form, colour, words = lines) =>
  `<section class="jsy-scene ${form}"><div class="jsy-scene__media">${image(colour)}</div><div class="jsy-scene__content">${words}</div></section>`;

async function show(page, look, inner) {
  await page.evaluate(
    ({ look, inner }) => {
      const root = document.querySelector("#sample");
      root.className = "jsy";
      root.dataset.jsyAppearance = look;
      root.innerHTML = inner;
    },
    { look, inner },
  );
  await page.evaluate(() =>
    Promise.all([...document.querySelectorAll("#sample img")].map((img) => img.decode())),
  );
}

/**
 * The contrast of each piece of text with the weakest pixel behind it, as the browser has painted it. For the
 * picture each text is hidden in its place. A transparent colour is no way: where somebody has chosen the colours
 * for everything, the browser replaces it, and the words would stand in front of themselves.
 */
async function contrasts(page, part) {
  const words = await part.evaluate((root) => {
    const found = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    while (walker.nextNode()) {
      const { currentNode: node } = walker;
      if (!node.data.trim()) continue;
      range.selectNodeContents(node);
      const { color } = getComputedStyle(node.parentElement);
      const boxes = [...range.getClientRects()].map(({ x, y, width, height }) => ({
        x,
        y,
        width,
        height,
      }));
      found.push({ words: node.data.trim(), color, boxes });
    }
    return found;
  });
  await part.evaluate((root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walker.nextNode()) if (walker.currentNode.data.trim()) texts.push(walker.currentNode);
    for (const text of texts) {
      const cover = document.createElement("span");
      cover.dataset.cover = "";
      cover.style.visibility = "hidden";
      text.replaceWith(cover);
      cover.append(text);
    }
  });
  const shot = await page.screenshot({ animations: "disabled", scale: "css" });
  await part.evaluate((root) => {
    for (const cover of root.querySelectorAll("[data-cover]")) cover.replaceWith(cover.firstChild);
  });
  return page.evaluate(
    async ({ words, shot }) => {
      const picture = new Image();
      picture.src = `data:image/png;base64,${shot}`;
      await picture.decode();
      const canvas = document.createElement("canvas");
      [canvas.width, canvas.height] = [picture.width, picture.height];
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      const light = (data, at) => {
        const [r, g, b] = [0, 1, 2].map((n) => {
          const share = data[at + n] / 255;
          return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      return words.map(({ words, color, boxes }) => {
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        const ink = light(ctx.getImageData(0, 0, 1, 1).data, 0);
        ctx.drawImage(picture, 0, 0);
        let least = 21;
        for (const { x, y, width, height } of boxes) {
          if (width < 1 || height < 1) continue;
          const { data } = ctx.getImageData(x, y, Math.ceil(width), Math.ceil(height));
          for (let at = 0; at < data.length; at += 4) {
            const [a, b] = [ink, light(data, at)].sort((one, two) => two - one);
            least = Math.min(least, (a + 0.05) / (b + 0.05));
          }
        }
        return { words, ratio: Math.round(least * 100) / 100 };
      });
    },
    { words, shot: shot.toString("base64") },
  );
}

async function readable(page, part, where, count) {
  const all = await contrasts(page, part);
  assert.ok(all.length >= count, `${where}: only ${all.length} pieces of text`);
  const pale = all.filter(({ ratio }) => ratio < 4.5);
  assert.deepEqual(pale, [], `${where}: words that can't be read`);
}

const forms = [
  "",
  "jsy-scene--top",
  "jsy-scene--middle jsy-scene--center",
  "jsy-scene--light",
  "jsy-scene--light jsy-scene--top",
  "jsy-scene--plate",
];

async function readsOnEveryPicture(page) {
  await page.setViewportSize({ width: 900, height: 900 });
  await away(page);
  for (const look of ["light", "dark", "contrast"])
    for (const colour of ["#fff", "#000"])
      for (const form of forms) {
        await show(page, look, scene(form, colour));
        const where = `${look}, "${form}" on ${colour}`;
        await readable(page, page.locator(".jsy-scene__content"), where, 9);
      }
  // A button and a link take other colours under the pointer. Those are read as well.
  for (const look of ["light", "dark"])
    for (const colour of ["#fff", "#000"])
      for (const form of ["", "jsy-scene--light", "jsy-scene--plate"]) {
        await show(page, look, scene(form, colour));
        for (const control of await page.locator(".jsy-scene__content :is(a, button)").all()) {
          await control.hover();
          await drawn(page);
          const where = `${look}, "${form}" on ${colour}, under the pointer`;
          await readable(page, control, where, 1);
        }
        await away(page);
      }
  // Somebody who has chosen the colours for everything gets them here too.
  await page.emulateMedia({ forcedColors: "active" });
  for (const colour of forces("words on a picture") ? ["#fff", "#000"] : []) {
    await show(page, "light", scene("", colour));
    await readable(page, page.locator(".jsy-scene__content"), `forced colours on ${colour}`, 9);
  }
  await page.emulateMedia({ forcedColors: "none" });
}

const box = (part) => part.evaluate((el) => el.getBoundingClientRect().toJSON());
const near = (one, two, room = 1.5) => Math.abs(one - two) <= room;

async function growsWithItsWords(page) {
  const [whole, picture, words] = [".jsy-scene", ".jsy-scene img", ".jsy-scene__content"].map(
    (name) => page.locator(name),
  );
  await page.setViewportSize({ width: 900, height: 900 });
  await show(page, "light", scene("", "#000", "<h2 class='jsy-scene__title'>Short</h2>"));
  const free = await box(whole);
  assert.ok(
    near(free.width / free.height, 16 / 9, 0.02),
    `The picture lost its shape: ${free.width} by ${free.height}`,
  );
  assert.ok(near((await box(words)).bottom, free.bottom), "The words stand at the bottom");
  await page
    .locator(".jsy-scene")
    .evaluate((el) => el.style.setProperty("--jsy-media-ratio", "3 / 1"));
  await drawn(page);
  const flat = await box(whole);
  assert.ok(
    near(flat.width / flat.height, 3, 0.03),
    `--jsy-media-ratio changes nothing: ${flat.width} by ${flat.height}`,
  );

  // Long words, large text and a phone at once. All of them lie on the picture, and nothing is cut.
  await page.setViewportSize({ width: 320, height: 640 });
  for (const form of forms)
    for (const size of ["", "200"]) {
      await show(
        page,
        "light",
        scene(form, "#fff", lines + "<p>The tide turns at the outer pier. </p>".repeat(12)),
      );
      await page.locator("#sample").evaluate((el, size) => {
        if (size) el.dataset.jsyScale = size;
        else delete el.dataset.jsyScale;
      }, size);
      await drawn(page);
      const where = `"${form}", text ${size || "100"}%`;
      const [all, below, over] = [await box(whole), await box(picture), await box(words)];
      assert.ok(
        near(all.height, below.height) && near(all.width, below.width),
        `${where}: the picture ends before the words: ${below.height} of ${all.height}`,
      );
      assert.ok(
        over.top >= all.top - 1 && over.bottom <= all.bottom + 1,
        `${where}: the words leave the picture`,
      );
      const cut = await page.locator(".jsy-scene__content").evaluate((el) => {
        const edge = el.getBoundingClientRect();
        return [...el.querySelectorAll("*")].filter((one) => {
          const own = one.getBoundingClientRect();
          return (
            own.right > edge.right + 1 || own.bottom > edge.bottom + 1 || own.top < edge.top - 1
          );
        }).length;
      });
      assert.equal(cut, 0, `${where}: words leave their place`);
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        `${where}: wider than the window`,
      );
    }
  await page.locator("#sample").evaluate((el) => delete el.dataset.jsyScale);

  // With --fold they stand below it on a phone, and on it as soon as there is room.
  await show(page, "light", scene("jsy-scene--fold", "#000"));
  assert.ok(
    (await box(words)).top >= (await box(picture)).bottom - 1,
    "A phone gets the words below the picture",
  );
  await page.setViewportSize({ width: 900, height: 900 });
  await drawn(page);
  assert.ok(
    (await box(words)).bottom <= (await box(picture)).bottom + 1,
    "With room the words are on the picture",
  );

  // On paper every one does so, in dark ink, also from a dark page.
  await page.emulateMedia({ media: "print" });
  for (const form of forms) {
    await show(page, "dark", scene(form, "#000"));
    assert.ok(
      (await box(words)).top >= (await box(picture)).bottom - 1,
      `paper, "${form}": the words lie on the picture`,
    );
    const ink = await words.evaluate((el) => {
      const ctx = document.createElement("canvas").getContext("2d");
      ctx.fillStyle = getComputedStyle(el).color;
      ctx.fillRect(0, 0, 1, 1);
      return Math.max(...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3));
    });
    assert.ok(ink < 90, `paper, "${form}": pale ink ${ink}`);
  }
  await page.emulateMedia({ media: "screen" });
}

// The elements that hold a picture in the library, each with a link below.
const frames = {
  card: (inner) =>
    `<article class="jsy-card"><div class="jsy-card__media">${inner}</div></article>`,
  figure: (inner) => `<figure class="jsy-media">${inner}</figure>`,
  poster: (inner) => `<div class="jsy-video"><a class="jsy-poster" href="#on">${inner}</a></div>`,
  playlist: (inner) => `<span class="jsy-playlist__thumb">${inner}</span>`,
  preview: (inner) =>
    `<article class="jsy-card jsy-preview"><div class="jsy-card__media jsy-preview__frame">${inner}</div></article>`,
  invitation: (inner) => `<div class="jsy-invitation__media">${inner}</div>`,
  event: (inner) => `<div class="jsy-live__picture">${inner}</div>`,
};

/** With large text and a wide font a length still leaves the round play sign of a small picture free. */
async function leavesThePlaySignFree(page) {
  await page.setViewportSize({ width: 360, height: 800 });
  await show(
    page,
    "light",
    `<div style="inline-size:345px">${frames.poster(`${image("#fff")}<span class="jsy-poster__play">▶</span><span class="jsy-on-picture" style="font-family:monospace">11:01:05</span>`)}</div>`,
  );
  const root = page.locator("html");
  for (const size of ["100%", "200%"]) {
    await root.evaluate((el, value) => {
      el.style.fontSize = value;
    }, size);
    const [sign, label] = [
      await box(page.locator(".jsy-poster__play")),
      await box(page.locator(".jsy-on-picture")),
    ];
    const [x, y] = [(sign.left + sign.right) / 2, (sign.top + sign.bottom) / 2];
    const across = Math.max(label.left - x, 0, x - label.right);
    const down = Math.max(label.top - y, 0, y - label.bottom);
    const free = Math.hypot(across, down) - sign.width / 2;
    assert.ok(
      free >= 2,
      `The length and the play sign are ${free.toFixed(1)} pixels apart at ${size}`,
    );
    assert.ok(sign.width >= 28, `The play sign is ${sign.width} pixels wide`);
  }
  await root.evaluate((el) => el.style.removeProperty("font-size"));
}

/** In a small picture the play sign makes room for the length below it. Without a length there it stands in the middle. */
async function movesThePlaySignUp(page) {
  await page.setViewportSize({ width: 360, height: 800 });
  const sign = `<span class="jsy-poster__play">${glyph("Play")}</span>`;
  const length = (more = "") => `<span class="jsy-on-picture${more}">1:01:05</span>`;
  const label = { below: length(), above: length(" jsy-on-picture--top"), none: "" };
  await show(
    page,
    "light",
    `<div id="small">${Object.entries(label)
      .map(
        ([name, text]) =>
          `<div data-label="${name}">${frames.poster(`${image("#fff")}${sign}${text}`)}</div>`,
      )
      .join("")}</div>`,
  );
  const found = await page.evaluate(() => {
    const [root, small] = [document.documentElement, document.getElementById("small")];
    const wrong = [];
    for (const dir of ["ltr", "rtl"])
      for (const size of [100, 150, 200])
        for (const width of [160, 180, 200, 220, 240, 260, 280, 300, 318]) {
          small.dir = dir;
          root.style.fontSize = `${size}%`;
          small.style.inlineSize = `${width}px`;
          for (const part of small.children) {
            const at = (name) => part.querySelector(name).getBoundingClientRect();
            const [frame, sign] = [at(".jsy-poster"), at(".jsy-poster__play")];
            const [x, y] = [sign.left + sign.width / 2, sign.top + sign.height / 2];
            const where = `${part.dataset.label}, ${dir}, ${width} pixels at ${size}%`;
            if (sign.top < frame.top - 0.1 || sign.width < 22)
              wrong.push(`The play sign has no room (${where})`);
            if (Math.abs(sign.width - sign.height) > 0.5)
              wrong.push(`The play sign is not round (${where})`);
            const icon = at(".jsy-poster__play svg");
            const drawn = Math.min(icon.width, icon.height);
            const aside = Math.hypot(
              icon.left + icon.width / 2 - x,
              icon.top + icon.height / 2 - y,
            );
            if (drawn > sign.width || aside > 1)
              wrong.push(`The triangle has left its circle (${where})`);
            if (Math.abs(frame.height - (frame.width * 9) / 16) > 1)
              wrong.push(`The picture has another shape (${where})`);
            if (part.dataset.label !== "below") {
              if (Math.abs(y - (frame.top + frame.bottom) / 2) > 1)
                wrong.push(`The play sign has left the middle (${where})`);
              continue;
            }
            const text = at(".jsy-on-picture");
            const across = Math.max(text.left - x, 0, x - text.right);
            const down = Math.max(text.top - y, 0, y - text.bottom);
            const free = Math.hypot(across, down) - sign.width / 2;
            if (free < 1)
              wrong.push(`The length touches the play sign by ${free.toFixed(1)} (${where})`);
          }
        }
    root.style.removeProperty("font-size");
    return wrong;
  });
  assert.deepEqual(found, []);
}

async function marksACorner(page) {
  await page.setViewportSize({ width: 900, height: 900 });
  const label = page.locator(".jsy-on-picture");
  for (const [frame, around] of Object.entries(frames))
    for (const [form, top, start] of [
      ["", false, false],
      ["jsy-on-picture--top", true, false],
      ["jsy-on-picture--start", false, true],
      ["jsy-on-picture--top jsy-on-picture--start", true, true],
    ])
      for (const dir of ["ltr", "rtl"]) {
        const where = `${frame}, "${form}", ${dir}`;
        await show(
          page,
          "light",
          `<div dir="${dir}" style="max-inline-size:400px">${around(`${image("#fff")}<span class="jsy-on-picture ${form}">0:16</span>`)}</div>`,
        );
        const [own, picture] = [await box(label), await box(page.locator("#sample img"))];
        const left = start === (dir === "ltr");
        const gaps = [
          top ? own.top - picture.top : picture.bottom - own.bottom,
          left ? own.left - picture.left : picture.right - own.right,
        ];
        assert.ok(
          gaps.every((gap) => gap >= 1 && gap <= 10),
          `${where}: not in its corner: ${gaps}`,
        );
        assert.ok(
          own.width < picture.width / 2 && own.height < 40,
          `${where}: ${own.width} by ${own.height}`,
        );
        const hit = await label.evaluate((el) => {
          const { x, y, width, height } = el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(x + width / 2, y + height / 2));
        });
        assert.equal(hit, false, `${where}: the words take the press from the picture`);
      }

  for (const look of ["light", "dark", "contrast"])
    for (const colour of ["#fff", "#000"]) {
      await show(
        page,
        look,
        `<div class="jsy-media">${image(colour)}<span class="jsy-on-picture">0:16</span><span class="jsy-live-label jsy-on-picture jsy-on-picture--top" data-jsy-state="live">Live</span><small class="jsy-on-picture jsy-on-picture--top jsy-on-picture--start">New</small></div>`,
      );
      await readable(page, page.locator(".jsy-media"), `${look}, corners on ${colour}`, 3);
    }

  // A button in a corner is a button of full size, and the words around the picture stay free.
  await show(
    page,
    "light",
    `<div class="jsy-media">${image("#000")}<span class="jsy-on-picture jsy-on-picture--top"><button type="button" class="jsy-button jsy-button--quiet">About</button></span></div>`,
  );
  const control = page.locator(".jsy-on-picture > button");
  await control.click();
  await focused(control);
  assert.ok((await box(control)).height >= 24);
  const frame = await box(label);
  const own = await box(control);
  assert.ok(
    frame.height - own.height <= 3,
    `Room around the button: ${frame.height}, ${own.height}`,
  );
  await readable(page, control, "a button in a corner", 1);

  // The film of a preview has the whole picture. The length is back when it ends.
  await show(
    page,
    "light",
    frames.preview(`${image("#fff")}<span class="jsy-on-picture">0:16</span>`),
  );
  const seen = () => label.evaluate((el) => Number(getComputedStyle(el).opacity));
  assert.equal(await seen(), 1);
  await page.locator(".jsy-preview").evaluate((el) => el.setAttribute("data-jsy-state", "shown"));
  await until(seen, 0, "The length stays on the film of a preview");
}

/** The theme lifts what lies on a picture with one setting. */
async function takesTheShadow(page) {
  await show(
    page,
    "light",
    `<div style="--jsy-shadow-raised:0 2px 6px #000">${scene("jsy-scene--plate", "#fff")}<div class="jsy-media">${image("#fff")}<span class="jsy-on-picture">0:16</span></div></div>`,
  );
  for (const name of [".jsy-scene__content", ".jsy-on-picture"])
    assert.match(
      await page.locator(name).evaluate((el) => getComputedStyle(el).boxShadow),
      /6px/,
      `${name} has no shadow`,
    );
}

async function playsItsFilm(page, origin) {
  // With movement, because the words take the focus back while they still appear.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1000, height: 800 });
  await page.goto(`${origin}/example-scene.html`);
  const [film, words] = [page.locator("#sample video"), page.locator(".jsy-scene__content")];
  const start = page.getByRole("link", { name: "Watch the film" });
  const height = (await box(page.locator(".jsy-scene"))).height;
  assert.equal(await film.evaluate((el) => el.controls), false);
  await start.click();
  await until(
    () => film.evaluate((el) => !el.paused && el.currentTime > 0),
    true,
    "The film never plays",
  );
  await until(() => words.isVisible(), false, "The words stay on the film");
  await focused(film);
  assert.equal(await film.evaluate((el) => el.controls), true, "The film can't be stopped");
  assert.equal(
    (await box(page.locator(".jsy-scene"))).height,
    height,
    "The page jumps when the film starts",
  );
  await film.evaluate((el) => {
    el.currentTime = el.duration - 0.05;
  });
  await until(() => words.isVisible(), true, "The words are not back");
  await focused(start);
  assert.equal(await film.evaluate((el) => el.controls), false);
  // A browser that refuses to play opens the film as the link says.
  await page.evaluate(() => {
    HTMLMediaElement.prototype.play = () =>
      Promise.reject(new DOMException("No", "NotAllowedError"));
  });
  await start.click();
  await page.waitForURL(/films\/outer-pier\.webm$/);
}

export default async function (page, origin, scripts) {
  if (!scripts) {
    await page.goto(`${origin}/example-scene.html`);
    const start = page.getByRole("link", { name: "Watch the film" });
    assert.ok(await start.isVisible());
    assert.match(await start.getAttribute("href"), /outer-pier\.webm$/);
    return;
  }
  await completeOnly(page, origin, "example-scene.html");
  await readsOnEveryPicture(page);
  await growsWithItsWords(page);
  await leavesThePlaySignFree(page);
  await movesThePlaySignUp(page);
  await marksACorner(page);
  await takesTheShadow(page);
  await playsItsFilm(page, origin);
}
