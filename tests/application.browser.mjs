import assert from "node:assert/strict";
import { isWebKit } from "./browser.mjs";
import { fonts } from "./still.mjs";

// Pieces that an application often makes a component of its own.
const PIECES = [
  ".jsy-masthead",
  ".jsy-consent",
  ".jsy-navigation--top",
  ".jsy-navigation--bottom",
  ".jsy-shell__banner",
  ".jsy-shell__header",
  ".jsy-shell__sidebar",
  ".jsy-shell__content",
  ".jsy-shell__aside",
  ".jsy-shell__footer",
  ".jsy-side-panel",
  ".jsy-panel-layout__detail",
];
// Frames that show one picture in their own shape.
const FRAMES = [
  ".jsy-avatar",
  ".jsy-card__media",
  ".jsy-cover--panorama .jsy-cover__media",
  ".jsy-invitation__strip",
  ".jsy-live__picture",
  ".jsy-playlist__thumb",
  ".jsy-poster",
  ".jsy-preview__frame",
  ".jsy-search__picture",
  ".jsy-strip__item",
  ".jsy-tile__frame > .jsy-media",
  ".jsy-upload__preview",
  ".jsy-viewer__stage",
];

// Runs in the page. Puts an element of an application in between.
function add({ what, pieces, frames }) {
  const sample = document.getElementById("sample");
  const around = (el, name) => {
    const holder = document.createElement(name);
    el.replaceWith(holder);
    holder.append(el);
    return holder;
  };
  if (what === "components")
    for (const el of sample.querySelectorAll(pieces.join())) around(el, "app-part");
  if (what === "picture elements")
    for (const el of sample.querySelectorAll("img:not(picture > img)")) around(el, "picture");
  if (what === "picture components") {
    for (const el of sample.querySelectorAll(`:is(${frames.join()}) > picture`))
      if (!el.closest(".jsy-media")) around(el, "jsy-picture").className = "jsy-media";
    // An image with a class of its own passes it on to the component.
    for (const el of sample.querySelectorAll('picture > img[class*="jsy-"]')) {
      if (el.closest(".jsy-media")) continue;
      around(el.parentElement, "jsy-picture").className = `jsy-media ${el.className}`;
      el.removeAttribute("class");
    }
  }
  if (what === "one element around everything") {
    // The application has the layout classes on an element of its own, below the one with "jsy".
    const app = document.createElement("app-root");
    const layout = [...sample.classList].filter((name) => name !== "jsy");
    if (layout.length) app.className = layout.join(" ");
    sample.classList.remove(...layout);
    app.append(...sample.childNodes);
    sample.append(app);
  }
}

// Runs in the page. Where everything stands, at the top and in the middle, and how far a jump stays clear.
function places() {
  const list = [...document.querySelectorAll("#sample :not(svg *, picture, source, option)")];
  const own = list.filter((el) => !/^(app|jsy)-/.test(el.localName));
  const middle = (document.documentElement.scrollHeight - innerHeight) / 2;
  scrollTo({ top: 0, behavior: "instant" });
  const all = own.map((el) => {
    const { x, y, width, height } = el.getBoundingClientRect();
    const { scrollMarginTop, scrollMarginBottom } = getComputedStyle(el);
    // Closed menus and folded text have no settled place.
    const seen = el.checkVisibility();
    const jumps = el.matches("a, button, input, select, textarea, summary, [tabindex], [id]");
    const margin = jumps ? `${scrollMarginTop} ${scrollMarginBottom}` : "";
    return seen ? { seen, x, y, width, height, margin } : { seen, margin };
  });
  scrollTo({ top: middle, behavior: "instant" });
  for (const [i, el] of own.entries()) all[i].middle = el.getBoundingClientRect().y + middle;
  scrollTo({ top: 0, behavior: "instant" });
  return all.map((place, i) => {
    const el = own[i];
    const name = `${el.localName}${[...el.classList].map((part) => `.${part}`).join("")}`;
    return { ...place, name: `${name} ${i}` };
  });
}

/** An application puts elements of its own around the parts of a page. Everything keeps its place. */
export async function checkInApplication(page, origin, id) {
  const faults = [];
  // A bare number in a strip has no element of its own. When it moves, WebKit gives it an old line height.
  const room = isWebKit && id === "picture-strip" ? 2 : 1;
  // The browser takes a picture up again when an element goes around it. It has its size after that.
  const settle = () =>
    page.evaluate(async () => {
      const pictures = document.querySelectorAll("dialog[open] img");
      await Promise.all(Array.from(pictures, (img) => img.decode().catch(() => {})));
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    });
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [1366, 820, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${origin}/example-${id}.html`);
    // An application with a picture component loads the styles of a picture everywhere.
    await page.addStyleTag({ url: `${origin}/components/figure.css` });
    // A part far from the window keeps only about its height until it is drawn. WebKit draws fewer of them, and
    // others once an element goes around them. So there all are drawn from the start.
    if (isWebKit)
      await page.evaluate(() => {
        for (const el of document.querySelectorAll("#sample *"))
          if (getComputedStyle(el).contentVisibility === "auto")
            el.style.contentVisibility = "visible";
      });
    await fonts(page);
    if (id === "gallery") {
      await page.locator("#sample .jsy-media__expand").first().click();
      await page.locator(".jsy-viewer[open] img").waitFor();
    }
    // Files on their way change their words all the time.
    if (id === "uploads") await page.locator("#sample [data-all]").click();
    await settle();
    let before = await page.evaluate(places);
    for (const what of [
      "components",
      "picture elements",
      "picture components",
      "one element around everything",
    ]) {
      await page.evaluate(add, { what, pieces: PIECES, frames: FRAMES });
      await settle();
      const after = await page.evaluate(places);
      if (after.length !== before.length)
        faults.push(`${width} ${what}: ${before.length} elements became ${after.length}`);
      const moved = before.flatMap((was, i) => {
        const now = after[i] ?? {};
        if (was.seen !== now.seen) return [`${was.name}: ${now.seen ? "appeared" : "disappeared"}`];
        const changes = ["x", "y", "width", "height", "middle"].filter(
          (key) => was.seen && Math.abs(was[key] - now[key]) > room,
        );
        if (was.margin !== now.margin) changes.push("margin");
        const say = (key) =>
          key === "margin"
            ? `scroll margin ${was[key]} to ${now[key]}`
            : `${key} ${Math.round(was[key])} to ${Math.round(now[key])}`;
        return changes.length ? [`${was.name}: ${changes.map(say).join(", ")}`] : [];
      });
      if (moved.length)
        faults.push(`${width} ${what}: ${moved.length} moved\n  ${moved.slice(0, 6).join("\n  ")}`);
      before = after;
    }
  }
  assert.equal(faults.length, 0, `${faults.length} faults\n${faults.slice(0, 12).join("\n")}`);
}
