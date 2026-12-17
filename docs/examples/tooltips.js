// Keep the description inline on touch-only devices and without popover support.
(() => {
  if (!("showPopover" in HTMLElement.prototype) || !matchMedia("(any-hover: hover)").matches)
    return;
  let current;
  function hide() {
    if (!current) return;
    current.hint.hidePopover();
    current = null;
  }
  function place() {
    if (!current) return;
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
  for (const hint of document.querySelectorAll(":is(#sample, [data-hints]) .jsy-tooltip")) {
    const trigger = hint.previousElementSibling;
    hint.popover = "manual";
    let closing;
    function open() {
      clearTimeout(closing);
      if (current?.hint === hint) return;
      hide();
      current = { trigger, hint };
      hint.showPopover();
      place();
    }
    function leave() {
      clearTimeout(closing);
      closing = setTimeout(() => {
        if (current?.hint === hint && !trigger.matches(":focus, :hover") && !hint.matches(":hover"))
          hide();
      }, 150);
    }
    trigger.addEventListener("focus", open);
    trigger.addEventListener("pointerenter", open);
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
    }
  });
  window.addEventListener("resize", place);
  window.addEventListener("scroll", place, true);
})();
