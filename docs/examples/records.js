// This example operates on a small, local table. The original rows are the data source.
(() => {
  const form = document.getElementById("station-browser");
  const search = form.querySelector('input[type="search"]');
  const filter = form.querySelector("select");
  const body = form.querySelector("tbody");
  const initial = Array.from(body.rows);
  let rows = initial;
  const pager = form.querySelector("nav");
  const previous = pager.querySelector("button");
  const next = pager.querySelector("button:last-child");
  const result = form.querySelector("output");
  const clear = form.querySelector("#clear-selection");
  const headers = form.querySelectorAll("th[data-sort]");
  const boxes = form.querySelectorAll("tbody .jsy-checkbox");
  const size = 3;
  let page = 1;
  let sorted;
  let descending = false;

  function changePage(number) {
    page = number;
    render();
  }

  function paginate(count) {
    const total = Math.ceil(count / size);
    pager.hidden = total < 2;
    previous.setAttribute("aria-disabled", String(page === 1));
    next.setAttribute("aria-disabled", String(page >= total));
    const numbers = pager.querySelectorAll(".jsy-pagination__page");
    if (numbers.length !== total) {
      for (const number of numbers) number.remove();
      for (let n = 1; n <= total; n++) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "jsy-pagination__page";
        button.textContent = String(n);
        button.setAttribute("aria-label", `Page ${n}`);
        button.addEventListener("click", () => changePage(n));
        pager.insertBefore(button, next);
      }
    }
    for (const button of pager.querySelectorAll(".jsy-pagination__page")) {
      if (Number(button.textContent) === page) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    }
  }

  function render() {
    const query = search.value.trim().toLowerCase();
    const matches = rows.filter(
      (row) =>
        (!filter.value || row.dataset.status === filter.value) &&
        row.cells[0].textContent.toLowerCase().includes(query),
    );
    const start = (page - 1) * size;
    const visible = matches.slice(start, start + size);
    for (const row of rows) row.hidden = !visible.includes(row);
    const count = matches.length;
    const selected = Array.from(boxes).filter((box) => box.checked).length;
    const range = count ? `${start + 1}–${start + visible.length} of ${count}` : "No matches";
    result.textContent = `${range} · ${selected} selected overall`;
    clear.disabled = selected === 0;
    form.querySelector("#no-stations").hidden = count !== 0;
    form.querySelector(".jsy-table-scroll").hidden = count === 0;
    paginate(count);
  }

  function order() {
    const direction = descending ? "descending" : "ascending";
    for (const header of headers) {
      if (header === sorted) header.setAttribute("aria-sort", direction);
      else header.removeAttribute("aria-sort");
      header.querySelector("span").textContent = header === sorted ? (descending ? "↓" : "↑") : "↕";
    }
    if (!sorted) rows = initial;
    else {
      const value = (row) => row.cells[sorted.cellIndex].textContent.trim();
      rows = [...initial].sort((a, b) => {
        const comparison =
          sorted.dataset.sort === "number"
            ? Number(value(a)) - Number(value(b))
            : value(a).localeCompare(value(b), "en");
        return descending ? -comparison : comparison;
      });
    }
    body.append(...rows);
    changePage(1);
  }

  for (const header of headers) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "jsy-table__sort";
    button.textContent = header.textContent;
    const icon = document.createElement("span");
    icon.setAttribute("aria-hidden", "true");
    button.append(icon);
    button.addEventListener("click", () => {
      descending = sorted === header && !descending;
      sorted = header;
      order();
    });
    header.replaceChildren(button);
  }
  form.addEventListener("submit", (event) => event.preventDefault());
  search.addEventListener("input", () => changePage(1));
  filter.addEventListener("change", () => changePage(1));
  for (const box of boxes) {
    box.addEventListener("change", render);
    box.closest("label").classList.add("jsy-choice");
    box.hidden = false;
  }
  previous.addEventListener("click", () => {
    if (page > 1) changePage(page - 1);
  });
  next.addEventListener("click", () => {
    if (next.getAttribute("aria-disabled") !== "true") changePage(page + 1);
  });
  clear.addEventListener("click", () => {
    for (const box of boxes) box.checked = false;
    search.focus();
    render();
  });
  form.addEventListener("reset", () => {
    sorted = undefined;
    descending = false;
    // Let the browser restore the fields and checkboxes before filtering again.
    requestAnimationFrame(order);
  });
  form.querySelector("#filters").hidden = false;
  order();
})();
