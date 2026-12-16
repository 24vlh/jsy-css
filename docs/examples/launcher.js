(() => {
  const root = document.querySelector("#sample");
  const tools = root.querySelector("#tools");
  const tiles = new Map(Array.from(tools.children, (tile) => [tile.dataset.tool, tile]));
  const search = root.querySelector("#find-tool");
  const group = root.querySelector("#tool-group");
  const count = root.querySelector("#tool-count");
  const dialog = root.querySelector("dialog");
  const form = dialog.querySelector("form");
  const list = form.querySelector("ol");
  const key = "jsy.example.launcher";
  // Keep only known example identifiers in this tab. The search stays on this page.
  let saved;
  try {
    saved = JSON.parse(sessionStorage.getItem(key));
  } catch {
    // Links and in-page arrangement also work with blocked storage.
  }
  const known = (ids) => [...new Set(Array.isArray(ids) ? ids.filter((id) => tiles.has(id)) : [])];
  let order = [...new Set([...known(saved?.order), ...tiles.keys()])];
  const pins = new Set(known(saved?.pins));
  let recent = known(saved?.recent);
  function save() {
    try {
      sessionStorage.setItem(key, JSON.stringify({ order, pins: [...pins], recent }));
    } catch {
      count.textContent = "Storage unavailable. Changes last only on this page.";
    }
  }

  function show() {
    const query = search.value.trim().toLowerCase();
    const ids = group.value === "recent" ? recent : order;
    let visible = 0;
    for (const [id, tile] of tiles) {
      tile.hidden =
        !ids.includes(id) ||
        (group.value === "pins" && !pins.has(id)) ||
        !tile.querySelector("a").textContent.toLowerCase().includes(query);
      if (!tile.hidden) visible++;
      tile.querySelector("button").setAttribute("aria-pressed", String(pins.has(id)));
    }
    count.textContent = visible
      ? `${visible} of ${tiles.size} tools · ${pins.size} favourites`
      : query
        ? "No tools match. Clear the search or choose All tools."
        : group.value === "recent"
          ? "Open a tool to see it here."
          : "Use the bookmark beside a tool to add a favourite.";
  }
  function arrange() {
    const ids = group.value === "recent" ? [...new Set([...recent, ...order])] : order;
    tools.replaceChildren(...ids.map((id) => tiles.get(id)));
    show();
  }
  const rows = new Map();
  for (const [id, tile] of tiles) {
    const pin = tile.querySelector("button");
    pin.hidden = false;
    pin.addEventListener("click", () => {
      if (!pins.delete(id)) pins.add(id);
      show();
      if (tile.hidden) group.focus();
      save();
    });
    tile.querySelector("a").addEventListener("click", () => {
      recent = [id, ...recent.filter((item) => item !== id)];
      save();
    });
    const row = root.querySelector("template").content.firstElementChild.cloneNode(true);
    row.dataset.visit = id;
    const name = tile.querySelector("strong").textContent;
    row.querySelector("strong").textContent = name;
    for (const button of row.querySelectorAll("button"))
      button.setAttribute("aria-label", `Move ${name} ${button.dataset.move}`);
    list.append(row);
    rows.set(id, row);
  }
  root.querySelector("#arrange").addEventListener("click", () => {
    list.replaceChildren(...order.map((id) => rows.get(id)));
    form.dispatchEvent(new Event("orderloaded"));
    form.querySelector("output").textContent = "";
    dialog.returnValue = "";
    dialog.showModal();
  });
  dialog.addEventListener("close", () => {
    if (dialog.returnValue !== "save") return;
    order = Array.from(list.children, (row) => row.dataset.visit);
    arrange();
    save();
  });
  const layouts = root.querySelectorAll("#tiles, #list");
  for (const button of layouts)
    button.addEventListener("click", () => {
      tools.classList.toggle("jsy-launcher--list", button.id === "list");
      for (const other of layouts) other.setAttribute("aria-pressed", String(other === button));
    });
  search.addEventListener("input", show);
  group.addEventListener("change", arrange);
  window.addEventListener("pageshow", arrange);
  root.querySelector("#launcher-tools").hidden = false;
  arrange();
})();
