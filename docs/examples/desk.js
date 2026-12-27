document.querySelectorAll("form[data-filter-form]").forEach((form) => {
  const find = (selector) => form.querySelector(selector);
  const { query, state, level, order, response } = form.elements;
  const rows = [...form.querySelectorAll("[data-station]")].sort((a, b) =>
    a.dataset.station.localeCompare(b.dataset.station, "en"),
  );
  const chips = find("[data-chips]");
  const message = find("[data-message]");
  const results = find("[data-results]");
  const range = find("[data-range]");
  const pagination = find("nav");
  const previous = find("[data-prev]");
  const next = find("[data-next]");
  const pageSize = 3;
  const defaults = { query: "", state: "", level: "", order: "name" };
  let applied = defaults;
  let matches = [];
  let page = 1;
  let request = 0;
  let failed;

  function selection() {
    const checked = rows.filter((row) => row.querySelector("input").checked);
    const hidden = checked.filter((row) => row.hidden).length;
    const names = checked.map((row) => row.dataset.station).join(", ");
    find("output").textContent = [
      `${checked.length} selected`,
      hidden && `${hidden} outside this page`,
      names,
    ]
      .filter(Boolean)
      .join(" · ");
    find("[data-none]").disabled = !checked.length;
  }

  function show(number, focus = false) {
    const pages = Math.ceil(matches.length / pageSize);
    page = Math.max(1, Math.min(number, pages));
    const start = (page - 1) * pageSize;
    const visible = matches.slice(start, start + pageSize);
    for (const row of rows) row.hidden = !visible.includes(row);
    range.textContent = matches.length
      ? matches.length === 1
        ? "1 station"
        : `${start + 1}–${start + visible.length} of ${matches.length} stations`
      : "No matches. Change or clear the filters.";
    find("[data-rows]").hidden = !matches.length;
    previous.disabled = page === 1;
    next.disabled = page >= pages;
    pagination.hidden = pages < 2;
    for (const button of pagination.querySelectorAll("[data-page]")) button.remove();
    for (let i = 1; i <= pages; i++) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "jsy-pagination__page";
      button.dataset.page = i;
      button.textContent = i;
      button.setAttribute("aria-label", `Page ${i}`);
      if (page === i) button.setAttribute("aria-current", "page");
      button.addEventListener("click", () => show(i, true));
      next.before(button);
    }
    selection();
    if (focus) range.focus();
  }

  function restore(criteria) {
    for (const [key, value] of Object.entries(criteria)) form.elements.namedItem(key).value = value;
  }

  function activeFilters() {
    chips.replaceChildren();
    for (const field of [query, state, level]) {
      const value = applied[field.name];
      if (!value) continue;
      const label =
        field === query
          ? `Name contains “${value}”`
          : field.querySelector(`[value="${value}"]`).textContent;
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "jsy-chip";
      chip.textContent = label;
      chip.setAttribute("aria-label", `Remove ${label}`);
      chip.addEventListener("click", () => {
        const criteria = { ...applied, [field.name]: "" };
        restore(criteria);
        search(criteria);
        field.focus();
      });
      chips.append(chip);
    }
    chips.hidden = !chips.childElementCount;
  }

  function apply(criteria) {
    applied = criteria;
    matches = rows.filter(({ dataset }) => {
      const height = Number(dataset.height);
      const band = height < 1.5 ? "low" : height < 2 ? "mid" : "high";
      return (
        dataset.station.toLowerCase().includes(criteria.query.toLowerCase()) &&
        (!criteria.state || dataset.status === criteria.state) &&
        (!criteria.level || band === criteria.level)
      );
    });
    if (criteria.order === "height") matches.sort((a, b) => b.dataset.height - a.dataset.height);
    for (const row of rows) row.toggleAttribute("data-excluded", !matches.includes(row));
    find("[data-rows]").append(...matches);
    activeFilters();
    show(1);
  }

  // Keep the last successful chips, rows and page together until a replacement is ready.
  async function search(criteria, mode = "") {
    const ticket = ++request;
    const retry = find("[data-retry]");
    const failure = find("[data-failure]");
    failed = null;
    failure.hidden = true;
    results.setAttribute("aria-busy", "true");
    message.hidden = false;
    message.textContent = "Searching. Previous results remain available.";
    if (mode === "slow") await new Promise((resolve) => setTimeout(resolve, 2000));
    if (ticket !== request) return;
    results.setAttribute("aria-busy", "false");
    if (mode === "fail") {
      failed = criteria;
      message.textContent = "Search interrupted. Showing the previous results and filters.";
      failure.hidden = false;
      retry.focus();
      return;
    }
    const restoreFocus = results.contains(document.activeElement);
    apply(criteria);
    message.hidden = true;
    message.textContent = "";
    if (restoreFocus) range.focus();
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    search(
      { query: query.value.trim(), state: state.value, level: level.value, order: order.value },
      response.value,
    );
    response.value = "";
  });
  find("[data-retry]").addEventListener("click", () => {
    restore(failed);
    search(failed);
    range.focus();
  });
  find("[data-restore]").addEventListener("click", () => {
    restore(applied);
    find("[data-failure]").hidden = true;
    message.hidden = true;
    message.textContent = "";
    failed = null;
    query.focus();
  });
  find("[data-clear]").addEventListener("click", () => {
    restore(defaults);
    search(defaults);
    query.focus();
  });
  previous.addEventListener("click", () => show(page - 1, true));
  next.addEventListener("click", () => show(page + 1, true));
  form.addEventListener("change", selection);
  find("[data-none]").addEventListener("click", () => {
    for (const row of rows) row.querySelector("input").checked = false;
    form.dispatchEvent(new Event("change", { bubbles: true }));
    query.focus();
  });
  form.addEventListener("reset", () => {
    request++;
    requestAnimationFrame(() => search(defaults));
  });
  apply(defaults);
  for (const node of form.querySelectorAll(
    "[data-filters], [data-test-search], [data-summary], [data-selection]",
  ))
    node.hidden = false;
});
