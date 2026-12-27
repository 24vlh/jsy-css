// The example owns the list and the selection behaviour.
for (const layout of document.querySelectorAll(".jsy-panel-layout:has(#environment-list)")) {
  const list = layout.querySelector(".jsy-panel-layout__list");
  const detail = layout.querySelector(".jsy-panel-layout__detail");
  const search = list.querySelector('input[type="search"]');
  const row = (item) => item.closest("li");
  const items = Array.from(list.querySelectorAll(".jsy-collection__item"));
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
    detail.hidden = !item;
    const count = items.filter((link) => !row(link).hidden).length;
    live.textContent = item
      ? `${count} ${count === 1 ? "result" : "results"}. Showing ${item.firstElementChild.textContent}.`
      : "No results.";
  }
  for (const [index, link] of items.entries()) {
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, "", link.hash);
      show(link);
      detail.scrollTop = 0;
      // The details follow the list in a narrow space. Beside it they can stand lower too, because they stay in view.
      if (detail.offsetTop >= list.offsetTop + list.offsetHeight) {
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
      row(item).hidden = !item.firstElementChild.textContent.toLowerCase().includes(query);
    show(current && !row(current).hidden ? current : items.find((item) => !row(item).hidden));
  }
  search.form.addEventListener("submit", (event) => event.preventDefault());
  function followRecord() {
    const index = items.findIndex((link) => link.hash === location.hash);
    if (index === -1) return;
    current = items[index];
    if (row(current).hidden) search.value = "";
    filter();
    regions[index].focus();
  }
  window.addEventListener("hashchange", followRecord);
  search.addEventListener("input", filter);
  search.form.hidden = false;

  search.form.addEventListener("reset", () => {
    current = items[0];
    requestAnimationFrame(filter);
  });
  filter();
  followRecord();
}
