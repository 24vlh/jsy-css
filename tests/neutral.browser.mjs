import assert from "node:assert/strict";
import { forces } from "./browser.mjs";
import { completeOnly } from "./complete.mjs";
import { outwards, picture, seen } from "./ring.mjs";
import { away, focused, until } from "./still.mjs";

// The main button in black or white. It takes the light or dark of its place and nothing else of it.

const sign =
  '<svg class="jsy-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3l14 9-14 9z"/></svg>';
const kinds = {
  words: ["button", "", "Open the gallery"],
  "words and a sign": ["button", "", `${sign}Watch the film`],
  "a sign alone": ["button", 'aria-label="Watch"', sign, "jsy-button--icon"],
  "a link": ["a", 'href="#place"', "Open the gallery"],
  off: ["button", "disabled", "Open the gallery"],
  "off, with a reason": ["button", 'aria-disabled="true"', "Open the gallery"],
  busy: ["button", 'disabled aria-busy="true"', "Opening"],
  on: ["button", 'aria-pressed="true"', "Following"],
};
const button = (kind, colour = "neutral") => {
  const [tag, more, words, form = ""] = kinds[kind];
  const own = colour === "neutral" ? "jsy-button--neutral" : "";
  return `<${tag} data-kind="${kind}" data-colour="${colour}" class="jsy-button jsy-button--primary ${form} ${own}" ${more}>${words}</${tag}>`;
};

// What a section can have of its own.
const sections = {
  nothing: "",
  "another theme": 'data-jsy-theme="teal"',
  "its own main colour":
    'data-jsy-theme="custom" style="--jsy-theme-action:#c2185b;--jsy-theme-on-action:#ffe0ec"',
  "its own background":
    'style="--jsy-color-canvas:#ffd54f;--jsy-color-ground:#ffd54f;--jsy-color-surface:#ffd54f;background:#ffd54f"',
  "its own text colour":
    'style="--jsy-color-text:#7b1fa2;--jsy-color-text-muted:#9c27b0;--jsy-color-disabled:#ab47bc;color:#7b1fa2"',
};

// The light or dark of the page and of the place on it. Black in light, white in dark and in contrast.
const places = {
  light: { page: "light", dark: false },
  dark: { page: "dark", dark: true },
  "dark in the system": { page: "system", scheme: "dark", dark: true },
  "a dark place on a light page": { page: "light", own: 'data-jsy-appearance="dark"', dark: true },
  "a light place on a dark page": { page: "dark", own: 'data-jsy-appearance="light"', dark: false },
  contrast: { page: "contrast", dark: true },
};

/** Light or dark as the browser uses it in a place, asked without the button. */
const isDark = (page) =>
  page.locator("#place").evaluate((el) => {
    const probe = document.createElement("i");
    probe.style.color = "light-dark(rgb(1 1 1), rgb(2 2 2))";
    el.append(probe);
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color === "rgb(2, 2, 2)";
  });

/** Fills the place, and waits until the browser has taken over the light or dark of the system. */
async function show(page, { page: look, scheme = "light", own = "", dark }, inner) {
  await page.emulateMedia({ colorScheme: scheme });
  await page.evaluate(
    ({ look, own, inner }) => {
      const root = document.querySelector("#sample");
      root.dataset.jsyAppearance = look;
      root.innerHTML = `<a class="jsy-link" href="#place">Before</a><div id="place" class="jsy jsy-stack" ${own}>${inner}</div>`;
    },
    { look, own, inner },
  );
  await until(() => isDark(page), dark, "The place never gets its light or dark");
}

/** On a page that is open while the system turns dark, the button turns with it and back again. */
async function turnsWithTheSystem(page) {
  await show(page, { page: "system", dark: false }, button("words"));
  const part = page.locator("[data-kind]");
  for (const [scheme, dark] of [
    ["dark", true],
    ["light", false],
  ]) {
    await page.emulateMedia({ colorScheme: scheme });
    await until(() => isDark(page), dark, `The page doesn't turn ${scheme}`);
    const { light, ratio } = await colours(part);
    assert.equal(light > 0.5, dark, `The system turns ${scheme} and the button stays as it was`);
    assert.ok(ratio >= 4.5, `The system turns ${scheme}: the words have ${ratio}`);
  }
}

