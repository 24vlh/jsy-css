// Shared by the reference pages and full examples. Standalone samples use preview.js alone.
(() => {
  const header = document.querySelector(".masthead");
  const form = header.querySelector("#options");
  const display = header.querySelector(".guide-display");
  function syncForm() {
    for (const field of Object.keys(options)) {
      form.elements.namedItem(field).value = preview.getAttribute(`data-jsy-${field}`);
    }
    const { jsyAppearance, jsyTheme, jsyDensity, jsyScale } = preview.dataset;
    display.querySelector("span").textContent = [
      jsyAppearance,
      jsyTheme,
      jsyDensity,
      `${jsyScale}%`,
    ].join(" · ");
  }
  function apply() {
    const params = new URLSearchParams(new FormData(form));
    renderPreview(params);
    const url = new URL(location.href);
    url.search = params.toString();
    history.replaceState(history.state, "", url);
    syncForm();
    form.dispatchEvent(new Event("previewchange"));
  }
  form.addEventListener("change", apply);

  // The native reset event fires before the fields return to their defaults.
  // Read them after reset() returns, in the same turn as the sample reset.
  header.querySelector(".guide-reset").addEventListener("click", () => {
    form.reset();
    apply();
  });
  window.addEventListener("pageshow", syncForm);
  syncForm();
  for (const el of header.querySelectorAll("[data-enhance]")) el.hidden = false;

  function expandSettings(open) {
    display.setAttribute("aria-expanded", String(open));
  }
  display.addEventListener("click", () =>
    expandSettings(display.getAttribute("aria-expanded") !== "true"),
  );
  function dismissSettings(event) {
    if (!form.contains(event.target) && !display.contains(event.target)) expandSettings(false);
  }
  document.addEventListener("focusin", dismissSettings);
  document.addEventListener("pointerdown", dismissSettings);
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || display.getAttribute("aria-expanded") !== "true") return;
    event.preventDefault();
    expandSettings(false);
    display.focus();
  });

  // Include wrapped labels and browser text zoom in fragment and focus positioning.
  function measureHeader() {
    const height = Math.ceil(header.getBoundingClientRect().height);
    document.documentElement.style.setProperty("--guide-height", `${height}px`);
    if (!display.offsetHeight) expandSettings(false);
  }
  measureHeader();
  new ResizeObserver(measureHeader).observe(header);
})();
