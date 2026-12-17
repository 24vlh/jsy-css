// The guide build supplies guideIndex from the same pages as the sidebar.
(() => {
  const trigger = document.querySelector(".guide-find");
  const dialog = document.getElementById("guide-search");
  const field = dialog.querySelector("input");
  const scope = dialog.querySelector("select");
  const count = dialog.querySelector("output");
  const clear = dialog.querySelector(".search-options button");
  const results = dialog.querySelector("nav");
  const list = results.querySelector("ul");
  const empty = results.querySelector("div");
  const template = dialog.querySelector("template");

  function normalize(value) {
    return value
      .normalize("NFKD")
      .toLowerCase()
      .replaceAll(/\p{Mark}/gu, "")
      .replaceAll(/[^\p{Letter}\p{Number}]+/gu, " ")
      .trim();
  }

  let entries;
  function collect() {
    const items = [];
    for (const source of document.querySelectorAll(".sidebar nav a")) {
      const section = source.closest("details").querySelector("summary").textContent;
      const file = new URL(source.href).pathname.split("/").pop();
      const { title, terms, classes, reference, example } = guideIndex[file];
      const row = template.content.firstElementChild.cloneNode(true);
      const link = document.createElement("a");
      link.className = "jsy-page-directory__link";
      link.append(...row.children);
      row.append(link);
      const current = source.hasAttribute("aria-current");
      const category = example ? "examples" : "guide";
      const context = row.querySelector(".jsy-page-directory__context");
      const task = source.textContent;
      context.textContent = [section, task !== title && task, current && "Current page"]
        .filter(Boolean)
        .join(" · ");
      const label = row.querySelector(".jsy-page-directory__title");
      label.textContent = title;
      label.id = `result-${items.length}`;
      context.id = `${label.id}-section`;
      link.setAttribute("aria-labelledby", label.id);
      link.setAttribute("aria-describedby", context.id);
      if (current) link.setAttribute("aria-current", "page");
      const icon = source.querySelector("svg");
      if (icon) link.prepend(icon.cloneNode(true));
      const name = normalize(title);
      const alias = normalize(task);
      const slug = normalize(file.slice(0, -5));
      const labels = normalize(`${name} ${alias} ${slug} ${section}`);
      items.push({
        row,
        source,
        link,
        name,
        alias,
        slug,
        classes,
        reference,
        category,
        labels,
        text: `${labels} ${normalize(terms)} ${normalize(classes.join(" "))}`,
      });
    }
    return items;
  }

  function rank(item, query, words) {
    if (item.name === query || item.slug === query || item.alias === query) return 0;
    if (item.name.startsWith(query)) return 1;
    if (words.every((word) => item.name.includes(word))) return 2;
    if (words.every((word) => item.labels.includes(word))) return 3;
    return 4;
  }

  function filter() {
    const value = field.value.trim().toLowerCase();
    const selector = value === ".jsy" ? "jsy" : value.match(/^\.?(jsy-[\w-]+)$/)?.[1];
    const query = normalize(selector ? selector.slice(4) : value);
    const words = query.split(" ");
    const matches = [];
    for (const item of entries) {
      if (scope.value && item.category !== scope.value) continue;
      if (selector === "jsy" && !item.reference.includes(selector)) continue;
      if (selector && !item.classes.some((name) => name.startsWith(selector))) continue;
      if (!words.every((word) => item.text.includes(word))) continue;
      const priority = selector && item.reference.includes(selector) ? 0 : 1;
      matches.push({ priority, rank: rank(item, query, words), row: item.row });
    }
    matches.sort((a, b) => a.priority - b.priority || a.rank - b.rank);
    list.replaceChildren(...matches.map((item) => item.row));
    count.textContent = `${matches.length} ${matches.length === 1 ? "page" : "pages"}`;
    empty.hidden = matches.length > 0;
    list.hidden = !matches.length;
    clear.disabled = !field.value && !scope.value;
    results.scrollTop = 0;
  }

  function open() {
    entries ??= collect();
    // Preview controls can change the destinations while search is closed.
    for (const entry of entries) entry.link.setAttribute("href", entry.source.getAttribute("href"));
    filter();
    dialog.showModal();
    field.focus();
    field.select();
  }

  trigger.addEventListener("click", open);
  dialog.querySelector(".search-bar button").addEventListener("click", () => dialog.close());
  clear.addEventListener("click", () => {
    field.value = scope.value = "";
    filter();
    field.focus();
  });
  field.addEventListener("input", filter);
  scope.addEventListener("change", filter);
  document.addEventListener("keydown", (event) => {
    if (
      !(event.ctrlKey || event.metaKey) ||
      event.altKey ||
      event.shiftKey ||
      event.key.toLowerCase() !== "k" ||
      event.defaultPrevented ||
      event.isComposing ||
      document.querySelector(":modal, :popover-open") ||
      event.target.isContentEditable ||
      event.target.closest("input, textarea, select, [role=textbox]")
    )
      return;
    event.preventDefault();
    open();
  });
  dialog.addEventListener("keydown", (event) => {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    if (event.key === "Escape") {
      event.preventDefault();
      dialog.close();
      return;
    }
    const row = event.target.closest("li");
    if (!row && event.target !== field) return;
    if (event.key === "Enter" && event.target === field) {
      event.preventDefault();
      if (field.value.trim()) list.querySelector("a")?.click();
    }
    if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
    event.preventDefault();
    const down = event.key === "ArrowDown";
    const next = row
      ? down
        ? row.nextElementSibling
        : row.previousElementSibling
      : down
        ? list.firstElementChild
        : list.lastElementChild;
    (next?.querySelector("a") ?? field).focus();
  });
  trigger.hidden = false;
})();
