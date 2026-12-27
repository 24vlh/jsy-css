// Check a pair of colours as someone picks them, with the contrast formula of WCAG 2.
(() => {
  const form = document.getElementById("own-theme");
  const result = form.querySelector("#own-theme-result");
  const status = form.querySelector("output");
  const page = { light: "#ffffff", dark: "#1b1c1a" };
  const channels = (hex) =>
    [1, 3, 5].map((start) => {
      const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
  const luminance = (hex) => {
    const [red, green, blue] = channels(hex);
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const contrast = (first, second) => {
    const [dark, light] = [luminance(first), luminance(second)].sort((a, b) => a - b);
    return (light + 0.05) / (dark + 0.05);
  };
  // White or nearly black, whichever is easier to read on the colour.
  const label = (hex) =>
    contrast(hex, "#ffffff") >= contrast(hex, "#1d1e1c") ? "#ffffff" : "#1d1e1c";

  // A browser may end a line after any hyphen. Each name stays in one piece instead.
  function show(css) {
    const parts = css.split(/(\S*[-?]\S+)/).map((part, index) => {
      if (index % 2 === 0) return part;
      const word = document.createElement("span");
      word.className = "jsy-whole";
      word.textContent = part;
      return word;
    });
    form.querySelector("code").replaceChildren(...parts);
  }

  function render() {
    const { light, dark } = Object.fromEntries(new FormData(form));
    const action = `light-dark(${light}, ${dark})`;
    const words = `light-dark(${label(light)}, ${label(dark)})`;
    result.style.setProperty("--jsy-theme-action", action);
    result.style.setProperty("--jsy-theme-on-action", words);
    show(
      `.jsy[data-jsy-theme="custom"] {\n  --jsy-theme-action: ${action};\n  --jsy-theme-on-action: ${words};\n}`,
    );
    let weak = 0;
    for (const [name, colour] of Object.entries({ light, dark })) {
      for (const [part, text, ratio] of [
        ["link", "Link on the page", contrast(colour, page[name])],
        ["label", "Label on the button", contrast(colour, label(colour))],
      ]) {
        const good = ratio >= 4.5;
        if (!good) weak++;
        const line = form.querySelector(`[data-check="${part}-${name}"]`);
        line.classList.toggle("jsy-status--positive", good);
        line.classList.toggle("jsy-status--negative", !good);
        // Round down, so 4.49 never reads as 4.5.
        const shown = Math.floor(ratio * 10) / 10;
        line.textContent = `${text} ${shown} to 1${good ? "" : ", at least 4.5 is needed"}`;
      }
    }
    status.textContent = weak ? `${weak} of 4 checks fail` : "All four checks pass";
  }

  // Keep the hue and make it as light as the dark colours of the other themes.
  const suggest = form.querySelector("button[hidden]");
  suggest.addEventListener("click", () => {
    const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    context.fillStyle = `oklch(from ${form.elements.light.value} 0.82 0.1 h)`;
    context.fillRect(0, 0, 1, 1);
    const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
    form.elements.dark.value = `#${[red, green, blue].map((part) => part.toString(16).padStart(2, "0")).join("")}`;
    render();
  });
  suggest.hidden = !CSS.supports("color", "oklch(from red 0.82 0.1 h)");
  form.addEventListener("input", render);
  render();
})();
