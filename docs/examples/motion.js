// Try each movement of the guide page. The styles move the parts, the script only changes the page.
(() => {
  // Without support, or with reduced motion, the change simply happens.
  const quiet = matchMedia("(prefers-reduced-motion: reduce)");
  function change(update, type) {
    if (!document.startViewTransition || quiet.matches) {
      update();
      return;
    }
    const transition = document.startViewTransition(update);
    if (type) transition.types?.add(type);
    // A second press ends the first movement early. That is no error.
    transition.ready.catch(() => {});
  }

  // Build a list again: new elements arrive one after the other.
  for (const button of document.querySelectorAll("[data-replay]")) {
    const list = document.getElementById(button.dataset.replay);
    button.addEventListener("click", () => list.replaceChildren(...list.cloneNode(true).children));
    button.hidden = false;
  }

  for (const sample of document.querySelectorAll("[data-motion]")) {
    const note = sample.querySelector("#motion-note");
    const toggle = sample.querySelector("[data-toggle-note]");
    toggle.addEventListener("click", () => {
      note.hidden = !note.hidden;
      toggle.textContent = note.hidden ? "Bring the note back" : "Take the note away";
    });
    toggle.hidden = false;

    // The card and the open page show the same picture under the same name. Only one is visible.
    const grow = sample.querySelector("[data-grow]");
    const cards = grow.querySelector("[data-cards]");
    for (const link of grow.querySelectorAll("[data-open]")) {
      const page = document.getElementById(link.dataset.open);
      link.addEventListener("click", (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        change(() => {
          cards.hidden = true;
          page.hidden = false;
          page.querySelector("h4").focus({ preventScroll: true });
        });
      });
      page.querySelector("[data-back]").addEventListener("click", () => {
        change(() => {
          page.hidden = true;
          cards.hidden = false;
          link.focus({ preventScroll: true });
        });
      });
    }

    const steps = sample.querySelector("[data-steps]");
    const pages = Array.from(steps.querySelectorAll("[data-pages] > li"));
    const controls = steps.querySelector("[data-controls]");
    let at = 0;
    function show() {
      for (const [index, page] of pages.entries()) page.hidden = index !== at;
      controls.querySelector("output").textContent = `Page ${at + 1} of ${pages.length}`;
      for (const button of controls.querySelectorAll("button")) {
        const next = at + Number(button.dataset.step);
        button.setAttribute("aria-disabled", String(next < 0 || next >= pages.length));
      }
    }
    controls.addEventListener("click", ({ target }) => {
      const step = Number(target.closest("[data-step]")?.dataset.step);
      if (!step || !pages[at + step]) return;
      at += step;
      change(show, step > 0 ? "forward" : "back");
    });
    show();
    controls.hidden = false;
  }
})();
