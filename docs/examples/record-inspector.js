(() => {
  const root = document.querySelector("#records").closest(".jsy");
  const find = (selector) => root.querySelector(selector);
  const logs = {
    B12: ["Tide gauge ready.", "Tide at 2 m.", "Tide at 3 m."],
    B24: ["Tide gauge moved.", "Reader offline.", "Reader reconnected."],
    P08: ["West pier open.", "Tide falling.", "Tide rising."],
    R19: ["Reef edge marked.", "Tide due at noon.", "Tide due at dusk."],
  };
  const rows = Array.from(root.querySelectorAll("[data-record]"), (row) => {
    const id = row.dataset.record;
    const [start, archive, update] = logs[id];
    const label = row.querySelector("span").textContent;
    return {
      id,
      row,
      name: `${label} · ${id}`,
      check: row.querySelector("input"),
      inspect: row.querySelector("button"),
      archive: [start, archive, "Tide check complete."],
      latest: [start, update, "Tide check complete."],
      part: [start],
      index: 1,
      query: "",
      version: "latest",
    };
  });
  const filter = find("#filter-records");
  const review = find("#review-records");
  const revision = find("#revision");
  const search = find("#find-message");
  const selected = () => rows.filter((item) => item.check.checked);
  const copies = new Map();
  let active = rows[0];

  function summary() {
    const query = filter.value.trim().toLowerCase();
    for (const item of rows) item.row.hidden = !item.name.toLowerCase().includes(query);
    const total = rows.filter((item) => !item.row.hidden).length;
    const checked = selected();
    const hidden = checked.filter((item) => item.row.hidden).length;
    find("#selection").textContent =
      `${total || "No"} matches · ${checked.length} checked · ${hidden} hidden checks`;
    review.disabled = !checked.length;
  }

  function compare() {
    const other = active[active.version];
    const first = active.archive.findIndex((line, i) => line !== other[i]);
    const query = active.query.trim().toLowerCase();
    const matches = active.archive
      .map((_, i) => i)
      .filter((i) =>
        [active.archive[i], other[i]].some((text) => text?.toLowerCase().includes(query)),
      );
    if (!matches.includes(active.index)) active.index = matches[0] ?? -1;
    const current = matches.indexOf(active.index);
    find("#occurrence").textContent = matches.length
      ? `${current + 1} of ${matches.length} messages`
      : "No messages match";
    find("#previous").disabled = current <= 0;
    find("#next").disabled = current < 0 || current === matches.length - 1;
    function move(step) {
      active.index = matches[current + step];
      compare();
    }
    find("#previous").onclick = () => move(-1);
    find("#next").onclick = () => move(1);
    find("#difference").textContent =
      active.version === "part"
        ? `Copy ends after message ${other.length}. Missing messages may still exist in the original.`
        : `First change at message ${first + 1} of ${active.archive.length}.`;
    find("#changes").hidden = find("#excerpt").disabled = current < 0;
    if (current < 0) return;
    find("#changes strong").textContent = `Message ${active.index + 1}`;
    find("#changes div:last-child > dt").textContent = revision.selectedOptions[0].textContent;
    const [before, after] = root.querySelectorAll("#changes dd");
    before.textContent = active.archive[active.index];
    after.textContent = other[active.index] ?? "Unavailable";
  }

  function inspect(item) {
    active = item;
    for (const entry of rows) entry.inspect.setAttribute("aria-current", String(entry === item));
    find("#inspected").textContent = item.name;
    revision.value = item.version;
    search.value = item.query;
    compare();
  }
  for (const item of rows) {
    item.inspect.addEventListener("click", () => {
      inspect(item);
      const detail = find(".jsy-panel-layout__detail");
      const list = find(".jsy-panel-layout__list");
      detail.scrollTop = 0;
      if (detail.offsetTop >= list.offsetTop + list.offsetHeight) find("#inspected").focus();
    });
    item.check.addEventListener("change", summary);
  }
  find("#back-to-list").addEventListener("click", () =>
    (active.row.hidden ? filter : active.inspect).focus(),
  );
  filter.addEventListener("input", summary);
  revision.addEventListener("change", () => {
    active.version = revision.value;
    active.index = 1;
    compare();
  });
  search.addEventListener("input", () => {
    active.query = search.value;
    active.index = 0;
    compare();
  });
  function preview(excerpt) {
    const start = excerpt ? active.index : 0;
    const lines = excerpt ? [active.archive[start]] : active.archive;
    const dialog = find("#record-preview");
    find("#preview-title").textContent =
      `${active.name} · Archive · ${excerpt ? "Excerpt" : "Full log"}`;
    const list = dialog.querySelector("ol");
    list.start = start + 1;
    list.replaceChildren(
      ...lines.map((text) => {
        const row = document.createElement("li");
        row.textContent = text;
        return row;
      }),
    );
    dialog.showModal();
  }
  find("#excerpt").addEventListener("click", () => preview(true));
  find("#whole").addEventListener("click", () => preview(false));

  const dialog = find("#record-review");
  const recover = find("#recover");
  let batch;
  function showBatch() {
    dialog.querySelector("ul").replaceChildren(
      ...batch.map((item) => {
        const row = document.createElement("li");
        const state = copies.get(item.id)?.state ?? "Pending";
        row.textContent = `${item.name}${item.row.hidden ? " (hidden)" : ""} · ${state}`;
        return row;
      }),
    );
    const pending = batch.filter((item) => !copies.has(item.id));
    const unverified = batch.some((item) => copies.get(item.id)?.state === "Awaiting check");
    recover.disabled = !pending.length && !unverified;
    recover.textContent = pending.length
      ? pending.length < batch.length
        ? "Resume pending only"
        : "Copy checked logs"
      : unverified
        ? "Verify destination"
        : "Verified";
    dialog.querySelector("output").textContent = recover.disabled
      ? "All copies verified. Originals unchanged."
      : pending.length && pending.length < batch.length
        ? "Transfer interrupted. Resume the remaining logs before checking the copies."
        : unverified
          ? "Check each copy against its archive before accepting it."
          : `${pending.length} full logs to copy.`;
  }
  review.addEventListener("click", () => {
    batch = selected();
    showBatch();
    dialog.showModal();
  });
  recover.addEventListener("click", () => {
    const pending = batch.filter((item) => !copies.has(item.id));
    if (pending.length) {
      const interrupted = pending.length > 1 && pending.length === batch.length;
      for (const item of interrupted ? pending.slice(0, 1) : pending)
        copies.set(item.id, { lines: [...item.archive], state: "Awaiting check" });
    } else {
      for (const item of batch) {
        const copy = copies.get(item.id);
        if (copy.state === "Verified") continue;
        if (
          copy.lines.length === item.archive.length &&
          item.archive.every((line, i) => line === copy.lines[i])
        ) {
          copy.state = "Verified";
          const receipt = document.createElement("li");
          receipt.textContent = `${item.name} · ${copy.lines.length} messages · Original retained`;
          find("#tray ul").append(receipt);
          find("#tray").hidden = false;
        }
      }
      find("#leave-review").focus();
    }
    showBatch();
  });
  find("#leave-review").addEventListener("click", () => dialog.close());
  find("#records-help").hidden = true;
  find(".jsy-panel-layout").hidden = false;
  inspect(active);
  summary();
})();
