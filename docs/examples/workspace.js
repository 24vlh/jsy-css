// The example owns the list, divider and selection behaviour.
for (const workspace of document.querySelectorAll(
  "#sample .jsy-workspace:has(.jsy-workspace__divider)",
)) {
  const panes = workspace.querySelector(".jsy-workspace__panes");
  const divider = workspace.querySelector(".jsy-workspace__divider");
  const list = workspace.querySelector(".jsy-workspace__list");
  const detail = workspace.querySelector(".jsy-workspace__detail");
  const search = list.querySelector('input[type="search"]');
  const sizing = list.querySelector(".jsy-workspace__sizing");
  const slider = sizing.querySelector("input");
  const items = Array.from(list.querySelectorAll(".jsy-workspace__item"));
  const regions = items.map((item) => document.getElementById(item.hash.slice(1)));
  const live = list.querySelector("output");
  let current = items[0];

  function show(item) {
    current = item;
    for (const [index, link] of items.entries()) {
      if (link === item) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
      regions[index].hidden = link !== item;
    }
    list.querySelector("p").hidden = Boolean(item);
    sizing.hidden = divider.hidden = detail.hidden = !item;
    const count = items.filter((link) => !link.hidden).length;
    live.textContent = item
      ? `${count} ${count === 1 ? "result" : "results"}. Showing ${item.querySelector("strong").textContent}.`
      : "No results.";
  }
  for (const [index, link] of items.entries()) {
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, "", link.hash);
      show(link);
      if (!divider.getClientRects().length) {
        regions[index].focus({ preventScroll: true });
        detail.scrollIntoView({ block: "start" });
      }
    });
    regions[index]
      .querySelector('a[href="#environment-list"]')
      .addEventListener("click", (event) => {
        event.preventDefault();
        current.focus();
      });
  }
  function filter() {
    const query = search.value.trim().toLowerCase();
    for (const item of items)
      item.hidden = !item.querySelector("strong").textContent.toLowerCase().includes(query);
    show(current && !current.hidden ? current : items.find((item) => !item.hidden));
  }
  search.form.addEventListener("submit", (event) => event.preventDefault());
  function followRecord() {
    const index = items.findIndex((link) => link.hash === location.hash);
    if (index === -1) return;
    current = items[index];
    if (current.hidden) search.value = "";
    filter();
    regions[index].focus();
  }
  window.addEventListener("hashchange", followRecord);
  search.addEventListener("input", filter);
  search.form.hidden = false;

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
  divider.setAttribute("aria-label", "Environment list width");
  divider.setAttribute("aria-orientation", "vertical");
  divider.setAttribute("aria-controls", list.id);
  divider.setAttribute("aria-valuemin", String(min));
  divider.setAttribute("aria-valuemax", String(max));
  divider.tabIndex = 0;
  slider.addEventListener("input", () => setWidth(slider.valueAsNumber));
  // When stacking hides the focused sizing control, return to the selected record.
  for (const control of [slider, divider]) {
    control.addEventListener("blur", (event) => {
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
  search.form.addEventListener("reset", () => {
    current = items[0];
    setWidth(initial);
    requestAnimationFrame(filter);
  });
  setWidth(initial);
  filter();
  followRecord();
}
