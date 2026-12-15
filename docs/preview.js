// The same optional controls apply to a standalone example and the example in the guide.
const preview = document.getElementById("sample");
// Assigning link.search turns relative hrefs into absolute URLs. Keep the original links.
const localLinks = document.querySelectorAll('a[href^="./"]');
const systemDark = matchMedia("(prefers-color-scheme: dark)");
const forced = matchMedia("(forced-colors: active)");
const options = {
  appearance: ["light", "dark", "contrast", "system"],
  theme: ["rust", "blue", "green", "teal", "indigo", "violet"],
  density: ["regular", "compact"],
  scale: ["100", "125", "150", "200"],
};
function renderPreview(params) {
  const search = new URLSearchParams();
  for (const [key, values] of Object.entries(options)) {
    const value = params.get(key);
    const setting = values.includes(value) ? value : values[0];
    if (values.includes(value)) search.set(key, value);
    preview.setAttribute(`data-jsy-${key}`, setting);
    if (key !== "scale" && document.body.classList.contains("jsy")) {
      document.body.setAttribute(`data-jsy-${key}`, setting);
    }
  }
  const chosenWeight = params.get("weight");
  if (["400", "600", "700"].includes(chosenWeight)) search.set("weight", chosenWeight);
  for (const weight of preview.querySelectorAll('input[name="weight"]')) {
    weight.checked = search.has("weight") ? chosenWeight === weight.value : weight.defaultChecked;
  }
  const network = document.getElementById("network");
  if (network) {
    const mode = preview.dataset.jsyAppearance;
    const dark = mode === "dark" || (mode === "system" && systemDark.matches);
    network.dataset.jsyAppearance = mode === "contrast" ? "contrast" : dark ? "light" : "dark";
    const style = getComputedStyle(preview);
    document.getElementById("type-size").textContent =
      `${style.fontSize} / ${style.getPropertyValue("--jsy-line-height-body").trim()}`;
    for (const swatch of document.querySelectorAll(".swatches i")) {
      const colour = getComputedStyle(swatch).backgroundColor;
      const rgb = colour.match(/^rgb\((\d+), (\d+), (\d+)\)$/);
      swatch.nextElementSibling.textContent = rgb
        ? `#${rgb
            .slice(1)
            .map((value) => Number(value).toString(16).padStart(2, "0"))
            .join("")
            .toUpperCase()}`
        : colour;
    }
  }
  for (const link of localLinks) link.search = search.toString();
}
function loadPreview() {
  renderPreview(new URLSearchParams(location.search));
}
loadPreview();
systemDark.addEventListener("change", loadPreview);
forced.addEventListener("change", loadPreview);
