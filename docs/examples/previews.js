// A card shows its preview while somebody rests on it. Nothing loads before that.
(() => {
  const quiet = matchMedia("(prefers-reduced-motion: reduce)");
  // Only one preview runs at a time.
  let current;

  for (const card of document.querySelectorAll("[data-preview]")) {
    const clip = card.querySelector(".jsy-preview__clip");
    const button = card.querySelector(".jsy-preview__button");
    let resting;

    function stop() {
      clearTimeout(resting);
      if (current === stop) current = null;
      delete card.dataset.jsyState;
      button.setAttribute("aria-pressed", "false");
      clip.pause?.();
    }
    async function start() {
      if (current !== stop) current?.();
      current = stop;
      button.setAttribute("aria-pressed", "true");
      clip.hidden = false;
      if (!clip.src) clip.src = clip.dataset.src;
      try {
        // The first picture stays until the preview is really there.
        if (clip.play) {
          clip.currentTime = 0;
          await clip.play();
        } else await clip.decode();
        if (current === stop) card.dataset.jsyState = "shown";
      } catch {
        // Leaving early or a missing file. The first picture never went away.
        if (current === stop) stop();
      }
    }
    // Crossing a card on the way to another one starts nothing.
    function rest() {
      clearTimeout(resting);
      if (quiet.matches || card.closest('[data-jsy-motion="reduce"]')) return;
      resting = setTimeout(start, 250);
    }
    card.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") rest();
    });
    card.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "mouse" && !card.contains(document.activeElement)) stop();
    });
    card.addEventListener("focusin", ({ target }) => {
      if (target !== button && target.matches(":focus-visible")) rest();
    });
    card.addEventListener("focusout", ({ relatedTarget }) => {
      if (!card.contains(relatedTarget) && !card.matches(":hover")) stop();
    });
    card.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || current !== stop) return;
      event.preventDefault();
      stop();
    });
    button.addEventListener("click", () => {
      if (current === stop) stop();
      else start();
    });
    button.hidden = false;
    // A preview that scrolls out of view stops.
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && current === stop) stop();
    }).observe(card);
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) current?.();
  });
})();
