// Share keyboard, pointer and stacking behaviour between the two split views.
for (const divider of document.querySelectorAll("#sample .jsy-workspace__divider")) {
  const panes = divider.parentElement;
  const list = panes.querySelector(".jsy-workspace__list");
  const sizing = list.querySelector(".jsy-workspace__sizing");
  const slider = sizing.querySelector("input");
  const min = Number(slider.min);
  const max = Number(slider.max);
  const initial = Number(slider.defaultValue);
  let width = initial;
  let drag;
  function setWidth(value) {
    width = Math.min(max, Math.max(min, Math.round(value)));
    slider.value = String(width);
    slider.setAttribute("aria-valuetext", `${width}%`);
    sizing.querySelector("span").textContent = `${width}%`;
    panes.style.setProperty("--jsy-workspace-list", `${width}%`);
    divider.setAttribute("aria-valuenow", String(width));
    divider.setAttribute("aria-valuetext", `${width}% list width`);
  }
  divider.setAttribute("role", "separator");
  divider.setAttribute("aria-label", divider.dataset.label ?? "Environment list width");
  divider.setAttribute("aria-orientation", "vertical");
  divider.setAttribute("aria-controls", list.id);
  divider.setAttribute("aria-valuemin", String(min));
  divider.setAttribute("aria-valuemax", String(max));
  divider.tabIndex = 0;
  slider.addEventListener("input", () => setWidth(slider.valueAsNumber));
  // When stacking hides the focused sizing control, return to the selected record.
  for (const control of [slider, divider]) {
    control.addEventListener("blur", (event) => {
      const current = list.querySelector('[aria-current="true"]');
      if (
        !event.relatedTarget &&
        !control.getClientRects().length &&
        current?.getClientRects().length
      )
        current.focus();
    });
  }
  divider.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Escape" && drag) {
      setWidth(drag.width);
      divider.releasePointerCapture(drag.id);
      drag = undefined;
      return;
    }
    const step = divider.matches(":dir(rtl)") ? -2 : 2;
    const values = {
      Home: min,
      End: max,
      ArrowLeft: width - step,
      ArrowRight: width + step,
      Enter: initial,
    };
    if (!Object.hasOwn(values, event.key)) return;
    event.preventDefault();
    setWidth(values[event.key]);
  });
  divider.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0 || drag) return;
    event.preventDefault();
    divider.focus({ preventScroll: true });
    divider.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, width };
  });
  divider.addEventListener("pointermove", (event) => {
    if (event.pointerId !== drag?.id || !panes.clientWidth) return;
    const change = ((event.clientX - drag.x) * 100) / panes.clientWidth;
    setWidth(drag.width + (divider.matches(":dir(rtl)") ? -change : change));
  });
  function finish(event) {
    if (event.pointerId !== drag?.id) return;
    if (event.type === "pointercancel") setWidth(drag.width);
    drag = undefined;
  }
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
    divider.addEventListener(name, finish);
  divider.addEventListener("dblclick", () => setWidth(initial));

  list.querySelector("form")?.addEventListener("reset", () => setWidth(initial));
  setWidth(initial);
}
