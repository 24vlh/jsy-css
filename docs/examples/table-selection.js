// The choice belongs to the reports, not to the rows on screen. It stays when the order, the
// page or the filter changes. The rows are in the HTML and no server is asked.
document.querySelectorAll("[data-select-table]").forEach((form) => {
  const find = (selector) => form.querySelector(selector);
  const body = find("tbody");
  const pageBox = find("[data-page]");
  const filter = find("[data-filter]");
  const bar = find(".jsy-selection__bar");
  const range = find("[data-range]");
  const status = find("[data-status]");
  const message = find("[data-message]");
  const undo = find("[data-undo]");
  const size = 6;
  const chosen = new Set();
  let rows = Array.from(body.rows, (row) => ({ row, box: row.querySelector("input") }));
  let shown = rows;
  let page = 0;
  let last = null;
  let restore = null;

  const matches = () =>
    rows.filter(({ row }) => !filter.value || row.dataset.state === filter.value);
  const reports = (count) => `${count} ${count === 1 ? "report" : "reports"}`;

  function render() {
    const all = matches();
    page = Math.max(0, Math.min(page, Math.ceil(all.length / size) - 1));
    shown = all.slice(page * size, (page + 1) * size);
    body.replaceChildren(...shown.map(({ row }) => row));
    find("[data-empty]").hidden = all.length > 0;
    find(".jsy-table-scroll").hidden = !all.length;
    find("nav").hidden = all.length <= size;
    find("[data-previous]").disabled = page === 0;
    find("[data-next]").disabled = (page + 1) * size >= all.length;
    range.textContent = `${page * size + 1} to ${page * size + shown.length} of ${all.length}`;
    last = null;
    count();
  }

  function count() {
    for (const { box } of rows) box.checked = chosen.has(box);
    const here = shown.filter(({ box }) => box.checked).length;
    const all = matches();
    pageBox.checked = here > 0 && here === shown.length;
    pageBox.indeterminate = here > 0 && here < shown.length;
    const elsewhere = chosen.size - here;
    find("[data-count]").textContent = `${chosen.size} selected`;
    find("[data-elsewhere]").textContent = `${elsewhere} not on this page`;
    find("[data-elsewhere]").hidden = !elsewhere;
    // The next useful step after a whole page.
    const more = find("[data-all]");
    more.textContent = `Select all ${all.length}`;
    more.hidden = !pageBox.checked || all.every(({ box }) => box.checked);
    // The focus never stays on a bar that leaves.
    if (!chosen.size && bar.contains(document.activeElement)) pageBox.focus();
    bar.hidden = !chosen.size;
    uncover(document.activeElement);
  }
  // The bar lies above the rows. Move the page when it covers the focus.
  function uncover(target) {
    if (bar.hidden || bar.contains(target) || !form.contains(target)) return;
    const { top, bottom } = bar.getBoundingClientRect();
    const field = target.getBoundingClientRect();
    if (field.top < bottom && field.bottom > top - 8) scrollBy(0, field.bottom - top + 8);
  }

  function choose(boxes, on) {
    for (const box of boxes) on ? chosen.add(box) : chosen.delete(box);
    settle();
    count();
    status.textContent = chosen.size ? `${reports(chosen.size)} selected` : "Nothing selected";
  }
  // The offer to undo ends with the next step.
  function settle() {
    restore = null;
    undo.hidden = true;
    message.textContent = "";
  }

  body.addEventListener("click", (event) => {
    const box = event.target.closest('input[type="checkbox"]');
    if (!box) return;
    const at = shown.findIndex((entry) => entry.box === box);
    // Shift takes everything between the last tick and this one, by mouse and by space bar.
    const from = event.shiftKey && last !== null ? last : at;
    const [start, end] = [Math.min(from, at), Math.max(from, at)];
    choose(
      shown.slice(start, end + 1).map((entry) => entry.box),
      box.checked,
    );
    last = at;
  });
  // A press with Shift would mark the words between two rows.
  body.addEventListener("mousedown", (event) => {
    if (event.shiftKey && event.target.closest(".jsy-selection__cell")) event.preventDefault();
  });
  pageBox.addEventListener("change", () =>
    choose(
      shown.map(({ box }) => box),
      pageBox.checked,
    ),
  );
  find("[data-all]").addEventListener("click", () => {
    choose(
      matches().map(({ box }) => box),
      true,
    );
    find("[data-none]").focus();
  });
  find("[data-none]").addEventListener("click", () => choose([...chosen], false));

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const before = rows.map(({ row, box }) => ({
      row,
      box,
      state: row.dataset.state,
      shown: row.cells[2].innerHTML,
      chosen: chosen.has(box),
    }));
    const total = reports(chosen.size);
    const remove = event.submitter?.value === "remove";
    if (remove) rows = rows.filter(({ box }) => !chosen.has(box));
    else
      for (const { row, box } of rows)
        if (chosen.has(box)) {
          row.dataset.state = "checked";
          row.cells[2].firstElementChild.className = "jsy-status jsy-status--positive";
          row.cells[2].firstElementChild.textContent = "Checked";
        }
    chosen.clear();
    render();
    restore = () => {
      rows = before.map(({ row, box }) => ({ row, box }));
      for (const { row, box, state, shown: cell, chosen: ticked } of before) {
        row.dataset.state = state;
        row.cells[2].innerHTML = cell;
        if (ticked) chosen.add(box);
      }
    };
    message.textContent = remove ? `${total} deleted.` : `${total} marked as checked.`;
    undo.hidden = false;
    undo.focus();
  });
  undo.addEventListener("click", () => {
    restore();
    settle();
    render();
    message.textContent = `Everything is as before. ${reports(chosen.size)} selected.`;
    pageBox.focus();
  });

  for (const heading of form.querySelectorAll("[data-sort]")) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "jsy-table__sort";
    button.append(...heading.childNodes);
    heading.append(button);
    button.addEventListener("click", () => {
      const down = heading.ariaSort === "ascending";
      for (const other of form.querySelectorAll("[aria-sort]")) other.removeAttribute("aria-sort");
      heading.ariaSort = down ? "descending" : "ascending";
      const value = ({ row }) => {
        const cell = row.cells[heading.cellIndex];
        return cell.querySelector("time")?.dateTime ?? cell.textContent;
      };
      rows.sort((a, b) => (down ? -1 : 1) * value(a).localeCompare(value(b), "en"));
      render();
    });
  }
  filter.addEventListener("change", () => {
    page = 0;
    render();
  });
  for (const [name, step] of [
    ["previous", -1],
    ["next", 1],
  ])
    find(`[data-${name}]`).addEventListener("click", ({ currentTarget }) => {
      page += step;
      render();
      // A button that has nothing left to do gives the focus to the other one.
      if (currentTarget.disabled) find("nav button:enabled").focus();
    });

  form.addEventListener("focusin", ({ target }) => requestAnimationFrame(() => uncover(target)));

  for (const extra of form.querySelectorAll("[data-page], [data-extra], [data-none]"))
    extra.hidden = false;
  render();
});
