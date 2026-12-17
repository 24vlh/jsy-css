// Enhance each list separately. Without this script all sections remain readable.
for (const list of document.querySelectorAll(":is(#sample, [data-tabs]) .jsy-tabs__list")) {
  const tabs = Array.from(list.querySelectorAll('[role="tab"]'));
  const enabled = tabs.filter((tab) => !tab.disabled);
  const initial = enabled.find((tab) => tab.getAttribute("aria-selected") === "true");
  const manual = list.dataset.activation === "manual";
  const vertical = list.getAttribute("aria-orientation") === "vertical";
  let selected = initial;
  function setStop(current) {
    for (const tab of tabs) tab.tabIndex = tab === current ? 0 : -1;
  }
  function select(current) {
    selected = current;
    setStop(current);
    for (const tab of tabs) {
      const panel = document.getElementById(tab.getAttribute("aria-controls"));
      tab.setAttribute("aria-selected", String(tab === current));
      panel.hidden = tab !== current;
    }
  }
  for (const tab of tabs) {
    const panel = document.getElementById(tab.getAttribute("aria-controls"));
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    panel.tabIndex = 0;
    tab.addEventListener("click", () => select(tab));
    tab.addEventListener("focus", () => (manual ? setStop(tab) : select(tab)));
  }
  list.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const index = enabled.indexOf(event.target);
    if (index < 0) return;
    const rtl = list.matches(":dir(rtl)");
    const forward = vertical ? "ArrowDown" : rtl ? "ArrowLeft" : "ArrowRight";
    const backward = vertical ? "ArrowUp" : rtl ? "ArrowRight" : "ArrowLeft";
    let next;
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = enabled.length - 1;
    else if (event.key === forward) next = (index + 1) % enabled.length;
    else if (event.key === backward) next = (index + enabled.length - 1) % enabled.length;
    else return;
    event.preventDefault();
    enabled[next].focus();
  });
  list.addEventListener("focusout", (event) => {
    if (!list.contains(event.relatedTarget)) setStop(selected);
  });
  list.closest("form").addEventListener("reset", () => select(initial));
  select(initial);
  list.hidden = false;
}
