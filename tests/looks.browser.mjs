import assert from "node:assert/strict";
import { drawn, fonts } from "./still.mjs";

// Runs in the page. Names what a reader would trip over in the present look and size.
function inspect({ colours, paper, whole, touch }) {
  // A part far below the window is not drawn yet and only guesses its height. Its words then seem to lie on the
  // part after it, although nobody ever sees them there. So everything is drawn while it is measured.
  const later = [...document.querySelectorAll("*")].filter(
    (el) => getComputedStyle(el).contentVisibility === "auto",
  );
  for (const el of later) el.style.setProperty("content-visibility", "visible", "important");

  const faults = new Set();
  const words = (el) => (el.textContent ?? "").trim().replace(/\s+/g, " ");
  const name = (el) =>
    `${el.localName}${[...el.classList].map((part) => `.${part}`).join("")} "${words(el).slice(0, 40)}"`;
  const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const known = new Map();
  function rgba(colour) {
    if (!known.has(colour)) {
      canvas.clearRect(0, 0, 1, 1);
      canvas.fillStyle = colour;
      canvas.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data;
      known.set(colour, [r, g, b, a / 255]);
    }
    return known.get(colour);
  }
  const over = (top, below) => {
    const a = top[3] + below[3] * (1 - top[3]);
    const mix = (i) => (a ? (top[i] * top[3] + below[i] * below[3] * (1 - top[3])) / a : 0);
    return [mix(0), mix(1), mix(2), a];
  };
  const light = ([r, g, b]) => {
    const part = (v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
    return 0.2126 * part(r) + 0.7152 * part(g) + 0.0722 * part(b);
  };
  const contrast = (one, other) => {
    const [a, b] = [light(one), light(other)].sort((x, y) => y - x);
    return (a + 0.05) / (b + 0.05);
  };
  const white = [255, 255, 255, 1];
  // The colour of an element and of everything below it. A picture has no colour that could be named.
  function under(el) {
    let below = [0, 0, 0, 0];
    let picture = false;
    let strength = 1;
    for (let box = el; box; box = box.parentElement) {
      const look = getComputedStyle(box);
      strength *= Number(look.opacity);
      if (paper && look.printColorAdjust !== "exact") continue;
      if (look.backgroundImage !== "none" && below[3] < 1) picture = true;
      if (below[3] < 1) below = over(below, rgba(look.backgroundColor));
    }
    return { below: over(below, white), picture, strength };
  }
  // Text for screen readers alone stands in a box of one pixel.
  function clipped(el) {
    for (let box = el; box; box = box.parentElement)
      if (getComputedStyle(box).clipPath !== "none") return true;
    return false;
  }

  // The part of a box that somebody can see. What a scroll area hides covers nothing and is not covered.
  function inView(el, { left, top, right, bottom }) {
    const box = { left, top, right, bottom };
    let { position } = getComputedStyle(el);
    for (
      let around = el.parentElement;
      around && around !== document.body;
      around = around.parentElement
    ) {
      // What stands in the window belongs to no scroll area.
      if (position === "fixed") break;
      const { overflowX, overflowY, position: own } = getComputedStyle(around);
      // What is placed freely is cut only from the element that it is placed on.
      if (position === "absolute" && own === "static") continue;
      position = own;
      const edge = around.getBoundingClientRect();
      if (overflowX !== "visible") {
        box.left = Math.max(box.left, edge.left);
        box.right = Math.min(box.right, edge.right);
      }
      if (overflowY !== "visible") {
        box.top = Math.max(box.top, edge.top);
        box.bottom = Math.min(box.bottom, edge.bottom);
      }
    }
    return box;
  }

  // What operates a picture or marks a place on it may lie there. What tells something stands beside it, unless
  // somebody put it there on purpose with one of the two parts for that. They have a check of their own.
  const placed =
    ".jsy-spot, .jsy-spots__whole, .jsy-cover__copy, .jsy-avatar, .jsy-scene__content, .jsy-on-picture";
  const pictures = [...document.querySelectorAll("img, video, iframe, canvas")]
    .filter(
      (el) =>
        !el.closest(".jsy-avatar") &&
        el.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
    )
    .map((el) => ({ el, whole: el.getBoundingClientRect() }))
    .filter(({ whole }) => whole.width >= 48 && whole.height >= 48)
    .map(({ el, whole }) => ({ el, box: inView(el, whole) }));
  const crossing = (a, b) =>
    Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 &&
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
  // A menu, a dialog or a bar that stays in reach passes over everything for a moment.
  function passes(el, picture) {
    for (let box = el; box && !box.contains(picture); box = box.parentElement)
      if (
        box.matches("dialog, :popover-open") ||
        /fixed|sticky/.test(getComputedStyle(box).position)
      )
        return true;
    return false;
  }

  if (document.documentElement.scrollWidth > innerWidth + 1)
    faults.add(`wider than the window: ${document.documentElement.scrollWidth} in ${innerWidth}`);

  // A whole page of an application has one main button. A dialog or a menu is a place of its own.
  if (document.body.matches("#sample.jsy:has(main)")) {
    const main = [...document.querySelectorAll(".jsy-button--primary")].filter(
      (el) =>
        !el.closest("dialog, [popover]") &&
        !el.matches(".jsy-split-button > :not(:first-child)") &&
        el.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
    );
    if (main.length > 1) faults.add(`${main.length} main buttons: ${main.map(name).join(", ")}`);
  }

  const texts = new Map();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const el = node.parentElement;
    if (!node.data.trim() || el.closest("svg, script, style, template, option, noscript")) continue;
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    if (texts.has(el)) texts.get(el).push(node);
    else texts.set(el, [node]);
  }
  for (const [el, nodes] of texts) {
    const style = getComputedStyle(el);
    const range = document.createRange();
    const boxes = nodes.flatMap((node) => {
      range.selectNodeContents(node);
      return [...range.getClientRects()].filter((box) => box.width > 1 && box.height > 1);
    });
    if (!boxes.length) continue;

    const covered = pictures.find(({ box }) =>
      boxes.some((text) => crossing(text, box) && crossing(inView(el, text), box)),
    );
    if (covered && !el.closest(placed) && !clipped(el) && !passes(el, covered.el))
      faults.add(`on a picture: ${name(el)}`);

    // A short word stays whole. Only an address or a very long word may break in the middle.
    if (whole && style.hyphens !== "auto" && !clipped(el))
      for (const node of nodes) {
        range.selectNodeContents(node);
        if (range.getClientRects().length < 2) continue;
        for (const { 0: word, index } of node.data.matchAll(/(?<!\S)\p{L}{2,10}(?!\S)/gu)) {
          range.setStart(node, index);
          range.setEnd(node, index + word.length);
          const lines = [...range.getClientRects()].filter((box) => box.width > 0);
          if (lines.some((box) => Math.abs(box.top - lines[0].top) > 2))
            faults.add(`broken word "${word}": ${name(el)}`);
        }
      }

    // An option or a name in code that ends one line with a hyphen reads as something else.
    if (el.closest("code, samp, .jsy-code__source, .jsy-copy__value") && !clipped(el)) {
      let block = el;
      while (getComputedStyle(block).display === "inline") block = block.parentElement;
      const { paddingLeft, paddingRight } = getComputedStyle(block);
      const room = block.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight);
      for (const node of nodes)
        for (const { 0: word, index } of node.data.matchAll(/\S*[-?]\S+/gu)) {
          range.setStart(node, index);
          range.setEnd(node, index + word.length);
          const lines = [...range.getClientRects()].filter((box) => box.width > 0);
          const width = lines.reduce((sum, box) => sum + box.width, 0);
          if (lines.length > 1 && width < room * 0.95)
            faults.add(`torn code "${word}": ${name(el)}`);
        }
    }

    // Words that a box cuts off. An ellipsis or a limit of lines says so itself.
    let hidden = false;
    for (let box = el; box && box !== document.body; box = box.parentElement) {
      const { overflowX, overflowY, textOverflow, webkitLineClamp, clipPath } =
        getComputedStyle(box);
      if (clipPath !== "none") hidden = true;
      if (hidden || textOverflow === "ellipsis" || webkitLineClamp !== "none") break;
      if (/auto|scroll/.test(overflowX + overflowY)) break;
      if (!/hidden|clip/.test(overflowX + overflowY)) continue;
      const edge = box.getBoundingClientRect();
      for (const text of boxes) {
        const out = text.right <= edge.left || text.left >= edge.right || text.top >= edge.bottom;
        if (out || text.bottom <= edge.top) continue;
        const cut = Math.max(edge.left - text.left, text.right - edge.right);
        if (cut > 1.5) faults.add(`cut by ${Math.round(cut)}px: ${name(el)}`);
      }
    }
    if (hidden || !colours) continue;

    // Contrast of the words against everything below them. Unavailable controls may be pale.
    if (el.closest(':disabled, [aria-disabled="true"], [inert], label:has(:disabled)')) continue;
    const { below, picture, strength } = under(el);
    if (picture) continue;
    const ink = rgba(style.color);
    const seen = over([ink[0], ink[1], ink[2], ink[3] * strength], below);
    const ratio = contrast(seen, below);
    const size = Number.parseFloat(style.fontSize);
    const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
    if (ratio < (large ? 3 : 4.5) - 0.02) faults.add(`contrast ${ratio.toFixed(1)}: ${name(el)}`);
  }

  // The button beside the main one shows where it begins: by its line, or by its field where it has no line.
  // In the rows of a list it is quiet, because every row has the same ones. A row that needs the person shows it.
  const calm = ":not(:has(.jsy-status--warning, .jsy-status--negative, .jsy-status--asked))";
  const rows = `.jsy-reorder__actions > *, .jsy-record${calm} .jsy-record__actions *`;
  if (colours)
    for (const el of document.querySelectorAll(
      ".jsy-button:not(.jsy-button--primary, .jsy-button--negative, .jsy-button--quiet, :disabled, [aria-disabled='true'])",
    )) {
      if (el.matches(rows)) continue;
      if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const [ground, own] = [under(el.parentElement), under(el)];
      if (ground.picture || own.picture) continue;
      const { borderTopColor, borderTopWidth } = getComputedStyle(el);
      const line = Number.parseFloat(borderTopWidth) ? rgba(borderTopColor) : [0, 0, 0, 0];
      const edge = contrast(over(line, own.below), ground.below);
      const field = contrast(own.below, ground.below);
      if (line[3] ? Math.max(edge, field) < 1.88 : field < 1.28)
        faults.add(`its edge has ${Math.max(edge, field).toFixed(2)}: ${name(el)}`);
    }

  // A finger needs 24 pixels, except for a link inside a sentence.
  if (!paper)
    for (const el of document.querySelectorAll("a[href], button, input, select, summary")) {
      if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      if (el.type === "hidden" || el.closest("p, li:not([class]), dd, small, label")) continue;
      const box = el.getBoundingClientRect();
      const { display, clipPath } = getComputedStyle(el);
      if (display === "inline" || clipPath !== "none" || !box.width) continue;
      // A small mark, such as a place on a picture, may have a larger area around it.
      const area = [box];
      for (const part of ["::before", "::after"]) {
        const around = getComputedStyle(el, part);
        if (around.content !== "none" && around.position === "absolute")
          area.push({ width: parseFloat(around.width), height: parseFloat(around.height) });
      }
      const [width, height] = ["width", "height"].map((side) =>
        Math.round(Math.max(...area.map((one) => one[side] || 0))),
      );
      if (width < 24 || height < 24) faults.add(`target ${width} by ${height}: ${name(el)}`);
    }
  // A button with a field or a frame keeps a distance to the words above it.
  for (const el of document.querySelectorAll(".jsy-button")) {
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const { backgroundColor, borderTopColor } = getComputedStyle(el);
    if (!rgba(backgroundColor)[3] && !rgba(borderTopColor)[3]) continue;
    const { top, left, right } = el.getBoundingClientRect();
    let before = null;
    for (let box = el; box && !before && box !== document.body; box = box.parentElement) {
      before = box.previousElementSibling;
      while (before && !(before.checkVisibility() && words(before)))
        before = before.previousElementSibling;
    }
    if (!before || clipped(before)) continue;
    const above = before.getBoundingClientRect();
    const gap = top - above.bottom;
    if (gap > -1 && gap < 4 && above.left < right && above.right > left)
      faults.add(`touches the words above: ${name(el)}`);
  }
  // Without a pointer nothing answers before the press. A button that is neither a field, a frame, a sign nor
  // coloured words looks like bold text.
  if (touch)
    for (const el of document.querySelectorAll(
      ".jsy-button:not(:disabled, [aria-disabled='true'])",
    )) {
      if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const { color, backgroundColor, borderTopColor } = getComputedStyle(el);
      const cue =
        el.querySelector("svg, img, .jsy-avatar") ||
        rgba(backgroundColor)[3] > 0 ||
        rgba(borderTopColor)[3] > 0 ||
        color !== getComputedStyle(el.closest(".jsy")).color;
      if (!cue) faults.add(`looks like text: ${name(el)} "${el.textContent.trim()}"`);
    }
  // On paper nothing may float above the text of every page.
  if (paper)
    for (const el of document.querySelectorAll("body *"))
      if (getComputedStyle(el).position === "fixed" && el.checkVisibility() && words(el))
        faults.add(`fixed on paper: ${name(el)}`);
  for (const el of later) el.style.removeProperty("content-visibility");
  return [...faults];
}

