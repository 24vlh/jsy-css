// The unenhanced catalogue is a labelled set of inline drawings.
(() => {
  const root = document.getElementById("sample");
  const dialog = root.querySelector("dialog");
  const title = dialog.querySelector("h3");
  const preview = dialog.querySelector("[data-preview]");
  const size = dialog.querySelector("select");
  const code = dialog.querySelector("code");
  const status = dialog.querySelector("output");
  function render() {
    const svg = preview.firstElementChild;
    for (const value of ["compact", "large"]) {
      svg.classList.toggle(`jsy-icon--${value}`, value === size.value);
    }
    code.textContent = svg.outerHTML;
    status.textContent = "";
  }
  const filters = root.querySelector("[data-filters]");
  const pack = filters.querySelector("select");
  const search = filters.querySelector("input");
  const normalise = (value) => value.toLowerCase().replace(/[\s-]/g, "");
  function filter() {
    const query = normalise(search.value);
    let count = 0;
    for (const section of root.querySelectorAll("section")) {
      const before = count;
      for (const item of section.querySelectorAll("[data-glyph]")) {
        const matches = !pack.value || item.dataset.sets.split(" ").includes(pack.value);
        item.hidden = !matches || !normalise(item.dataset.glyph).includes(query);
        if (!item.hidden) count++;
      }
      section.hidden = count === before;
    }
    filters.querySelector("output").textContent = count
      ? `${count} ${count === 1 ? "icon" : "icons"}`
      : "No results. Try another set or clear the search.";
  }
  for (const cell of root.querySelectorAll("[data-glyph]")) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "jsy-button jsy-button--quiet";
    button.style.justifyContent = "start";
    button.setAttribute("aria-haspopup", "dialog");
    Object.assign(button.dataset, cell.dataset);
    button.append(...cell.childNodes);
    cell.replaceWith(button);
    button.addEventListener("click", () => {
      title.textContent = button.textContent.trim();
      const set = pack.value || button.dataset.sets.split(" ")[0];
      const key = button.dataset.glyph;
      dialog.querySelector("[data-source]").textContent =
        `icons/${set}.svg#${key} · JSON key ${key} · Sets ${button.dataset.sets.split(" ").join(", ")}`;
      preview.replaceChildren(button.firstElementChild.cloneNode(true));
      render();
      dialog.showModal();
    });
  }
  pack.addEventListener("change", filter);
  search.addEventListener("input", filter);
  filters.querySelector("button").addEventListener("click", () => {
    pack.value = "";
    search.value = "";
    filter();
    search.focus();
  });
  filters.hidden = false;
  filter();
  size.addEventListener("change", render);
  dialog.querySelector("button").addEventListener("click", () => dialog.close());
  dialog.querySelector(".jsy-button--primary").addEventListener("click", async () => {
    const source = code.textContent;
    try {
      await navigator.clipboard.writeText(source);
      if (code.textContent === source) status.textContent = "SVG copied";
    } catch {
      if (!dialog.open || code.textContent !== source) return;
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = "SVG selected. Use your device’s copy command.";
    }
  });
})();
