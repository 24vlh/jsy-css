// Filter and order existing HTML. A layout change keeps the same records and controls.
for (const directory of document.querySelectorAll("[data-directory]")) {
  const form = directory.querySelector("form");
  const search = form.querySelector("input");
  const category = form.querySelector("[data-category-filter]");
  const order = form.querySelector("[data-order]");
  const display = directory.querySelector("[data-display]");
  const count = display.querySelector("output");
  const empty = directory.querySelector("[data-no-match]");
  const list = directory.querySelector(".jsy-directory__list");
  const items = Array.from(list.children, (element) => {
    const card = element.querySelector(".jsy-card");
    const name = card.querySelector(".jsy-card__title").textContent;
    const description = card.querySelector("[data-description]").textContent;
    return {
      card,
      element,
      name,
      text: `${name} ${description}`.toLowerCase().replace(/\s+/g, " "),
    };
  });

  function filter() {
    const query = search.value.toLowerCase().trim().replace(/\s+/g, " ");
    let shown = 0;
    for (const { element, text } of items) {
      element.hidden =
        Boolean(category.value && element.dataset.category !== category.value) ||
        !text.includes(query);
      if (!element.hidden) shown++;
    }
    empty.hidden = shown > 0;
    list.hidden = !shown;
    count.textContent = `${shown} of ${items.length} shown`;
  }

  function sort() {
    const sorted = order.value
      ? items.toSorted(
          (a, b) => a.name.localeCompare(b.name, "en") * (order.value === "az" ? 1 : -1),
        )
      : items;
    // An entry that moves loses the focus and stops being the target of the address.
    if (sorted.some((item, place) => list.children[place] !== item.element))
      list.replaceChildren(...sorted.map((item) => item.element));
  }

  function layout(rows) {
    list.classList.toggle("jsy-directory__list--rows", rows);
    for (const { card } of items) card.classList.toggle("jsy-card--horizontal", rows);
    for (const button of display.querySelectorAll("[data-layout]")) {
      button.setAttribute("aria-pressed", String((button.dataset.layout === "rows") === rows));
    }
  }

  for (const button of display.querySelectorAll("[data-layout]"))
    button.addEventListener("click", () => layout(button.dataset.layout === "rows"));
  form.addEventListener("submit", (event) => event.preventDefault());
  search.addEventListener("input", filter);
  category.addEventListener("change", filter);
  order.addEventListener("change", sort);
  form.addEventListener("reset", () =>
    requestAnimationFrame(() => {
      filter();
      sort();
    }),
  );

  // A direct link to a plot should still work after narrowing the gallery.
  function revealTarget() {
    const entry = items.find((item) => item.card.id && location.hash === `#${item.card.id}`);
    if (!entry?.element.hidden) return;
    search.value = category.value = "";
    filter();
    entry.card.focus();
    entry.card.scrollIntoView({ block: "nearest" });
  }
  window.addEventListener("hashchange", revealTarget);
  filter();
  sort();
  form.hidden = display.hidden = false;
  revealTarget();
}
