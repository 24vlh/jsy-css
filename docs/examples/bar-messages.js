// Messages stand above the bars at the lower edge of the window. This says how high the bars reach.
function followBars() {
  const root = document.documentElement;
  const bars = document.querySelectorAll(
    ".jsy-selection__bar, .jsy-toolbar--sticky-end, .jsy-navigation--bottom, .jsy-consent",
  );
  let frame = 0;
  function measure() {
    frame = 0;
    let height = 0;
    for (const bar of bars) {
      const { top, bottom } = bar.getBoundingClientRect();
      // A bar that rests higher up, at the end of its list, leaves the lower half to the messages.
      if (top < innerHeight && bottom > innerHeight / 2)
        height = Math.max(height, innerHeight - top);
    }
    root.style.setProperty("--jsy-bars-height", `${Math.round(height)}px`);
  }
  const later = () => {
    if (!frame) frame = requestAnimationFrame(measure);
  };
  // A bar appears, takes another line or leaves.
  const sizes = new ResizeObserver(later);
  for (const bar of bars) {
    sizes.observe(bar);
    bar.addEventListener("transitionend", later);
  }
  addEventListener("scroll", later, { passive: true, capture: true });
  addEventListener("resize", later);
  measure();
}
followBars();

for (const form of document.querySelectorAll("[data-bar-messages]")) {
  const region = form.parentElement.querySelector(".jsy-toast-region");
  const [message] = region.querySelectorAll(".jsy-notice");
  const report = form.querySelector("[data-report]");
  report.hidden = false;
  report.addEventListener("click", () => {
    message.hidden = false;
    const [title, detail] = message.querySelectorAll(".jsy-notice__title, .jsy-notice__message");
    region.querySelector("[data-said]").textContent = `${title.textContent}. ${detail.textContent}`;
  });
  region.querySelector("[data-dismiss]").addEventListener("click", () => {
    message.hidden = true;
    report.focus();
  });
  form.addEventListener("submit", (event) => event.preventDefault());
}