/** Every colour of a button as the browser would paint it, with its contrast between words and field. */
const colours = (part) =>
  part.evaluate((el) => {
    const styles = getComputedStyle(el);
    const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const paint = (...layers) => {
      ctx.clearRect(0, 0, 1, 1);
      for (const layer of layers) {
        ctx.fillStyle = layer;
        ctx.fillRect(0, 0, 1, 1);
      }
      return [...ctx.getImageData(0, 0, 1, 1).data];
    };
    const light = ([r, g, b]) => {
      const [x, y, z] = [r, g, b].map((part) => {
        const share = part / 255;
        return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * x + 0.7152 * y + 0.0722 * z;
    };
    // A toggle that is on gets its colour under the pointer as a layer above its field.
    const [, veil] = styles.backgroundImage.match(/gradient\((\w+\([^()]*\))/) ?? [];
    if (!veil && styles.backgroundImage !== "none")
      throw new Error(`Unknown layer: ${styles.backgroundImage}`);
    const layers = [styles.backgroundColor, veil ?? "transparent"];
    const field = paint(...layers);
    const words = paint(...layers, styles.color);
    // A shadow without a length is not there for the eye.
    const shadow = styles.boxShadow
      .split(/,(?![^(]*\))/)
      .filter((one) => one.match(/-?[\d.]+(?=px)/g)?.some(Number));
    const [a, b] = [light(field), light(words)];
    return {
      field,
      words,
      light: a,
      ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
      edge: paint(styles.borderTopColor),
      shadow,
      ring: styles.outlineStyle === "none" ? "none" : styles.outlineColor,
      turning: getComputedStyle(el, "::before").borderTopColor,
    };
  });

/** At rest, under the pointer, pressed and with the focus. In contrast a line shows both, the pointer and the press. */
async function states(page, part, where, contrast) {
  const seen = { rest: await colours(part) };
  if (!(await part.isEnabled()) || (await part.getAttribute("aria-disabled"))) return seen;
  const changed = (before) => (now) => JSON.stringify(now) !== JSON.stringify(before);
  await part.hover();
  seen.pointer = await until(
    () => colours(part),
    changed(seen.rest),
    `${where}: the pointer changes nothing`,
  );
  await page.mouse.down();
  await until(() => part.evaluate((el) => el.matches(":active")), true, `${where}: no press`);
  seen.pressed = await until(
    () => colours(part),
    changed(contrast ? seen.rest : seen.pointer),
    `${where}: a press changes nothing`,
  );
  await page.mouse.move(0, 0);
  await page.mouse.up();
  await page.locator("#sample > .jsy-link").focus();
  await page.keyboard.press("Tab");
  await focused(part);
  seen.focus = await colours(part);
  return seen;
}

async function followsItsPlaceAlone(page) {
  for (const [place, how] of Object.entries(places)) {
    const known = {};
    const accents = new Set();
    for (const [section, own] of Object.entries(sections)) {
      const where = `${place}, a section with ${section}`;
      const all = Object.keys(kinds).map((kind) => button(kind));
      const beside = `${button("words", "app")}<button type="button" class="jsy-button">Second</button>`;
      const fill = (inner) =>
        show(page, how, `<div class="jsy jsy-stack" data-section ${own}>${inner}</div>`);
      await fill(all.join("") + beside);
      // The section is really different, otherwise the button has nothing to resist.
      const [app, second] = [page.locator('[data-colour="app"]'), page.getByText("Second")];
      accents.add(
        JSON.stringify([
          await colours(app),
          await colours(second),
          await page
            .locator("[data-section]")
            .evaluate((el) => getComputedStyle(el).backgroundColor),
        ]),
      );
      for (const kind of Object.keys(kinds)) {
        const part = page.locator(`[data-kind="${kind}"].jsy-button--neutral`);
        const now = await colours(part);
        known[kind] ??= now;
        assert.deepEqual(now, known[kind], `${where}: "${kind}" follows its section`);
        assert.ok(now.ratio >= 4.5, `${where}: the words of "${kind}" have ${now.ratio}`);
      }
      for (const kind of ["words", "on"]) {
        await fill(button(kind));
        const part = page.locator(`[data-kind="${kind}"]`);
        const now = await states(page, part, `${where}, "${kind}"`, place === "contrast");
        known[`${kind} in use`] ??= now;
        assert.deepEqual(
          now,
          known[`${kind} in use`],
          `${where}: "${kind}" follows its section while somebody uses it`,
        );
        for (const [state, { ratio }] of Object.entries(now))
          assert.ok(ratio >= 4.5, `${where}: the words of "${kind}, ${state}" have ${ratio}`);
      }
    }
    const { light } = known.words;
    if (how.dark) assert.ok(light > 0.8, `${place}: the button isn't white in dark: ${light}`);
    else assert.ok(light < 0.03, `${place}: the button isn't black in light: ${light}`);
    // High contrast keeps its own main colour in every theme.
    const least = place === "contrast" ? 3 : 5;
    assert.ok(accents.size >= least, `${place}: only ${accents.size} sections look different`);
  }
}

// Fields as dark or as light as the button itself, and pictures of a night and of snow.
const grounds = {
  black: "#000",
  "as black as the button": "#1d1e1c",
  white: "#fff",
  "as white as the button": "#f2f4f1",
  "half way": "#7a7a7a",
  "a picture of a night":
    "repeating-linear-gradient(60deg, #05070b 0 9px, #1d1e1c 9px 17px, #26303c 17px 23px)",
  "a picture of snow":
    "repeating-linear-gradient(60deg, #fff 0 9px, #f2f4f1 9px 17px, #d5dde2 17px 23px)",
};

async function standsOutEverywhere(page) {
  for (const place of ["light", "dark", "contrast"])
    for (const [ground, paint] of Object.entries(grounds)) {
      await show(
        page,
        places[place],
        `<div style="padding:24px;background:${paint}"><button type="button" class="jsy-button jsy-button--primary jsy-button--neutral" style="inline-size:180px">Open</button></div>`,
      );
      const part = page.locator("#place .jsy-button");
      const rest = await picture(page, part);
      const edges = await outwards(page, rest);
      const lost = Object.entries(edges).filter(([, count]) => !count);
      assert.deepEqual(lost, [], `${place}: the button is lost on ${ground}`);
      await page.locator("#sample > .jsy-link").focus();
      await page.keyboard.press("Tab");
      await focused(part);
      seen(await outwards(page, await picture(page, part), rest), `${place}, on ${ground}`);
    }
}

async function worksWithoutColours(page) {
  // In forced colours it is a button like every other one. The mouse would mark the one that it lies on.
  await away(page);
  await page.emulateMedia({ forcedColors: "active" });
  for (const kind of forces("a neutral button") ? Object.keys(kinds) : []) {
    await show(page, places.light, button(kind) + button(kind, "app"));
    const [own, app] = [page.locator(".jsy-button--neutral"), page.locator('[data-colour="app"]')];
    assert.deepEqual(await colours(own), await colours(app), `forced colours: "${kind}"`);
    assert.notDeepEqual((await colours(own)).edge, (await colours(own)).field, `No edge: ${kind}`);
  }
  await page.emulateMedia({ forcedColors: "none", media: "print" });
  // On paper everything is light, also what was dark on the screen.
  for (const place of Object.keys(places)) {
    await show(page, { ...places[place], dark: false }, button("words"));
    const part = page.locator(".jsy-button--neutral");
    const { light, ratio } = await colours(part);
    assert.ok(light < 0.03 && ratio > 7, `print, ${place}: ${light}, ${ratio}`);
    assert.equal(await part.evaluate((el) => getComputedStyle(el).printColorAdjust), "exact");
  }
  await page.emulateMedia({ media: "screen" });
}

async function joinsAnother(page) {
  for (const place of ["light", "dark", "contrast"]) {
    await show(
      page,
      places[place],
      `<div class="jsy-split-button" style="padding:24px">${button("words")}${button("a sign alone")}</div>`,
    );
    const [first, second] = await page.locator(".jsy-split-button > .jsy-button").all();
    const rest = [await picture(page, first), await picture(page, second)];
    // Somebody sees where the first one ends.
    const { right } = await outwards(page, rest[0]);
    assert.ok(right >= 1, `${place}: nothing stands between the two`);
    await page.locator("#sample > .jsy-link").focus();
    for (const [part, before, side] of [
      [first, rest[0], "right"],
      [second, rest[1], "left"],
    ]) {
      await page.keyboard.press("Tab");
      await focused(part);
      const sides = await outwards(page, await picture(page, part), before);
      seen(sides, `${place}, joined to another on the ${side}`);
    }
  }
}

// What stands around a main button: links of every kind, words, other buttons and controls.
const company = (main) => `<p>Read <a class="jsy-link" href="#place">the story</a> first.</p>
  <div class="jsy-cluster"><a class="jsy-link jsy-link--action" href="#place">All stories</a>${main}<a class="jsy-link" href="#place">Later</a>
  <button type="button" class="jsy-button">Save</button><button type="button" class="jsy-button jsy-button--quiet">Close</button>
  <button type="button" class="jsy-button" aria-pressed="true">Follow</button>
  <button type="button" class="jsy-chip" aria-pressed="true">Coast</button><span class="jsy-status" data-jsy-status="positive">Ready</span></div>
  <label class="jsy-field">Name <input class="jsy-input" value="Ines"></label>
  <label><input type="checkbox" class="jsy-checkbox" checked> Remember</label><input type="range" class="jsy-range" aria-label="Share">
  <progress class="jsy-progress" value="0.4" aria-label="Loading"></progress>
  <ul class="jsy-menu"><li><a class="jsy-menu__item" href="#place" aria-current="page">Home</a></li><li><button type="button" class="jsy-menu__item">Share</button></li></ul>`;

/** Every value that the browser uses for everything except the main button. */
const around = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("#sample, #sample *")]
      .filter((el) => !el.closest("[data-kind]"))
      .flatMap((el) =>
        [null, "::before", "::after"].map((part) => {
          const values = getComputedStyle(el, part);
          return {
            name: `${el.localName}.${el.className} "${el.children.length ? "" : el.textContent}"${part ?? ""}`,
            values: Object.fromEntries(
              [...values].map((name) => [name, values.getPropertyValue(name)]),
            ),
          };
        }),
      ),
  );

/** The colour of the main button is its own. Nothing near it changes, at rest and while somebody uses it. */
async function changesNothingElse(page) {
  for (const place of Object.keys(places))
    for (const section of ["nothing", "another theme"]) {
      await show(
        page,
        places[place],
        `<div class="jsy jsy-stack" ${sections[section]}>${company(button("words", "app"))}</div>`,
      );
      const main = page.locator("[data-kind]");
      for (const use of ["at rest", "in use"]) {
        if (use === "in use") {
          await main.focus();
          await main.hover();
        } else await away(page);
        const before = await around(page);
        const own = await colours(main);
        await main.evaluate((el) => el.classList.add("jsy-button--neutral"));
        assert.notDeepEqual(await colours(main), own, `${place}: the main button stays as it was`);
        const after = await around(page);
        await main.evaluate((el) => el.classList.remove("jsy-button--neutral"));
        assert.ok(before.length > 60, `Only ${before.length} parts stand around the button`);
        const changed = after.flatMap(({ name, values }, n) =>
          Object.entries(values)
            .filter(([key, value]) => value !== before[n].values[key])
            .map(([key, value]) => `${name} ${key}: ${before[n].values[key]} to ${value}`),
        );
        assert.deepEqual(
          changed,
          [],
          `${place}, ${section}, ${use}: it changes what stands near it`,
        );
      }
    }
}

export async function verifyNeutral(page, origin) {
  await completeOnly(page, origin, "example-buttons.html");
  // The script of the guide gives its example the look from the address again whenever the system changes.
  // It keeps the old part, and these checks get one of their own.
  await page.evaluate(() => {
    const sample = document.querySelector("#sample");
    sample.replaceWith(sample.cloneNode(false));
  });
  await followsItsPlaceAlone(page);
  await changesNothingElse(page);
  await standsOutEverywhere(page);
  await joinsAnother(page);
  await worksWithoutColours(page);
  await turnsWithTheSystem(page);
}
