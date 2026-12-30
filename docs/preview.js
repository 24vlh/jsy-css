// The same optional controls apply to a standalone example and the example in the guide.
const preview = document.getElementById("sample");
const previews = document.querySelectorAll(
  "#sample, .guide-demo > .jsy, .jsy-manual__stage > .jsy",
);
// Keep copyable examples portable, including when reading the guide from disk.
const localLinks = Array.from(
  document.querySelectorAll('a[href^="./"]:not([download])'),
  (link) => {
    const [path, fragment] = link.getAttribute("href").split("#");
    return { link, path, hash: fragment ? `#${fragment}` : "" };
  },
);
// A small page inside an example follows the same settings.
const localFrames = Array.from(document.querySelectorAll('iframe[src^="./frame-"]'), (frame) => ({
  frame,
  path: frame.getAttribute("src"),
}));
// An example on a page of its own stands on its own colour up to the edge of the window. Paper stays white.
const alone = preview?.parentElement === document.body && !document.body.classList.contains("jsy");
const edge = new CSSStyleSheet();
document.adoptedStyleSheets = [...document.adoptedStyleSheets, edge];
const systemDark = matchMedia("(prefers-color-scheme: dark)");
const forced = matchMedia("(forced-colors: active)");
const options = {
  appearance: ["light", "dark", "contrast", "system"],
  theme: ["rust", "blue", "green", "teal", "indigo", "violet", "slate"],
  density: ["regular", "compact"],
  scale: ["100", "125", "150", "200"],
};
function readLook() {
  if (alone) {
    const { backgroundColor, colorScheme } = getComputedStyle(preview);
    edge.replaceSync(
      `@media screen { html { background: ${backgroundColor}; color-scheme: ${colorScheme}; } }`,
    );
  }
  const size = document.getElementById("type-size");
  if (size) size.textContent = `is ${getComputedStyle(preview).fontSize}`;
}
function renderPreview(params) {
  const search = new URLSearchParams();
  for (const [key, values] of Object.entries(options)) {
    const value = params.get(key);
    const setting = values.includes(value) ? value : values[0];
    if (values.includes(value)) search.set(key, value);
    for (const root of previews) root.setAttribute(`data-jsy-${key}`, setting);
    if (key !== "scale" && document.body.classList.contains("jsy")) {
      document.body.setAttribute(`data-jsy-${key}`, setting);
    }
  }
  readLook();
  const query = search.size ? `?${search}` : "";
  for (const { link, path, hash } of localLinks) link.setAttribute("href", path + query + hash);
  for (const { frame, path } of localFrames)
    if (frame.getAttribute("src") !== path + query) frame.setAttribute("src", path + query);
}
function loadPreview() {
  renderPreview(new URLSearchParams(location.search));
}
loadPreview();
// Safari starts a script before the styles are there, so the look is read again when everything has arrived.
addEventListener("load", readLook);
systemDark.addEventListener("change", loadPreview);
forced.addEventListener("change", loadPreview);
