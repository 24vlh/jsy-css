// The strip is one stop for the Tab key. The arrow keys move between its days.
for (const strip of document.querySelectorAll(".jsy-days")) {
  const days = [...strip.children];
  const enter = (day) => {
    for (const other of days) other.tabIndex = other === day ? 0 : -1;
  };
  strip.addEventListener("focusin", (event) => enter(event.target));
  strip.addEventListener("keydown", (event) => {
    const at = days.indexOf(event.target);
    const forward = getComputedStyle(strip).direction === "rtl" ? -1 : 1;
    const moves = {
      ArrowRight: at + forward,
      ArrowLeft: at - forward,
      Home: 0,
      End: days.length - 1,
    };
    if (!Object.hasOwn(moves, event.key)) return;
    event.preventDefault();
    days[moves[event.key]]?.focus();
  });
  enter(days.at(-1));
}
