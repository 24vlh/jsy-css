(() => {
  const root = document.getElementById("disk-rows").closest(".jsy");
  const find = (id) => root.querySelector(`#${id}`);
  const slots = ["A · Basin", "B · Pier", "C · Reef"];
  const files = {
    V17: { name: "Bay / work.disk", max: 48, allocated: 18, usable: 23 },
    V82: { name: "Dune / work.disk", max: 16, allocated: 16, usable: 0 },
  };
  const phases = {
    plan: "Planned",
    pending: "Creation unconfirmed",
    located: "File confirmed",
    registered: "Registered",
    paused: "Connection paused",
    retry: "Ready to resume",
    connected: "Connected",
    verified: "Access verified",
  };
  const rows = find("disk-rows");
  const filter = find("filter-disks");
  const add = find("add-disk");
  const pair = find("import-pair");
  const empty = find("empty-plan");
  const review = find("disk-review");
  const details = find("disk-details");
  const dialog = find("disk-dialog");
  const action = find("disk-action");
  const close = find("close-disk");
  const hint = find("disk-hint");
  const plan = [];
  let explicitEmpty = false;
  const checked = () => plan.filter((item) => item.check.checked);
  const identity = (item) =>
    item.source.value === "new" ? `N0${item.slot + 1}` : item.source.value;
  const file = (item) =>
    files[identity(item)] ?? {
      name: `${item.name.slice(4)}.disk`,
      max: 60,
      allocated: 0,
      usable: 56,
    };
  const label = (item) =>
    `${item.name} · ${identity(item)} · ${file(item).name} → ${item.mount.value}`;

  function update() {
    const query = filter.value.trim().toLowerCase();
    let conflict = false;
    for (const item of plan) {
      const editable = item.phase === "plan";
      const other = plan.find(
        (entry) =>
          entry !== item &&
          (identity(entry) === identity(item) || entry.mount.value === item.mount.value),
      );
      item.source.disabled = item.mount.disabled = !editable;
      item.remove.hidden = !editable;
      const status = item.row.querySelector("span");
      status.textContent = phases[item.phase];
      item.row.hidden = !label(item).toLowerCase().includes(query);
      const source = item.source.value === "new" ? "New file" : "Existing file";
      const problem = other
        ? ` Conflicts with ${other.name}. Check the file ID and mount point.`
        : "";
      item.row.querySelector("small").textContent =
        `${source} · ${label(item)} · ${file(item).max} GiB maximum.${problem}`;
      if (other) conflict = true;
    }
    const selected = checked();
    const hidden = selected.filter((item) => item.row.hidden).length;
    const visible = plan.filter((item) => !item.row.hidden).length;
    add.disabled = plan.length === slots.length;
    pair.disabled = !!plan.length;
    empty.hidden = !!plan.length;
    empty.setAttribute("aria-pressed", String(explicitEmpty));
    filter.disabled = !plan.length;
    details.disabled = selected.length !== 1;
    review.disabled = !selected.length || conflict;
    find("disk-count").textContent = plan.length
      ? `${visible} of ${plan.length} shown · ${selected.length} checked · ${hidden} hidden checks`
      : explicitEmpty
        ? "Empty disk list confirmed"
        : "Storage undecided";
    hint.textContent = conflict
      ? "Resolve duplicate files or mount points before review. Clear the filter to see every disk."
      : !plan.length
        ? explicitEmpty
          ? "This plan adds no disks. Existing files are unchanged."
          : "Use no disks, add one or import a sample pair."
        : !visible
          ? "No results. Clear the filter to see the plan."
          : !selected.length
            ? "Check a disk to review or inspect it."
            : selected.length > 1
              ? "Review includes hidden checks. To inspect one disk, check only that disk."
              : `Inspect or review ${selected[0].name}.`;
  }
  function appendDisk() {
    const slot = slots.findIndex((_, index) => !plan.some((item) => item.slot === index));
    const row = find("disk-row").content.firstElementChild.cloneNode(true);
    const item = {
      slot,
      row,
      name: slots[slot],
      phase: "plan",
      check: row.querySelector("input"),
      source: row.querySelector("[data-source]"),
      mount: row.querySelector("[data-mount]"),
      remove: row.querySelector("button"),
    };
    row.querySelector("strong").textContent = item.name;
    for (const control of [item.source, item.mount, item.remove]) {
      const text =
        control.closest("label")?.querySelector("span").textContent ?? control.textContent;
      control.setAttribute("aria-label", `${text} for ${item.name}`);
    }
    item.mount.selectedIndex = Array.from(item.mount.options).findIndex(
      (option) => !plan.some((entry) => entry.mount.value === option.value),
    );
    item.check.checked = true;
    item.remove.addEventListener("click", () => {
      plan.splice(plan.indexOf(item), 1);
      explicitEmpty = !plan.length;
      if (explicitEmpty) filter.value = "";
      row.remove();
      update();
      add.focus();
    });
    plan.push(item);
    explicitEmpty = false;
    rows.append(row);
    filter.value = "";
    update();
    item.source.focus();
  }
  add.addEventListener("click", appendDisk);
  empty.addEventListener("click", () => {
    explicitEmpty = !explicitEmpty;
    update();
  });
  pair.addEventListener("click", () => {
    appendDisk();
    appendDisk();
    plan[0].source.focus();
  });
  rows.addEventListener("change", update);
  filter.addEventListener("input", update);
  find("reset-disks").addEventListener("click", () => {
    plan.length = 0;
    explicitEmpty = false;
    rows.replaceChildren();
    filter.value = "";
    update();
  });

  function describe(items) {
    dialog.querySelector("ul").replaceChildren(
      ...items.map((item) => {
        const row = document.createElement("li");
        const phase =
          item.phase === "plan"
            ? item.source.value === "new"
              ? "Create new"
              : "Locate existing"
            : phases[item.phase];
        row.textContent = `${label(item)} · ${phase}${item.row.hidden ? " (hidden)" : ""}`;
        return row;
      }),
    );
  }
  details.addEventListener("click", () => {
    const [item] = checked();
    const disk = file(item);
    const created = item.source.value !== "new" || !["plan", "pending"].includes(item.phase);
    find("disk-title").textContent = "Disk details";
    describe([item]);
    find("capacity").hidden = false;
    const cells = find("capacity").querySelectorAll("dd");
    cells[0].textContent = `${disk.max} GiB`;
    cells[1].textContent = created ? `${disk.allocated} GiB` : "Unconfirmed";
    cells[3].textContent = item.phase === "verified" ? `${disk.usable} GiB` : "Check access first";
    dialog.querySelector("output").textContent =
      item.phase === "verified" && !disk.usable
        ? "Connected, but full. Choose another destination for new files."
        : "Inspection makes no changes.";
    action.hidden = true;
    dialog.showModal();
  });
  close.addEventListener("click", () => dialog.close());

  // Only the reviewed items participate. Reopening the dialog derives the next
  // action from each disk's last result, including after an interrupted step.
  function advance(batch) {
    update();
    describe(batch);
    const at = (phase) => batch.filter((item) => item.phase === phase);
    const pending = at("pending");
    const fresh = at("plan").filter((item) => item.source.value === "new");
    const existing = at("plan").filter((item) => item.source.value !== "new");
    function offer(items, title, effect, result) {
      action.hidden = false;
      action.textContent = title;
      dialog.querySelector("output").textContent = `${items.map(identity).join(", ")} · ${effect}`;
      action.onclick = () => {
        for (const [index, item] of items.entries())
          item.phase = typeof result === "function" ? result(index) : result;
        advance(batch);
      };
    }
    if (pending.length)
      offer(
        pending,
        "Check creation",
        "Response missing. Look for each new file before trying again.",
        "located",
      );
    else if (existing.length)
      offer(
        existing,
        "Locate existing",
        "Confirm file IDs. Leave the contents unchanged.",
        "located",
      );
    else if (fresh.length)
      offer(
        fresh,
        "Simulate creation",
        "Create only the new files. Confirmation will be interrupted.",
        "pending",
      );
    else if (at("located").length)
      offer(
        at("located"),
        "Register files",
        "Add confirmed files to Harbour. Leave them disconnected.",
        "registered",
      );
    else if (at("paused").length)
      offer(
        at("paused"),
        "Recheck identity",
        "Connection interrupted. Compare the pending file ID and mount point with the plan.",
        "retry",
      );
    else if (at("retry").length)
      offer(
        at("retry"),
        "Resume pending only",
        "Identity matches. Keep other connections unchanged.",
        "connected",
      );
    else if (at("registered").length)
      offer(
        at("registered"),
        "Simulate connection",
        "Connect registered disks. A second connection pauses for recovery.",
        (index) => (index === 0 ? "connected" : "paused"),
      );
    else if (at("connected").length)
      offer(
        at("connected"),
        "Verify access",
        "Check the project user at each mount point.",
        "verified",
      );
    else {
      action.hidden = true;
      const full = batch.filter((item) => !file(item).usable);
      dialog.querySelector("output").textContent = full.length
        ? `Access verified. ${full.map(identity).join(", ")} full · 0 GiB usable.`
        : "Access verified. Inspect a single disk for usable space.";
      if (dialog.open) close.focus();
    }
  }
  review.addEventListener("click", () => {
    find("disk-title").textContent = "Review checked disks";
    find("capacity").hidden = true;
    advance(checked());
    dialog.showModal();
  });
  find("disk-help").hidden = true;
  find("disk-flow").hidden = find("reset-disks").hidden = false;
  update();
})();
