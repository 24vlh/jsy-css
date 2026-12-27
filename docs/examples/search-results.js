// The page reads its search from the address and writes it back, so a result list can be shared.
// The entries are in the HTML. Your server does this work for a large collection.
(() => {
  // A page can hold other lists of results. This one belongs to the title that the script writes.
  const list = document.querySelector('.jsy-results[aria-labelledby="results-title"]');
  const page = list.closest(".jsy");
  const form = page.querySelector("form");
  const { q, order } = form.elements;
  const title = document.getElementById("results-title");
  const status = form.querySelector("output");
  const none = page.querySelector("[data-none]");
  const widen = none.querySelector("[data-widen]");
  const kinds = Array.from(form.querySelectorAll('[name="kind"]'));
  // The words without marks. A new search marks its own matches.
  const rows = Array.from(list.children, (row, index) => ({
    row,
    index,
    parts: Array.from(row.querySelectorAll("a, .jsy-result__excerpt"), (element) => ({
      element,
      text: element.textContent,
    })),
    words: plain(row.textContent),
    name: plain(row.querySelector("a").textContent),
  }));

  // Every sign keeps its place, so a match can be marked in the original text.
  function plain(text) {
    return Array.from(text, (sign) =>
      sign.length > 1 ? sign : sign.normalize("NFD")[0].toLowerCase(),
    ).join("");
  }
  function mark({ element, text }, words) {
    const parts = [];
    let at = 0;
    if (words.length) {
      const pattern = words.map((word) => word.replaceAll(/[^\p{L}\p{N}]/gu, "\\$&")).join("|");
      for (const { 0: found, index } of plain(text).matchAll(new RegExp(pattern, "g"))) {
        const match = document.createElement("mark");
        match.textContent = text.slice(index, index + found.length);
        parts.push(text.slice(at, index), match);
        at = index + found.length;
      }
    }
    element.replaceChildren(...parts, text.slice(at));
  }

  function render() {
    const said = q.value.trim();
    const words = plain(said).split(/\s+/).filter(Boolean);
    const kind = kinds.find((radio) => radio.checked).value;
    const found = rows.filter((entry) => words.every((word) => entry.words.includes(word)));
    const shown = found.filter(({ row }) => !kind || row.dataset.kind === kind);
    for (const radio of kinds)
      radio.parentElement.querySelector("[data-count]").textContent = found.filter(
        ({ row }) => !radio.value || row.dataset.kind === radio.value,
      ).length;
    if (order.value === "new")
      shown.sort((a, b) => b.row.dataset.date.localeCompare(a.row.dataset.date));
    // A match in the title counts more than one in the text.
    else if (words.length)
      shown.sort(
        (a, b) => b.name.includes(words[0]) - a.name.includes(words[0]) || a.index - b.index,
      );
    for (const { row } of rows) row.hidden = true;
    for (const { row, parts } of shown) {
      row.hidden = false;
      for (const part of parts) mark(part, words);
      list.append(row);
    }
    const count = `${shown.length} ${shown.length === 1 ? "result" : "results"}`;
    title.textContent = said ? `${count} for “${said}”` : count;
    status.textContent = title.textContent;
    none.hidden = shown.length > 0;
    none.querySelector("[data-said]").textContent = said;
    widen.hidden = !found.length;
    widen.textContent = `Show all ${found.length} results`;
    none.querySelector("[data-advice]").textContent = found.length
      ? "Other kinds have results."
      : "Check the spelling, or try one word instead of several.";
  }

  function address() {
    const url = new URL(location.href);
    for (const [name, value] of new FormData(form))
      if (value.trim()) url.searchParams.set(name, value.trim());
      else url.searchParams.delete(name);
    return url;
  }
  // Back undoes a new search. A change of kind or order only replaces the address.
  function search() {
    render();
    history.replaceState(null, "", address());
  }
  function read() {
    const search = new URLSearchParams(location.search);
    if (search.has("q")) q.value = search.get("q");
    const kind = kinds.find((radio) => radio.value === (search.get("kind") ?? "")) ?? kinds[0];
    kind.checked = true;
    order.value = search.get("order") === "new" ? "new" : "";
    render();
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    render();
    const url = address();
    if (url.href !== location.href) history.pushState(null, "", url);
  });
  form.addEventListener("change", ({ target }) => {
    if (target !== q) search();
  });
  form.querySelector("[data-clear]").addEventListener("click", () => {
    q.value = "";
    q.focus();
  });
  form.querySelector("[data-clear]").hidden = false;
  widen.addEventListener("click", () => {
    kinds[0].checked = true;
    search();
    title.focus();
  });
  window.addEventListener("popstate", read);
  if (new URLSearchParams(location.search).has("q")) read();
})();
