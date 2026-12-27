import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import postcss from "postcss";
import values from "../values.json" with { type: "json" };

// values.json is this library's own copy of the shared JSY look. The styles must resolve to it.
const layers = ["colour", "metrics"].map((name) =>
  postcss.parse(readFileSync(new URL(`../src/tokens/${name}.css`, import.meta.url), "utf8")),
);
const base = postcss.parse(
  readFileSync(new URL("../src/base/elements.css", import.meta.url), "utf8"),
);

function split(text, separator = ",") {
  const parts = [""];
  let depth = 0;
  for (const letter of text) {
    if (letter === "(") depth++;
    if (letter === ")") depth--;
    if (letter === separator && !depth) parts.push("");
    else parts[parts.length - 1] += letter;
  }
  return parts.map((part) => part.trim()).filter(Boolean);
}

function applies(selector, state) {
  // The root element only gets the colour of its scroll bar.
  if (selector.startsWith(":where(html")) return false;
  const alternatives = split(selector.replace(/^:where\((.*)\)$/s, "$1"));
  return alternatives.some((alternative) => {
    if (alternative === ".jsy" || alternative === ".jsy:not(.jsy *)") return true;
    const [, name, , value] = alternative.match(/^\.jsy\[data-jsy-(\w+)(="(\w+)")?\]$/) ?? [];
    assert.ok(name, `Unexpected selector ${alternative}`);
    return name in state && (value === undefined || state[name] === value);
  });
}

