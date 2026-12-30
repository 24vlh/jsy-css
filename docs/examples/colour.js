(() => {
  const sample = document.getElementById("sample");
  const paint = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  // Each colour says its value in the look that is on. One pixel turns every notation, also a mixed colour,
  // into red, green and blue.
  function name() {
    for (const swatch of sample.querySelectorAll(".swatches i")) {
      paint.fillStyle = getComputedStyle(swatch).backgroundColor;
      paint.fillRect(0, 0, 1, 1);
      const parts = Array.from(paint.getImageData(0, 0, 1, 1).data.slice(0, 3));
      const digits = parts.map((part) => part.toString(16).padStart(2, "0")).join("");
      swatch.parentElement.querySelector("small").textContent = `#${digits.toUpperCase()}`;
    }
  }
  name();
  // Safari starts a script before the styles are there, so it reads them again when everything has arrived.
  addEventListener("load", name);
  new MutationObserver(name).observe(sample, {
    attributeFilter: ["data-jsy-appearance", "data-jsy-theme"],
  });
  for (const query of ["(prefers-color-scheme: dark)", "(forced-colors: active)"])
    matchMedia(query).addEventListener("change", name);
})();
