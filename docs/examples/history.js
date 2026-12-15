// Filtering never changes the underlying records or sends a query.
for (const form of document.querySelectorAll("form[data-history]")) {
  const list = document.getElementById(form.dataset.history);
  const search = form.querySelector("input");
  const source = form.querySelector("[data-source]");
  const windowSize = form.querySelector("[data-window]");
  const output = form.querySelector("output");
  const empty = document.getElementById(form.dataset.empty);
  function filter() {
    const term = search.value.trim().toLowerCase();
    let count = 0;
    for (const entry of list.children) {
      const match = entry.textContent.toLowerCase().includes(term);
      const included = !source.value || source.value === entry.dataset.source;
      const recent = !windowSize?.value || Number(entry.dataset.age) <= Number(windowSize.value);
      entry.hidden = !(match && included && recent);
      if (!entry.hidden) count++;
    }
    const total = list.children.length;
    output.textContent =
      total && !count ? "No matches. Change or clear the filters." : `${count} of ${total} shown`;
    list.hidden = count === 0;
    empty.hidden = total !== 0;
    form.hidden = total === 0;
    list.scrollTop = 0;
  }
  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("input", filter);
  form.addEventListener("reset", () => requestAnimationFrame(filter));
  new MutationObserver(filter).observe(list, { childList: true, subtree: true });
  filter();
}