function surface({ media = [], scheme = "light", ...state }) {
  const properties = new Map();
  for (const root of layers) {
    root.walkRules((rule) => {
      const query = rule.parent.name === "media" ? rule.parent.params : "";
      if (query && !media.includes(query)) return;
      if (!applies(rule.selector.replace(/\s+/g, " "), state)) return;
      rule.each((node) => {
        if (node.type === "decl") properties.set(node.prop, node.value.replace(/\s+/g, " "));
      });
    });
  }
  const dark = { light: false, dark: true, contrast: true }[state.appearance] ?? scheme === "dark";

  function text(value) {
    const start = value.search(/(?:var|light-dark|color-mix)\(/);
    if (start < 0) return value;
    let end = value.indexOf("(", start);
    const name = value.slice(start, end);
    const open = end;
    for (let depth = 0; ; end++) {
      if (value[end] === "(") depth++;
      if (value[end] === ")" && !--depth) break;
    }
    const inner = split(value.slice(open + 1, end));
    let result;
    if (name === "var") {
      const known = properties.get(inner[0]);
      if (known === undefined || known === "initial") {
        assert.ok(inner.length > 1, `${inner[0]} has no value`);
        result = text(inner.slice(1).join(", "));
      } else result = text(known);
    } else if (name === "light-dark") result = text(inner[dark ? 1 : 0]);
    else result = mix(text(inner[1]), text(inner[2]));
    return text(value.slice(0, start) + result + value.slice(end + 1));
  }
  function mix(first, second) {
    const amount = first.match(/ (?:([\d.]+)%|calc\(2 \* ([\d.]+)%\))$/);
    assert.ok(amount, `No share in ${first}`);
    const share = Number(amount[1] ?? 2 * amount[2]) / 100;
    const [r, g, b, a] = colour(first.slice(0, amount.index));
    const other = colour(second);
    if (other[3] === 0) return `rgb(${r} ${g} ${b} / ${share * 100}%)`;
    assert.equal(a * other[3], 1, "Only opaque colours are mixed");
    const [x, y, z] = [r, g, b].map((part, i) => part * share + other[i] * (1 - share));
    return `rgb(${x} ${y} ${z} / 100%)`;
  }
  return {
    resolve: (value) => colour(text(value.replace(/\s+/g, " "))),
    raw: (name) => text(properties.get(name)),
    colour: (name) => colour(text(`var(${name})`)),
    pixels: (name) => pixels(text(`var(${name})`)),
  };
}

function colour(value) {
  const names = { black: "#000", white: "#fff", transparent: "rgb(0 0 0 / 0%)" };
  const known = names[value] ?? value;
  const hex = known.match(/^#(\w{3}|\w{6})$/)?.[1];
  if (hex) {
    const full = hex.length === 3 ? hex.replace(/./g, "$&$&") : hex;
    return [...full.match(/../g).map((part) => Number.parseInt(part, 16)), 1];
  }
  const rgb = known.match(/^rgb\(([\d.]+) ([\d.]+) ([\d.]+) \/ ([\d.]+)%\)$/);
  if (rgb) return [...rgb.slice(1, 4).map(Number), rgb[4] / 100];
  const old = known.match(/^rgba\((\d+),(\d+),(\d+),(\.?\d+)\)$/);
  assert.ok(old, `Unknown colour ${value}`);
  return old.slice(1).map(Number);
}

function pixels(value) {
  const floor = value.match(/^max\((.+), (.+)\)$/);
  if (floor) return Math.max(pixels(floor[1]), pixels(floor[2]));
  // A type step is multiplied by the text size of its region.
  const [, number, unit, scale = 1] =
    value.match(/^(?:calc\()?([\d.]+)(px|rem)(?: \* ([\d.]+)\))?$/) ?? [];
  assert.ok(number, `No size in ${value}`);
  return number * scale * (unit === "px" ? 1 : 16);
}

function same(actual, expected, name) {
  const wanted = colour(expected);
  // One step of 255 is rounding: mixed colours are written as whole numbers in the values.
  assert.ok(
    actual.every((part, i) => Math.abs(part - wanted[i]) <= (i === 3 ? 0.001 : 1)),
    `${name} is ${actual} instead of ${wanted}`,
  );
}

const percent = (sentence) => Number(sentence.match(/(\d+) %/)[1]);

for (const appearance of ["light", "dark", "contrast"]) {
  test(`The ${appearance} colours are the shared values`, () => {
    for (const state of appearance === "contrast"
      ? [{ appearance }]
      : [{ appearance }, { appearance: "system", scheme: appearance }]) {
      const page = surface(state);
      for (const [name, value] of Object.entries(values.colour[appearance])) {
        const own = { accent: "action", on_accent: "on-action" }[name] ?? name;
        const actual = page.colour(`--jsy-color-${own}`);
        if (["accent", "on_accent"].includes(name)) same(actual, value, name);
        else assert.deepEqual(actual, colour(value), `${name} in ${appearance}`);
      }
    }
  });
}

test("Every application colour is a theme with its own text and chosen colour", () => {
  const themes = [];
  layers[0].walkRules((rule) => {
    const name = rule.selector.match(/data-jsy-theme="(\w+)"/)?.[1];
    if (name) themes.push(name);
  });
  assert.deepEqual(themes, Object.keys(values.accent));
  assert.deepEqual(
    surface({ scheme: "light" }).colour("--jsy-color-action"),
    colour(values.accent.rust.light),
  );
  for (const [theme, accent] of Object.entries(values.accent)) {
    for (const appearance of ["light", "dark"]) {
      const page = surface({ theme, appearance });
      assert.deepEqual(page.colour("--jsy-color-action"), colour(accent[appearance]));
      assert.deepEqual(page.colour("--jsy-color-on-action"), colour(accent[`on_${appearance}`]));
      same(page.colour("--jsy-color-action-soft"), accent[`soft_${appearance}`], `${theme} soft`);
    }
    const contrast = surface({ theme, appearance: "contrast" });
    assert.deepEqual(
      contrast.colour("--jsy-color-action"),
      colour(values.colour.contrast.accent),
      `${theme} keeps the high contrast accent`,
    );
  }
});

test("The pointer and a press tint by the shared share of the text colour", () => {
  for (const appearance of ["light", "dark"]) {
    const page = surface({ appearance });
    const text = colour(values.colour[appearance].text);
    for (const state of ["hover", "pressed"]) {
      const actual = page.colour(`--jsy-color-${state}`);
      assert.deepEqual(actual.slice(0, 3), text.slice(0, 3));
      assert.equal(Math.round(actual[3] * 100), percent(values.state[state]));
    }
    assert.equal(page.raw("--jsy-line-state"), "0px");
  }
  const contrast = surface({ appearance: "contrast" });
  assert.equal(contrast.colour("--jsy-color-hover")[3], 0);
  assert.equal(contrast.raw("--jsy-line-state"), "2px");
  assert.equal(contrast.raw("--jsy-line-disabled"), "dashed");
});

test("A second button and the current page of a menu use the shared colours", () => {
  const frame = { light: 0, dark: 0, contrast: 1 };
  const { second_light, second_dark, disabled_percent } = values.button;
  const share = (name) => percent(values.state[name]) / 100;
  for (const appearance of ["light", "dark", "contrast"]) {
    const page = surface({ appearance, theme: "blue" });
    const seen = (name) => page.colour(`--jsy-color-${name}`);
    assert.equal(seen("frame")[3], frame[appearance], `Frame in ${appearance}`);
    if (appearance === "contrast") {
      assert.equal(seen("button")[3], 0);
      assert.deepEqual(seen("button-line"), seen("frame"));
      continue;
    }
    const text = colour(values.colour[appearance].text);
    const shares = [["button-off", disabled_percent]];
    if (appearance === "light") {
      const fill = colour(values.colour.light[second_light.fill]);
      assert.deepEqual(seen("button"), fill);
      assert.deepEqual(seen("button-line"), colour(second_light.line));
      for (const [own, state] of [
        ["button-hover", "hover"],
        ["button-pressed", "pressed"],
      ])
        for (const [i, part] of over([...text.slice(0, 3), share(state)], fill).entries())
          assert.ok(Math.abs(seen(own)[i] - part) < 0.51, `${own}: ${seen(own)}`);
      assert.equal(seen("button-hover")[3], 1);
    } else {
      assert.equal(seen("button-line")[3], 0);
      shares.push(
        ["button", second_dark.percent],
        ["button-hover", second_dark.hover_percent],
        ["button-pressed", second_dark.pressed_percent],
      );
    }
    for (const [own, percent] of shares) {
      assert.deepEqual(seen(own).slice(0, 3), text.slice(0, 3));
      assert.equal(Math.round(seen(own)[3] * 100), percent, own);
    }
    assert.deepEqual(
      seen("chosen").slice(0, 3),
      colour(values.accent.blue[appearance]).slice(0, 3),
    );
    assert.equal(Math.round(seen("chosen")[3] * 100), values.chosen[`${appearance}_percent`]);
  }
});

// The colours of a control come from its own rules, so a changed rule is measured too.
const controls = Object.fromEntries(
  ["button", "menu"].map((name) => [
    name,
    postcss.parse(readFileSync(new URL(`../src/components/${name}.css`, import.meta.url), "utf8")),
  ]),
);
function declared(name, selector, property) {
  let value;
  controls[name].walkRules((rule) => {
    if (
      rule.selector.replace(/\s+/g, " ").replace(/\( | \)/g, (s) => s.trim()) !==
      `:where(${selector})`
    )
      return;
    rule.walkDecls(property, (node) => {
      value = node.value;
    });
  });
  assert.ok(value, `${property} is missing in ${selector}`);
  return value;
}
const luminance = (paint) => {
  const [r, g, b] = paint.slice(0, 3).map((part) => {
    const share = part / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
function contrast(first, second) {
  const [high, low] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (high + 0.05) / (low + 0.05);
}
// A translucent fill takes the colour below it.
const over = (top, below) =>
  top.slice(0, 3).map((part, i) => part * top[3] + below[i] * (1 - top[3]));

test("Words on every fill keep 4.5 to 1 in every state, on every ground and in every theme", () => {
  const grounds = ["canvas", "surface-soft", "raised", "surface", "action-soft"].concat(
    ["info", "positive", "warning", "negative"].map((name) => `${name}-soft`),
  );
  const base = ".jsy :is(button, a).jsy-button";
  const kind = (name) => `.jsy .jsy-button.jsy-button--${name}`;
  const words = kind("quiet.jsy-button--negative");
  const red = (state) =>
    `.jsy .jsy-button--quiet.jsy-button--negative:${state}:not(:disabled, [aria-disabled="true"])`;
  const entry = ".jsy .jsy-menu .jsy-menu__item--negative";
  const used = `${entry}:hover:not([aria-disabled="true"])`;
  // A main button takes its colour from the choice beside it, the app's own or neutral.
  const own = (choice) => (value) =>
    value.replace(/var\((--_jsy-main[\w-]*)\)/g, (_, name) => declared("button", choice, name));
  const button = (selector, fill, ink, choice = base) =>
    [
      fill === "transparent" ? fill : declared("button", selector, fill),
      ink ?? declared("button", selector, "--_jsy-ink"),
    ].map(own(choice));
  const cases = {
    "second button, off": button(base, "--_jsy-off", "var(--jsy-color-disabled)"),
    "red words": button(words, "transparent"),
    "red words, pointer": button(words, "--_jsy-hover", declared("button", red("hover"), "color")),
    "red words, pressed": button(
      words,
      "--_jsy-pressed",
      declared("button", red("active"), "color"),
    ),
    "red entry": ["transparent", declared("menu", entry, "color")],
    "red entry, pointer": [
      declared("menu", used, "background-color"),
      declared("menu", used, "color"),
    ],
    "current page": ["var(--jsy-color-chosen)", "var(--jsy-color-text)"],
  };
  for (const [name, selector] of Object.entries({
    "second button": base,
    "main button": kind("primary"),
    "red button": kind("negative"),
  }))
    for (const state of ["fill", "hover", "pressed"])
      cases[`${name}, ${state}`] = button(selector, `--_jsy-${state}`);
  const neutral = kind("neutral");
  for (const state of ["fill", "hover", "pressed", "off"])
    cases[`neutral main button, ${state}`] = button(
      kind("primary"),
      `--_jsy-${state}`,
      declared("button", kind("primary"), `--_jsy-${state === "off" ? "off-ink" : "ink"}`),
      neutral,
    );
  // Words alone say with their colour that they can be pressed where there is no pointer.
  const touched = ".jsy .jsy-button:not(.jsy-button--icon, :active, :has(svg, img))";
  for (const [name, selector, states] of [
    ["quiet button", base, ["fill", "hover", "pressed"]],
    ["quiet button without a pointer", touched, ["fill"]],
  ])
    for (const state of states)
      cases[`${name}, ${state}`] = button(
        kind("quiet"),
        `--_jsy-${state}`,
        declared("button", selector, "--_jsy-quiet"),
      );
  for (const appearance of ["light", "dark", "contrast"])
    for (const theme of Object.keys(values.accent)) {
      const page = surface({ appearance, theme });
      for (const ground of grounds) {
        const below = page.colour(`--jsy-color-${ground}`);
        for (const [name, [fill, ink]] of Object.entries(cases)) {
          const found = contrast(page.resolve(ink), over(page.resolve(fill), below));
          const place = `${name} on ${ground}, ${theme}, ${appearance}`;
          assert.ok(found >= 4.5, `${place}: ${found.toFixed(2)}`);
        }
      }
      for (const ground of ["canvas", "surface-soft"]) {
        const below = over(page.colour("--jsy-color-chosen"), page.colour(`--jsy-color-${ground}`));
        const sign = contrast(page.colour("--jsy-color-action"), below);
        assert.ok(sign >= 3, `Sign of the current page on ${ground}, ${theme}: ${sign}`);
      }
    }
});

test("A neutral main button depends on light and dark and on nothing else of its section", () => {
  const allowed = /^--jsy-(?:color-(?:on-)?neutral|state-[\w-]+)$/;
  const button = postcss.parse(
    readFileSync(new URL("../src/components/button.css", import.meta.url), "utf8"),
  );
  let read = 0;
  button.walkRules(/jsy-button--neutral\)$/, (rule) => {
    if (rule.selector !== ":where(.jsy .jsy-button.jsy-button--neutral)") return;
    rule.walkDecls((node) => {
      for (const [, name] of node.value.matchAll(/var\((--[\w-]+)/g)) {
        assert.match(name, allowed, `${node.prop} takes a colour of the section`);
        read++;
      }
    });
  });
  assert.ok(read >= 8, "The choice sets every colour of a main button");
  // The pair stands where the light and dark of a place are known, as two plain colours.
  const places = new Set();
  layers[0].walkDecls(/^--jsy-color-(?:on-)?neutral$/, (node) => {
    places.add(node.parent.selector.replace(/\s+/g, " "));
    assert.doesNotMatch(node.value, /var\(/, `${node.prop} follows another colour`);
  });
  assert.ok(places.size >= 2);
});

// A second button is recognised by its line in light and by its fill in dark. The line has to stand out from
// both sides, more than a line that only separates and less than the one of a field.
function unrecognised(page, line, below) {
  const fill = over(page.colour("--jsy-color-button"), below);
  if (!line[3])
    return contrast(fill, below) >= 1.3 ? "" : `fill ${contrast(fill, below).toFixed(2)}`;
  const seen = over(line, below);
  const [weakest] = [contrast(seen, below), contrast(seen, fill)].sort((a, b) => a - b);
  if (weakest < 1.9) return `line ${weakest.toFixed(2)}`;
  for (const [name, more] of [
    ["border", -1],
    ["border-strong", 1],
  ]) {
    const other = contrast(page.colour(`--jsy-color-${name}`), below);
    if (Math.sign(other - contrast(seen, below)) !== more) return `line like ${name}`;
  }
  return "";
}

test("A second button is recognised on every ground, and one without its line is found", () => {
  const edge = declared("button", ".jsy :is(button, a).jsy-button", "--_jsy-edge");
  const grounds = ["canvas", "surface-soft", "raised", "surface", "action-soft"].concat(
    ["info", "positive", "warning", "negative"].map((name) => `${name}-soft`),
  );
  for (const appearance of ["light", "dark"])
    for (const theme of Object.keys(values.accent)) {
      const page = surface({ appearance, theme });
      for (const ground of grounds) {
        const below = page.colour(`--jsy-color-${ground}`);
        const where = `On ${ground}, ${theme}, ${appearance}`;
        assert.equal(unrecognised(page, page.resolve(edge), below), "", where);
        // The same button without its line, with the line of a table and with the line of a field.
        if (appearance === "dark") continue;
        assert.match(unrecognised(page, [0, 0, 0, 0], below), /^fill /, where);
        for (const name of ["border", "border-strong"])
          assert.match(
            unrecognised(page, page.colour(`--jsy-color-${name}`), below),
            /^line /,
            where,
          );
      }
    }
});

// How different two colours look, by CIEDE2000. About 2 is the least that people notice side by side.
function difference(first, second) {
  const lab = (paint) => {
    const [r, g, b] = paint.slice(0, 3).map((part) => {
      const share = part / 255;
      return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
    });
    const [x, y, z] = [
      (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047,
      0.2126729 * r + 0.7151522 * g + 0.072175 * b,
      (0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883,
    ].map((part) => (part > 216 / 24389 ? Math.cbrt(part) : ((24389 / 27) * part + 16) / 116));
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  };
  const wave = (degrees) => Math.cos((degrees * Math.PI) / 180);
  const [[l1, a1, b1], [l2, a2, b2]] = [lab(first), lab(second)];
  const seventh = (value) => Math.sqrt(value ** 7 / (value ** 7 + 25 ** 7));
  const grey = 1.5 - 0.5 * seventh((Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2);
  const [c1, c2] = [Math.hypot(a1 * grey, b1), Math.hypot(a2 * grey, b2)];
  const angle = (a, b) => ((Math.atan2(b, a * grey) * 180) / Math.PI + 360) % 360;
  const [h1, h2] = [angle(a1, b1), angle(a2, b2)];
  const turn = ((h2 - h1 + 540) % 360) - 180;
  const [l, c, h] = [(l1 + l2) / 2, (c1 + c2) / 2, h1 + turn / 2];
  const t =
    1 - 0.17 * wave(h - 30) + 0.24 * wave(2 * h) + 0.32 * wave(3 * h + 6) - 0.2 * wave(4 * h - 63);
  const light = (l2 - l1) / (1 + (0.015 * (l - 50) ** 2) / Math.sqrt(20 + (l - 50) ** 2));
  const strong = (c2 - c1) / (1 + 0.045 * c);
  const hue = (2 * Math.sqrt(c1 * c2) * Math.sin((turn * Math.PI) / 360)) / (1 + 0.015 * c * t);
  const twist =
    -2 * seventh(c) * Math.sin((60 * Math.exp(-(((h - 275) / 25) ** 2)) * Math.PI) / 180);
  return Math.sqrt(light ** 2 + strong ** 2 + hue ** 2 + twist * strong * hue);
}

test("No application colour looks like a yes, a warning or a no", () => {
  // The green that the themes had before was only 4 away from the green of a yes.
  assert.ok(difference(colour("#156f47"), colour("#006437")) < 5);
  for (const [theme, accent] of Object.entries(values.accent))
    for (const appearance of ["light", "dark"])
      for (const meaning of ["positive", "warning", "negative"]) {
        const found = difference(
          colour(accent[appearance]),
          colour(values.colour[appearance][meaning]),
        );
        assert.ok(found >= 15, `${theme} and ${meaning} in ${appearance}: ${found.toFixed(1)}`);
      }
});

test("Text sizes and line heights are the shared steps", () => {
  const page = surface({});
  const ratio = (value) => {
    const [, top, bottom] = value.match(/^calc\((\d+) \/ (\d+)\)$/) ?? [0, value, 1];
    return top / bottom;
  };
  for (const [step, [size, line]] of Object.entries(values.type.steps)) {
    const actual = step === "body" ? 16 : page.pixels(`--jsy-type-${step}`);
    assert.equal(actual, size, `${step} size`);
    const height = ratio(page.raw(`--jsy-line-height-${step}`)) * size;
    assert.ok(Math.abs(height - line) < 0.001, `${step} line is ${height}`);
  }
  for (const [scale, factor] of Object.entries({ 125: 1.25, 150: 1.5, 200: 2 }))
    assert.equal(surface({ scale }).pixels("--jsy-type-small"), 14 * factor, `${scale} percent`);
  for (const [step, em] of Object.entries(values.type.tracking_em))
    assert.equal(page.raw(`--jsy-tracking-${step}`), `${em}em`, `${step} tracking`);
  const headings = {};
  base.walkRules((rule) => {
    const name = rule.selector.match(/\.jsy (h[1-3])\)$/)?.[1];
    if (name) rule.walkDecls("font-size", (node) => (headings[name] = node.value));
  });
  assert.deepEqual(headings, {
    h1: "var(--jsy-type-title)",
    h2: "var(--jsy-type-heading)",
    h3: "var(--jsy-type-lead)",
  });
});

test("Both densities use the shared heights and distances", () => {
  for (const density of ["compact", "regular"]) {
    const page = surface({ density });
    const wanted = values.density[density];
    assert.equal(page.pixels("--jsy-control-height"), wanted.control);
    assert.equal(page.pixels("--jsy-control-target"), wanted.control);
    assert.equal(page.pixels("--jsy-row-height"), wanted.row);
    assert.equal(page.pixels("--jsy-gap"), wanted.gap);
    assert.equal(page.pixels("--jsy-gap-section"), wanted.section);
    assert.equal(page.pixels("--jsy-sheet"), wanted.sheet);
    assert.equal(page.pixels("--jsy-inset"), wanted.inset);
    assert.equal(page.pixels("--jsy-gap-inline"), wanted.inline);
    for (const name of ["gap", "section", "sheet", "inset", "inline"])
      assert.ok(values.space.includes(wanted[name]));
    const touch = surface({ density, media: ["(any-pointer: coarse)"] });
    assert.equal(touch.pixels("--jsy-control-target"), values.density.regular.control);
  }
});

test("Corners, lines, the side panel, movement and the shadow are the shared values", () => {
  const page = surface({ appearance: "light" });
  assert.equal(page.pixels("--jsy-radius-small"), values.corner.small);
  assert.equal(page.pixels("--jsy-radius-default"), values.corner.control);
  assert.equal(page.pixels("--jsy-radius-panel"), values.corner.panel);
  assert.equal(page.pixels("--jsy-line-selected"), values.line.selected);
  assert.equal(page.pixels("--jsy-focus-width"), values.line.focus);
  assert.equal(page.pixels("--jsy-focus-offset"), values.line.focus_gap);
  assert.equal(page.pixels("--jsy-panel-width"), values.panel.width);
  const panel = readFileSync(new URL("../src/patterns/panel-layout.css", import.meta.url), "utf8");
  // The width follows the text size. A list with its details always in view has its own.
  const widths = [...panel.matchAll(/inline-size (?:<|>=) ([\d.]+)em/g)].map(([, n]) => n * 16);
  assert.deepEqual(new Set(widths), new Set([values.panel.narrow_below, 42 * 16]));
  assert.equal(page.raw("--jsy-motion-duration"), `${values.motion.quick_ms}ms`);
  assert.equal(page.raw("--jsy-motion-duration-panel"), `${values.motion.panel_ms}ms`);
  assert.equal(page.raw("--jsy-motion-duration-page"), `${values.motion.page_ms}ms`);
  assert.equal(page.pixels("--jsy-motion-distance"), values.motion.distance);
  assert.equal(page.raw("--jsy-motion-enter"), values.motion.enter);
  assert.equal(page.raw("--jsy-motion-leave"), values.motion.leave);
  const calm = surface({ media: ["(prefers-reduced-motion: reduce)"] });
  for (const name of ["", "-panel", "-page"])
    assert.equal(calm.raw(`--jsy-motion-duration${name}`), `${values.motion.reduced_ms}ms`);
  assert.equal(calm.pixels("--jsy-motion-distance"), 0);
  assert.equal(page.raw("--jsy-shadow-raised"), "none");
  for (const [appearance, name] of [
    ["light", "menu"],
    ["dark", "dark_menu"],
  ]) {
    const actual = surface({ appearance }).raw("--jsy-shadow-overlay");
    const [, place, paint] = actual.match(/^(.+?) (rgb.+)$/);
    const [, wantedPlace, wantedPaint] = values.shadow[name].match(/^(.+?) (rgb.+)$/);
    assert.equal(place, wantedPlace);
    assert.deepEqual(colour(paint), colour(wantedPaint));
  }
  assert.equal(surface({ appearance: "contrast" }).raw("--jsy-shadow-overlay"), "none");
});
