// A document-local example. Inspecting a record never selects it for a copy.
for (const root of document.querySelectorAll("[data-explorer]")) {
  const find = (selector) => root.querySelector(selector);
  const tools = find("[data-tools]");
  const search = tools.querySelector("input");
  const count = find("[data-count]");
  const clear = find("[data-clear]");
  const review = find("[data-destination]");
  const empty = find("[data-empty]");
  const list = find("#resource-list");
  const folders = Array.from(list.querySelectorAll("details"));
  const records = Array.from(list.querySelectorAll(".jsy-collection__item"), (link) => ({
    link,
    id: link.hash.slice(1),
    name: link.querySelector("span").textContent,
    version: link.querySelector("small").textContent,
    article: find(link.hash),
    folder: link.closest("details"),
    row: link.closest("li"),
    box: link.closest("li").querySelector("input"),
  }));
  const selected = () => records.filter((item) => item.box.checked);
  const visible = (item) => !item.row.hidden && item.folder.open;
  let current = records[0];

  function inspect(item) {
    current = item;
    for (const record of records) {
      record.article.hidden = record !== current;
      if (record === item) record.link.setAttribute("aria-current", "true");
      else record.link.removeAttribute("aria-current");
    }
    find(".jsy-workspace__detail").hidden = !current;
  }

  function updateCount() {
    const checked = selected();
    const hidden = checked.filter((item) => !visible(item)).length;
    count.textContent = `${checked.length} selected${hidden ? ` · ${hidden} hidden` : ""}`;
    review.disabled = clear.disabled = checked.length === 0;
  }

  function filter() {
    const query = search.value.toLowerCase().trim();
    for (const item of records) item.row.hidden = !item.name.toLowerCase().includes(query);
    for (const folder of folders) {
      const shown = folder.querySelectorAll(".jsy-collection__row:not([hidden])").length;
      folder.querySelector(".jsy-badge").textContent = String(shown);
      folder.closest("li").hidden = !shown;
      if (shown && query) folder.open = true;
    }
    inspect(current && !current.row.hidden ? current : records.find((item) => !item.row.hidden));
    empty.hidden = Boolean(current);
    updateCount();
  }

  function followRecord() {
    const item = records.find((record) => record.link.hash === location.hash);
    if (!item) return;
    if (item.row.hidden) search.value = "";
    item.folder.open = true;
    current = item;
    filter();
    item.article.focus();
  }
  window.addEventListener("hashchange", followRecord);
  for (const folder of folders) folder.addEventListener("toggle", updateCount);
  for (const item of records) {
    item.box.addEventListener("change", updateCount);
    item.box.parentElement.hidden = false;
    item.link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (location.hash !== item.link.hash) history.pushState(null, "", item.link.hash);
      inspect(item);
      item.article.focus({ preventScroll: true });
      if (item.article.getBoundingClientRect().top >= list.getBoundingClientRect().bottom)
        item.article.scrollIntoView({ block: "start" });
    });
    for (const link of item.article.querySelectorAll("a")) {
      link.addEventListener("click", (event) => {
        event.preventDefault();
        item.folder.open = true;
        if (link.hash === "#resource-list" && !link.hasAttribute("data-return")) {
          for (const folder of folders) folder.open = true;
        }
        if (!link.hasAttribute("data-return")) {
          search.value = "";
          filter();
        }
        const target = link.hasAttribute("data-return") ? item.link : find(link.hash);
        target.focus();
      });
    }
  }
  tools.addEventListener("submit", (event) => event.preventDefault());
  tools.addEventListener("reset", () =>
    requestAnimationFrame(() => {
      current = records[0];
      filter();
    }),
  );
  search.addEventListener("input", filter);
  clear.addEventListener("click", () => {
    for (const item of records) item.box.checked = false;
    updateCount();
    search.focus();
  });
  filter();
  followRecord();

  // A review is bound to the selected IDs and one version of a destination.
  const dialog = find("dialog");
  const destination = find("[data-target]");
  const entries = find("[data-entries]");
  const summary = find("[data-summary]");
  const copy = find("[data-copy]");
  const reload = find("[data-reload]");
  const compete = find("[data-compete]");
  const receipt = find("[data-copy-result]");
  const key = (name) => name.trim().normalize("NFC").toLowerCase();
  const first = records[0];
  const archives = new Map([
    [destination.options[0].value, [{ id: first.id, name: first.name, version: "v2" }]],
    [destination.options[1].value, []],
  ]);
  let draft;

  function entry(record, inventory, index) {
    const group = find("template").content.firstElementChild.cloneNode(true);
    const action = group.querySelector("select");
    const input = group.querySelector("input");
    const error = group.querySelector(".jsy-field__error");
    error.id = `name-error-${index}`;
    input.setAttribute("aria-describedby", error.id);
    const conflict = inventory.find((item) => key(item.name) === key(record.name));
    const filed = inventory.find(
      (item) => item.id === record.id && item.version === record.version,
    );
    let status = "New";
    if (filed) {
      status = `Already copied as ${filed.name}`;
    } else if (conflict) {
      status = `Name in use · ${conflict.version}`;
      action.add(new Option("Choose an action", ""));
      action.add(new Option("Keep both", "rename"));
      action.add(new Option(`Replace ${conflict.version}`, "replace"));
      input.value = `${record.name} (${record.version})`;
    } else {
      action.add(new Option("Copy", "copy"));
    }
    group.querySelector("legend").textContent = `${record.name} · ${record.version} — ${status}`;
    action.add(new Option("Skip", "skip"));
    action.disabled = Boolean(filed);
    entries.append(group);
    return { record, action, input, error, conflict, filed };
  }

  function prepare() {
    const target = destination.value;
    const inventory = archives.get(target);
    entries.replaceChildren();
    find("[data-inventory]").textContent = inventory.length
      ? `Already here · ${inventory.map((item) => `${item.name} (${item.version})`).join(", ")}`
      : "This destination is empty.";
    draft = {
      target,
      inventory,
      rows: selected().map((record, index) => entry(record, inventory, index)),
    };
    compete.hidden = false;
    reload.hidden = true;
    check();
  }

  function check() {
    const { target, inventory, rows } = draft;
    const chosen = selected();
    if (
      target !== destination.value ||
      inventory !== archives.get(target) ||
      chosen.length !== rows.length ||
      rows.some(({ record }, index) => chosen[index] !== record)
    ) {
      summary.textContent =
        "The destination or selection changed. Refresh the review before copying.";
      updateCount();
      reload.hidden = false;
      compete.hidden = true;
      copy.disabled = true;
      return;
    }
    const changes = [];
    let unresolved = 0;
    for (const { action, input, record, conflict, error } of rows) {
      const rename = action.value === "rename";
      input.parentElement.hidden = !rename;
      error.textContent = "";
      input.removeAttribute("aria-invalid");
      if (action.value === "skip") continue;
      if (!action.value) {
        unresolved++;
        continue;
      }
      const name = rename ? input.value.trim() : record.name;
      changes.push({
        record,
        name,
        rename,
        replace: action.value === "replace" ? conflict : null,
        input,
        error,
      });
    }
    for (const change of changes) {
      const { name, rename, input, error } = change;
      if (!rename) continue;
      if (!key(name)) error.textContent = "Enter a name.";
      else if (
        inventory.some((item) => key(item.name) === key(name)) ||
        changes.some((other) => other !== change && key(other.name) === key(name))
      )
        error.textContent = "This name is in use. Choose a different name.";
      if (error.textContent) {
        input.setAttribute("aria-invalid", "true");
        unresolved++;
      }
    }
    const replacements = changes.filter((change) => change.replace).length;
    copy.disabled = !changes.length || unresolved > 0;
    summary.textContent = unresolved
      ? "Resolve each name conflict or skip the item."
      : `${changes.length - replacements} new · ${replacements} to replace · ${rows.length - changes.length} skipped`;
    copy.textContent = replacements ? "Confirm replacement" : "Confirm copy";
    if (!copy.disabled) return changes;
  }

  review.addEventListener("click", () => {
    prepare();
    dialog.showModal();
    find("#destination-title").focus();
    dialog.scrollTop = 0;
  });
  find("[data-cancel]").addEventListener("click", () => dialog.close());
  window.addEventListener("popstate", () => {
    if (dialog.open) dialog.close();
  });
  destination.addEventListener("change", prepare);
  entries.addEventListener("input", check);
  compete.addEventListener("click", () => {
    const { target, inventory } = draft;
    let number = inventory.length + 1;
    while (inventory.some((item) => key(item.name) === `incoming copy ${number}`)) number++;
    archives.set(target, [...inventory, { name: `Incoming copy ${number}`, version: "v1" }]);
    check();
    reload.focus();
  });
  reload.addEventListener("click", () => {
    prepare();
    destination.focus();
  });

  copy.addEventListener("click", () => {
    if (!dialog.open) return;
    const changes = check();
    if (!changes) return;
    const { target, inventory } = draft;
    const next = inventory.filter((item) => !changes.some((change) => change.replace === item));
    for (const { record, name } of changes) {
      next.push({ id: record.id, version: record.version, name });
    }
    const items = draft.rows.map(({ record, action, filed }) => {
      const { id, name: source, version } = record;
      const change = changes.find((item) => item.record === record);
      const name = change?.name ?? filed?.name ?? null;
      const replaced = change?.replace?.version ?? null;
      const alias = change?.rename ? ` as ${name}` : "";
      let result = "added";
      if (!change) result = filed ? `skipped (already copied as ${name})` : "skipped";
      else if (replaced) result = `replaced ${replaced}`;
      return {
        id,
        source,
        version,
        name,
        action: action.value,
        replaced,
        outcome: `${alias} · ${version} ${result}`,
      };
    });
    archives.set(target, next);
    dialog.close();
    for (const { record } of changes) record.box.checked = false;
    updateCount();
    const title = find("#copy-title");
    title.textContent = `Copied to ${target} · ${changes.length} of ${draft.rows.length}`;
    receipt.querySelector("ul").replaceChildren(
      ...items.map(({ source, outcome }) => {
        const line = document.createElement("li");
        line.textContent = source + outcome;
        return line;
      }),
    );
    receipt.hidden = false;
    title.focus();
    root.dispatchEvent(
      new CustomEvent("filed", {
        bubbles: true,
        detail: { destination: target, title: title.textContent, items },
      }),
    );
  });
  tools.hidden = false;
}
