// A reader gives the list or the details more room: by dragging, with the arrow keys, or with one press for the
// next width. The page keeps the choice. The smallest, the largest and the usual width stand in the HTML.
// A slider with the same list in aria-controls shows the width as a number and sets it one step at a time.
// A divider is hidden until it works, so a page that loads this twice starts each one once.
for (const divider of document.querySelectorAll(".jsy-panel-layout__divider[hidden]")) {
  const panes = divider.parentElement;
  const [min, max, usual] = ["min", "max", "now"].map((name) =>
    Number(divider.getAttribute(`aria-value${name}`)),
  );
  const widths = [min, usual, Math.round((usual + max) / 2), max];
  const key = `list-width:${divider.getAttribute("aria-controls")}`;
  const slider = document.querySelector(
    `.jsy-panel-layout__share > input[aria-controls="${divider.getAttribute("aria-controls")}"]`,
  );
  const share = slider?.parentElement;
  const isLost = focusPlace(divider, ...(share ? [share] : []));
  let width = usual;
  let drag;

  function show(value) {
    width = Math.min(max, Math.max(min, Math.round(value)));
    panes.style.setProperty("--jsy-list-width", `${width}%`);
    divider.setAttribute("aria-valuenow", String(width));
    divider.setAttribute("aria-valuetext", `${width} percent`);
    if (!share) return;
    slider.value = String(width);
    slider.setAttribute("aria-valuetext", `${width} percent`);
    share.querySelector("[data-share]").textContent = `${width}%`;
  }
  function choose(value) {
    show(value);
    try {
      localStorage.setItem(key, String(width));
    } catch {
      // Without storage the width lasts as long as the page.
    }
  }
  function kept() {
    try {
      return Number(localStorage.getItem(key)) || usual;
    } catch {
      return usual;
    }
  }

  divider.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Escape" && drag) {
      // This Escape takes the drag back. A dialog around the list stays open.
      event.preventDefault();
      show(drag.width);
      divider.releasePointerCapture(drag.id);
      return;
    }
    const step = divider.matches(":dir(rtl)") ? -2 : 2;
    const values = {
      Home: min,
      End: max,
      ArrowLeft: width - step,
      ArrowRight: width + step,
      Enter: usual,
    };
    if (!Object.hasOwn(values, event.key)) return;
    event.preventDefault();
    choose(values[event.key]);
  });
  divider.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    // The words beside the divider stay unmarked.
    event.preventDefault();
    divider.focus({ preventScroll: true });
    divider.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, width, moved: false };
  });
  divider.addEventListener("pointermove", (event) => {
    if (event.pointerId !== drag?.id) return;
    const way = divider.matches(":dir(rtl)") ? drag.x - event.clientX : event.clientX - drag.x;
    if (Math.hypot(way, event.clientY - drag.y) > 3) drag.moved = true;
    if (drag.moved) show(drag.width + (way * 100) / panes.clientWidth);
  });
  divider.addEventListener("pointerup", (event) => {
    if (event.pointerId !== drag?.id) return;
    const next = widths.find((one) => one > width) ?? min;
    choose(drag.moved ? width : next);
    drag = undefined;
  });
  // The system took the pointer away, or Escape gave it back.
  divider.addEventListener("lostpointercapture", () => {
    if (drag) show(drag.width);
    drag = undefined;
  });
  divider.addEventListener("dblclick", () => choose(usual));
  if (share) {
    slider.min = String(min);
    slider.max = String(max);
    slider.addEventListener("input", () => show(slider.valueAsNumber));
    slider.addEventListener("change", () => choose(slider.valueAsNumber));
    share.querySelector("button").addEventListener("click", () => choose(usual));
    share.hidden = false;
  }

  // In a narrow space the details follow the list and there is nothing to divide. The focus goes to the open
  // record, or to the first one while none is open.
  const open = ":is(a, button)[aria-current]:not([aria-current='false'])";
  new ResizeObserver(() => {
    if (isLost()) (panes.querySelector(open) ?? panes.querySelector("a, button"))?.focus();
  }).observe(panes);

  show(kept());
  divider.hidden = false;
}
