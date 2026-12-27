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
  const context = find("[data-context]");
  const connected = () => context.dataset.allowed === "true";
  if (!context.dataset.epoch) continue;
  const demo = root.closest("[data-transfer-demo]");
  const failures = new Map();
  let active;
  let serial = 0;
  let current = records[0];

  function inspect(item) {
    current = item;
    for (const record of records) {
      record.article.hidden = record !== current;
      if (record === item) record.link.setAttribute("aria-current", "true");
      else record.link.removeAttribute("aria-current");
    }
    find(".jsy-panel-layout__detail").hidden = !current;
  }

  function updateCount() {
    const checked = selected();
    const hidden = checked.filter((item) => !visible(item)).length;
    count.textContent = `${checked.length} selected${hidden ? ` · ${hidden} hidden` : ""}`;
    clear.disabled = checked.length === 0;
    review.disabled = clear.disabled || !connected() || Boolean(active) || failures.size > 0;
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
      find(".jsy-panel-layout__detail").scrollTop = 0;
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
  if (demo) for (const item of records.slice(0, 4)) item.box.checked = true;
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
  const title = find("#copy-title");
  const inspectTransfer = find("[data-inspect]");
  const recover = find("[data-recovery]");
  const failedList = find("[data-failed]");
  const retry = find("[data-retry]");
  const interrupted = find("[data-interrupt]");
  const total = find("[data-total]");
  const initialArchives = new Map(archives);
  let draft;
  let retrying = false;
  const requested = () =>
    retrying
      ? [...failedList.querySelectorAll("input:checked")].map(
          (box) => failures.get(box.value).record,
        )
      : selected();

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
    const scenario = group.querySelector("[data-scenario]");
    if (demo && !serial) scenario.value = ["verify", "fail", "fail", "lost"][index] ?? "verify";
    const prior = failures.get(record.id);
    if (retrying && prior && conflict && !filed) {
      action.value = prior.action;
      if (prior.action === "rename") input.value = prior.name;
    }
    entries.append(group);
    return { record, action, input, error, conflict, filed, scenario };
  }

  function prepare() {
    if (!connected()) return;
    if (retrying) destination.value = failures.values().next().value.target;
    destination.disabled = retrying;
    const target = destination.value;
    const inventory = archives.get(target);
    entries.replaceChildren();
    find("[data-inventory]").textContent = inventory.length
      ? `Already here · ${inventory.map((item) => `${item.name} (${item.version})`).join(", ")}`
      : "This destination is empty.";
    draft = {
      target,
      inventory,
      epoch: context.dataset.epoch,
      connection: context.dataset.targetName,
      rows: requested().map((record, index) => entry(record, inventory, index)),
    };
    const note = find("[data-retry-note]");
    note.hidden = !retrying;
    if (retrying)
      note.textContent =
        "Retrying only selected failures from " +
        [
          ...new Set(draft.rows.map(({ record }) => `transfer ${failures.get(record.id).attempt}`)),
        ].join(", ") +
        ".";
    compete.hidden = false;
    reload.hidden = true;
    check();
  }

  function check() {
    const { target, inventory, rows } = draft;
    const chosen = requested();
    const expired =
      !connected() ||
      draft.epoch !== context.dataset.epoch ||
      draft.connection !== context.dataset.targetName;
    if (
      expired ||
      target !== destination.value ||
      inventory !== archives.get(target) ||
      chosen.length !== rows.length ||
      rows.some(
        ({ record }, index) =>
          chosen[index] !== record ||
          record.link.querySelector("small").textContent !== record.version,
      )
    ) {
      summary.textContent = !connected()
        ? "Target changed. Restore the original connection before reviewing."
        : "The connection, destination or selection changed. Refresh the review before copying.";
      updateCount();
      reload.hidden = !connected();
      compete.hidden = true;
      copy.disabled = true;
      return;
    }
    const changes = [];
    let unresolved = 0;
    for (const { action, input, record, conflict, error, scenario } of rows) {
      scenario.disabled = !action.value || action.value === "skip";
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

  function openReview(failed) {
    if (!connected() || active || dialog.open) return;
    retrying = failed;
    prepare();
    dialog.showModal();
    find("#destination-title").focus();
    dialog.scrollTop = 0;
  }
  if (demo) destination.value = "Handoff";
  review.addEventListener("click", () => openReview(false));
  retry.addEventListener("click", () => openReview(true));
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
    (retrying ? (entries.querySelector("select:enabled") ?? copy) : destination).focus();
  });

  function updateActions() {
    updateCount();
    retry.disabled = Boolean(active) || !connected() || !failedList.querySelector("input:checked");
    inspectTransfer.disabled = !connected();
  }

  function recovery() {
    recover.hidden = !failures.size || Boolean(active);
    failedList.replaceChildren();
    for (const [id, item] of failures) {
      const label = document.createElement("label");
      label.className = "jsy-choice";
      const box = document.createElement("input");
      box.className = "jsy-checkbox";
      box.type = "checkbox";
      box.value = id;
      label.append(box, `${item.name} · ${item.record.version} · transfer ${item.attempt}`);
      failedList.append(label);
    }
    updateActions();
  }

  failedList.addEventListener("change", updateActions);
  find("[data-finish]").addEventListener("click", () => {
    failures.clear();
    recovery();
    title.focus();
  });
  context.addEventListener("contextchange", ({ detail }) => {
    updateActions();
    interrupted.hidden = true;
    if (dialog.open) {
      check();
      (connected() ? reload : dialog.querySelector("[data-restore-target]")).focus();
    } else if (detail.local) {
      if (!connected()) context.querySelector("[data-restore-target]").focus();
      else if (receipt.hidden) search.focus();
      else title.focus();
    }
  });

  function describe(item) {
    const { record, name, action, result, replaced, filed } = item;
    const alias = action === "rename" ? ` as ${name}` : "";
    const outcome = {
      queued: "queued",
      copying: "copying",
      verified: replaced ? `replaced ${replaced}` : "added",
      skipped: filed ? `skipped (already copied as ${name})` : "skipped",
      lost: "pending inspection",
      failed: "failed before copying",
      blocked: "not copied (review expired)",
    }[result];
    return {
      id: record.id,
      source: record.name,
      version: record.version,
      name,
      action,
      replaced: result === "verified" ? replaced : null,
      result,
      outcome: `${alias} · ${record.version} ${outcome}`,
    };
  }

  function render(run) {
    const items = run.items.map(describe);
    const count = (state) => items.filter((item) => item.result === state).length;
    const verified = count("verified");
    const unknown = count("lost");
    const failed = count("failed") + count("blocked");
    const running = count("queued") + count("copying");
    const done = total.max - running;
    total.value = done;
    find("[data-total-label]").textContent = [
      `${done} of ${total.max} processed`,
      `${verified} verified`,
      failed && `${failed} failed`,
      unknown && `${unknown} pending inspection`,
    ]
      .filter(Boolean)
      .join(" · ");
    title.textContent = running
      ? `Copying to ${run.target}`
      : unknown
        ? `Inspect transfer to ${run.target}`
        : failed
          ? `Transfer to ${run.target} · ${failed} failed`
          : `Copied to ${run.target} · ${verified} of ${items.length}`;
    receipt.className = running
      ? "jsy-notice"
      : `jsy-notice jsy-notice--${failed || unknown ? "warning" : "success"}`;
    const reference = `Transfer ${run.id} · ${run.connection}${run.retry}`;
    find("[data-transfer]").textContent = reference;
    receipt.querySelector("ul").replaceChildren(
      ...items.map((item) => {
        const line = document.createElement("li");
        const message = document.createElement("span");
        message.textContent = item.source + item.outcome;
        line.append(message);
        line.dataset.state = item.result;
        if (item.result !== "skipped") {
          const container = document.createElement("div");
          container.className = "jsy-outcomes__progress";
          const bar = document.createElement("progress");
          bar.className = "jsy-progress";
          bar.setAttribute("aria-label", `${item.source} · copy and verification`);
          bar.max = 2;
          bar.value =
            item.result === "verified" ? 2 : ["copying", "lost"].includes(item.result) ? 1 : 0;
          container.append(bar);
          line.append(container);
        }
        return line;
      }),
    );
    receipt.hidden = false;
    receipt.setAttribute("aria-busy", String(Boolean(running)));
    interrupted.hidden = !running || !connected() || run.epoch !== context.dataset.epoch;
    inspectTransfer.hidden = running > 0 || !unknown;
    inspectTransfer.parentElement.hidden = inspectTransfer.hidden;
    if (!running) {
      if (!unknown) active = null;
      recovery();
    }
    root.dispatchEvent(
      new CustomEvent(running ? "transferprogress" : "filed", {
        bubbles: true,
        detail: {
          id: run.id,
          reference,
          destination: run.target,
          title: title.textContent,
          items,
          pending: Boolean(unknown || running),
        },
      }),
    );
  }

  function verify(run, item) {
    const observed = archives
      .get(run.target)
      .find(
        (copy) =>
          copy.attempt === run.id &&
          copy.id === item.record.id &&
          copy.version === item.record.version &&
          copy.name === item.name,
      );
    item.result = observed ? "verified" : "lost";
    if (observed) item.record.box.checked = false;
  }

  // An inspection only reads evidence for this attempt. It never schedules a copy.
  inspectTransfer.addEventListener("click", () => {
    const run = active;
    if (
      !run ||
      inspectTransfer.hidden ||
      !connected() ||
      run.connection !== context.dataset.targetName
    )
      return;
    for (const item of run.items) if (item.result === "lost") verify(run, item);
    render(run);
    title.focus();
  });

  async function execute(run) {
    for (const item of run.items) {
      if (item.result !== "queued") continue;
      if (connected() && run.epoch === context.dataset.epoch) {
        item.result = "copying";
        render(run);
        await new Promise((resolve) => setTimeout(resolve, 600));
      }
      if (active !== run) return;
      const { record, name } = item;
      if (
        !connected() ||
        run.epoch !== context.dataset.epoch ||
        run.connection !== context.dataset.targetName ||
        archives.get(run.target) !== run.inventory ||
        record.link.querySelector("small").textContent !== record.version
      ) {
        item.result = "blocked";
      } else if (item.scenario === "fail") {
        item.result = "failed";
      } else {
        const next = run.inventory.filter((entry) => entry !== item.replace);
        next.push({ id: record.id, name, version: record.version, attempt: run.id });
        archives.set(run.target, next);
        run.inventory = next;
        if (item.scenario === "lost") item.result = "lost";
        else verify(run, item);
      }
      if (item.result === "failed" || item.result === "blocked") failures.set(record.id, item);
      updateCount();
    }
    render(run);
  }

  copy.addEventListener("click", () => {
    if (!dialog.open || active) return;
    const changes = check();
    if (!changes) return;
    const { target, inventory, epoch } = draft;
    const id = ++serial;
    const previous = new Set();
    const items = draft.rows.map(({ record, action, filed, scenario }) => {
      const change = changes.find((item) => item.record === record);
      if (change && retrying) {
        previous.add(failures.get(record.id).attempt);
        failures.delete(record.id);
      }
      return {
        record,
        target,
        attempt: id,
        action: action.value,
        filed,
        name: change?.name ?? filed?.name ?? null,
        replace: change?.replace,
        replaced: change?.replace?.version ?? null,
        scenario: scenario.value,
        result: change ? "queued" : "skipped",
      };
    });
    active = {
      id,
      target,
      inventory,
      epoch,
      items,
      connection: draft.connection,
      retry: previous.size ? ` · retry of ${[...previous].join(", ")}` : "",
    };
    dialog.close();
    total.max = changes.length;
    recovery();
    execute(active);
    title.focus();
  });

  tools.addEventListener("reset", () => {
    active = null;
    serial = 0;
    dialog.close();
    failures.clear();
    for (const [target, inventory] of initialArchives) archives.set(target, inventory);
    receipt.hidden = interrupted.hidden = true;
    requestAnimationFrame(() => {
      destination.value = demo ? "Handoff" : destination.options[0].value;
      if (demo) for (const item of records.slice(0, 4)) item.box.checked = true;
      updateCount();
    });
  });
  tools.hidden = false;
}
