// Enhance a scrollable list. The browser handles swipes, wheel input and link focus.
for (const carousel of document.querySelectorAll(".jsy-carousel")) {
  const track = carousel.querySelector(".jsy-carousel__track");
  const controls = carousel.querySelector(".jsy-carousel__controls");
  if (!controls) continue;
  const previous = controls.querySelector("[data-previous]");
  const next = controls.querySelector("[data-next]");
  const count = controls.querySelector("output");
  // The track leaves room for the focus ring, so a card starts a few pixels inside.
  const tolerance = 6;

  // Measure from the logical start, including between snap points during a swipe.
  function position() {
    const rtl = track.matches(":dir(rtl)");
    const viewport = track.getBoundingClientRect();
    const cards = [];
    for (const item of track.children) {
      const rect = item.getBoundingClientRect();
      if (!rect.width) continue;
      const start = rtl ? viewport.right - rect.right : rect.left - viewport.left;
      cards.push({ start, end: start + rect.width });
    }
    return { rtl, cards, width: viewport.width };
  }

  function update() {
    const { cards, width } = position();
    const back = cards.length && cards[0].start < -tolerance;
    const forward = cards.length && cards.at(-1).end > width + tolerance;
    if (!back && !forward && controls.contains(document.activeElement))
      track.focus({ preventScroll: true });
    controls.hidden = !back && !forward;
    if (controls.hidden) return;
    previous.setAttribute("aria-disabled", String(!back));
    next.setAttribute("aria-disabled", String(!forward));
    const first = cards.findIndex((item) => item.end > tolerance);
    const last = cards.findLastIndex((item) => item.start < width - tolerance);
    const range = first === last ? String(first + 1) : `${first + 1}–${last + 1}`;
    const text = `${range} of ${cards.length}`;
    if (count.textContent !== text) count.textContent = text;
  }

  function move(direction) {
    const { cards, rtl, width } = position();
    if (!cards.length || (direction > 0 && cards.at(-1).end <= width + tolerance)) return;
    const target =
      direction > 0
        ? cards.find((card) => card.start > tolerance)
        : cards.findLast((card) => card.start < -tolerance);
    if (target) track.scrollBy({ left: rtl ? -target.start : target.start, behavior: "instant" });
  }

  previous.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  track.addEventListener("keydown", (event) => {
    if (event.target !== track || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    const right = track.matches(":dir(rtl)") ? -1 : 1;
    switch (event.key) {
      case "ArrowLeft":
        move(-right);
        break;
      case "ArrowRight":
        move(right);
        break;
      case "Home":
        track.scrollLeft = 0;
        break;
      case "End":
        track.scrollLeft = right * track.scrollWidth;
        break;
      default:
        return;
    }
    event.preventDefault();
  });
  track.addEventListener("scroll", update);
  const resize = new ResizeObserver(update);
  function observe() {
    resize.disconnect();
    resize.observe(track);
    for (const card of track.children) resize.observe(card);
    update();
  }
  new MutationObserver(observe).observe(track, { childList: true });
  observe();
}
