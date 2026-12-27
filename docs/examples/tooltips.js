// Keep the description inline on touch-only devices and without popover support.
(() => {
  if (!("showPopover" in HTMLElement.prototype) || !matchMedia("(any-hover: hover)").matches)
    return;
  // The stylesheet places the hint at its anchor. An older browser needs the arithmetic below.
  const anchored =
    CSS.supports("position-area: block-start") &&
    CSS.supports("position-try-fallbacks: flip-block");
  let current;
  let opening;
  let closed = 0;
  function hide() {
    clearTimeout(opening);
    if (!current) return;
    current.hint.hidePopover();
    current = null;
    closed = performance.now();
  }
  function place() {
    if (!current || anchored) return;
    const { trigger, hint } = current;
    const rect = trigger.getBoundingClientRect();
    const width = document.documentElement.clientWidth;
    const height = document.documentElement.clientHeight;
    if (rect.bottom <= 0 || rect.top >= height || rect.right <= 0 || rect.left >= width) {
      hide();
      return;
    }
    const edge = 12;
    const gap = 6;
    const left = rect.left + (rect.width - hint.offsetWidth) / 2;
    const above = rect.top - hint.offsetHeight - gap;
    const top = above >= edge ? above : rect.bottom + gap;
    hint.style.left = `${Math.max(edge, Math.min(left, width - hint.offsetWidth - edge))}px`;
    hint.style.top = `${Math.max(edge, Math.min(top, height - hint.offsetHeight - edge))}px`;
  }
  const hints = document.querySelectorAll(".jsy-tooltip");
  for (const [index, hint] of hints.entries()) {
    const trigger = hint.previousElementSibling;
    hint.popover = "manual";
    if (anchored) {
      trigger.style.anchorName = `--hint-${index}`;
      hint.style.positionAnchor = `--hint-${index}`;
    }
    let closing;
    function open() {
      clearTimeout(closing);
      clearTimeout(opening);
      if (current?.hint === hint) return;
      hide();
      current = { trigger, hint };
      hint.showPopover();
      place();
    }
    // A pointer that only passes by opens nothing. From one hint to the next there is no wait.
    function point() {
      clearTimeout(closing);
      clearTimeout(opening);
      if (current || performance.now() - closed < 300) open();
      else opening = setTimeout(open, 400);
    }
    function leave() {
      clearTimeout(opening);
      clearTimeout(closing);
      closing = setTimeout(() => {
        if (
          current?.hint === hint &&
          !trigger.matches(":focus-visible, :hover") &&
          !hint.matches(":hover")
        )
          hide();
      }, 150);
    }
    trigger.addEventListener("focus", () => {
      if (trigger.matches(":focus-visible")) open();
    });
    trigger.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "touch") point();
    });
    trigger.addEventListener("pointerleave", leave);
    trigger.addEventListener("blur", leave);
    trigger.addEventListener("click", hide);
    hint.addEventListener("pointerenter", () => clearTimeout(closing));
    hint.addEventListener("pointerleave", leave);
  }
  document.addEventListener("keydown", (event) => {
    if (current && event.key === "Escape") {
      event.preventDefault();
      hide();
      closed = 0;
    }
  });
  window.addEventListener("resize", place);
  window.addEventListener("scroll", place, true);
})();