/** The page of the guide itself, from right to left, with all of its examples and its text. */
export async function checkDirection(page, origin, id) {
  const faults = [];
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [1366, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${origin}/${id}.html`);
    await page.evaluate(() => {
      document.documentElement.dir = "rtl";
    });
    await fonts(page);
    await drawn(page);
    for (const fault of await page.evaluate(inspect, { whole: true }))
      faults.push(`${width}: ${fault}`);
  }
  assert.equal(faults.length, 0, `${faults.length} faults\n${faults.slice(0, 40).join("\n")}`);
}

/** One example on a phone, where nothing answers to a pointer, in each appearance. */
export async function checkTouch(page, origin, id) {
  const faults = [];
  await page.goto(`${origin}/example-${id}.html`);
  assert.ok(await page.evaluate(() => matchMedia("(hover: none)").matches), "A screen to touch");
  await fonts(page);
  for (const appearance of ["light", "dark", "contrast"]) {
    await page.evaluate((value) => {
      (document.getElementById("sample") ?? document.body).dataset.jsyAppearance = value;
    }, appearance);
    await drawn(page);
    for (const fault of await page.evaluate(inspect, { colours: true, whole: true, touch: true }))
      faults.push(`${appearance}: ${fault}`);
  }
  assert.equal(faults.length, 0, `${faults.length} faults\n${faults.slice(0, 40).join("\n")}`);
}

/** One example in every look: four widths, both directions, three appearances, large text, paper. */
export async function checkLooks(page, origin, id) {
  const faults = [];
  const height = 900;
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1366, height });
  await page.goto(`${origin}/example-${id}.html`);
  await fonts(page);
  const set = (values) =>
    page.evaluate((values) => {
      const sample = document.getElementById("sample") ?? document.body;
      for (const [key, value] of Object.entries(values)) {
        if (key === "dir") document.documentElement.dir = value;
        else sample.dataset[key] = value;
      }
    }, values);
  async function look(title, options = {}) {
    // Two frames: container queries and observers have settled then.
    await drawn(page);
    for (const fault of await page.evaluate(inspect, options)) faults.push(`${title}: ${fault}`);
  }
  for (const appearance of ["light", "dark", "contrast"]) {
    await set({ jsyAppearance: appearance });
    await look(appearance, { colours: true });
  }
  await set({ jsyAppearance: "light" });
  for (const dir of ["ltr", "rtl"]) {
    await set({ dir });
    for (const width of [1920, 820, 390, 320]) {
      await page.setViewportSize({ width, height });
      await look(`${dir} ${width}`, { whole: true });
    }
  }
  await set({ dir: "ltr", jsyScale: "200" });
  for (const width of [820, 390]) {
    await page.setViewportSize({ width, height });
    await look(`200% ${width}`);
  }
  // A dark page prints dark words on white paper.
  await set({ jsyScale: "100", jsyAppearance: "dark" });
  await page.setViewportSize({ width: 794, height: 1123 });
  await page.emulateMedia({ media: "print" });
  await look("paper", { colours: true, paper: true });
  await page.emulateMedia({ media: "screen", forcedColors: "active" });
  await look("forced colours");
  const list = [...new Set(faults)];
  assert.equal(list.length, 0, `${list.length} faults\n${list.slice(0, 40).join("\n")}`);
}
