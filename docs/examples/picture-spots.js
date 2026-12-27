// Two numbers at one place would cover each other. Each one moves until it stands beside the others.
function apart(picture) {
  const placed = [];
  for (const number of picture.querySelectorAll(":scope > .jsy-spot--number")) {
    // Near the right edge the free side is on the left.
    const way = Number(number.style.getPropertyValue("--jsy-spot-x")) > 50 ? -1 : 1;
    let box;
    for (let step = 0; step < 8; step++) {
      number.style.setProperty("--jsy-spot-shift", step * way);
      box = number.getBoundingClientRect();
      const covers = placed.some(
        (other) =>
          Math.abs(other.x - box.x) < box.width - 1 && Math.abs(other.y - box.y) < box.height - 1,
      );
      if (!covers) break;
    }
    placed.push(box);
  }
}

for (const picture of document.querySelectorAll("[data-numbered] .jsy-spots__picture"))
  new ResizeObserver(() => apart(picture)).observe(picture);
