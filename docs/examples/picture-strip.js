// One picture is large. The strip is one stop for the Tab key and the arrow keys move inside it.
(() => {
  const section = document.querySelector("[data-large]").closest("section");
  const large = section.querySelector("[data-large]");
  const strip = section.querySelector(".jsy-strip");
  const steps = section.querySelector("[data-steps]");
  const status = steps.querySelector("output");
  const items = [...strip.querySelectorAll("a")];
  let current = 0;

  function show(index, { focus = false } = {}) {
    current = Math.max(0, Math.min(items.length - 1, index));
    for (const [at, item] of items.entries()) {
      if (at === current) item.setAttribute("aria-current", "true");
      else item.removeAttribute("aria-current");
      item.tabIndex = at === current ? 0 : -1;
    }
    const item = items[current];
    const small = item.querySelector("img");
    large.src = item.href;
    large.alt = small.alt;
    status.textContent = `${current + 1} of ${items.length}`;
    steps.querySelector('[data-step="-1"]').disabled = current === 0;
    steps.querySelector('[data-step="1"]').disabled = current === items.length - 1;
    if (focus) item.focus({ preventScroll: true });
    // Move the strip alone. The page stays where the reader left it.
    const box = item.getBoundingClientRect();
    const frame = strip.getBoundingClientRect();
    strip.scrollBy({
      left: box.left + box.width / 2 - frame.left - frame.width / 2,
      top: box.top + box.height / 2 - frame.top - frame.height / 2,
    });
  }

  strip.addEventListener("click", (event) => {
    const index = items.indexOf(event.target.closest("a"));
    if (index < 0 || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    show(index);
  });
  strip.addEventListener("keydown", (event) => {
    const forward = getComputedStyle(strip).direction === "rtl" ? "ArrowLeft" : "ArrowRight";
    const back = forward === "ArrowLeft" ? "ArrowRight" : "ArrowLeft";
    const target = {
      [forward]: current + 1,
      ArrowDown: current + 1,
      [back]: current - 1,
      ArrowUp: current - 1,
      Home: 0,
      End: items.length - 1,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    show(target, { focus: true });
  });
  steps.addEventListener("click", ({ target }) => {
    const button = target.closest("[data-step]");
    if (!button) return;
    show(current + Number(button.dataset.step));
    // A button that reached the end gives the focus to its neighbour.
    if (button.disabled) steps.querySelector("[data-step]:enabled").focus();
  });
  steps.hidden = false;
  show(0);
})();
