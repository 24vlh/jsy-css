// The example owns the list, divider and selection behaviour.
for (const workspace of document.querySelectorAll(
  "#sample .jsy-workspace:has(.jsy-workspace__divider)",
)) {
  const divider = workspace.querySelector(".jsy-workspace__divider");
  const list = workspace.querySelector(".jsy-workspace__list");
  const detail = workspace.querySelector(".jsy-workspace__detail");
  const search = list.querySelector('input[type="search"]');
  const sizing = list.querySelector(".jsy-workspace__sizing");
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

  search.form.addEventListener("reset", () => {
    current = items[0];
    requestAnimationFrame(filter);
  });
  filter();
  followRecord();
}
