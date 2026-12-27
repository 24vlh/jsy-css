// Fictional scheduling service. Each workspace owns its records and attempt history.
(() => {
  const root = document.getElementById("admin-space").closest(".jsy");
  const get = (id) => root.querySelector(`#${id}`);
  const space = get("admin-space");
  const account = get("admin-account");
  const query = get("find-report");
  const team = get("team");
  const proof = get("proof");
  let checked;
  const states = {
    pending: "Submitted",
    verified: "Verified",
    busy: "Busy",
    ready: "Ready to retry",
    retried: "Retried",
    unknown: "Unknown",
    reported: "Needs verification",
  };
  function workspace(name, names) {
    return {
      name,
      revision: 1,
      selection: new Set([1, 2, 4].map((number) => `${name[0]}0${number}`)),
      attempts: [],
      rows: names.map((title, i) => ({
        id: `${name[0]}0${i + 1}`,
        title,
        team: i % 2 ? "Studio" : "Field",
        value: "Daily",
        at: "09:00",
        latest: null,
      })),
    };
  }
  let spaces;
  let page;
  let visible;
  let draft;
  let receipt;
  let timer;
  let sequence;
  let tick;
  const current = () => spaces[space.value];
  const admin = () => account.value === "editor";
  const name = (row) => `${row.title} · ${row.id}`;
  const confirmed = (row) => `${row.value} · ${row.at}`;
  const result = (row) => (row.latest ? states[row.latest.state] : "Available");
  const selected = () => current().rows.filter((row) => checked.has(row.id));
  const attempts = () => current().attempts.filter((entry) => entry.owner === account.value);
  const title = (entry) => `${entry.account} · ${entry.target.name} · Revision ${entry.revision}`;
  function timestamp() {
    const date = new Date(Date.UTC(2026, 0, 1, 9, ++tick));
    return date.toISOString().slice(11, 16);
  }
  function record(message) {
    receipt.events.unshift(`${timestamp()} · ${message}`);
  }
  function badge(node, state) {
    const tone =
      state === "verified"
        ? "positive"
        : ["busy", "unknown", "reported"].includes(state)
          ? "warning"
          : "";
    node.className = tone ? `jsy-status jsy-status--${tone}` : "jsy-status";
  }

  function view(id, heading) {
    for (const panel of ["reports", "activity-list", "schedule-review", "receipt"])
      get(panel).hidden = panel !== id;
    get("schedules").setAttribute(
      "aria-pressed",
      String(id === "reports" || id === "schedule-review"),
    );
    get("activity").setAttribute(
      "aria-pressed",
      String(id === "activity-list" || id === "receipt"),
    );
    get("attempt-count").textContent = String(attempts().length);
    if (heading) get(heading).focus();
  }
  function counts() {
    const hidden = selected().filter((row) => !visible.includes(row)).length;
    get("admin-count").textContent = `${checked.size} checked · ${hidden} outside this page`;
    get("drop-hidden").disabled = !hidden;
    get("prepare").disabled = !checked.size;
  }
  function inspect(row) {
    const dialog = get("report-detail");
    get("report-name").textContent = name(row);
    const values = [
      current().name,
      confirmed(row),
      row.latest ? "Weekly on Monday" : "No change",
      result(row),
    ];
    dialog.querySelectorAll("dd").forEach((item, index) => {
      item.textContent = values[index];
    });
    dialog.showModal();
  }
  function rowFor(row) {
    const tr = get("report-row").content.firstElementChild.cloneNode(true);
    tr.dataset.report = row.id;
    const input = tr.querySelector("input");
    input.setAttribute("aria-label", `Select ${name(row)}`);
    input.checked = checked.has(row.id);
    input.disabled = !admin() || !!row.latest;
    input.addEventListener("change", () => {
      if (input.checked) checked.add(row.id);
      else checked.delete(row.id);
      counts();
    });
    const details = tr.querySelector("button");
    details.querySelector("span").textContent = name(row);
    details.addEventListener("click", () => inspect(row));
    tr.querySelector("[data-team]").textContent = row.team;
    tr.querySelector("[data-last]").textContent = confirmed(row);
    const status = tr.querySelector(".jsy-status");
    status.textContent = result(row);
    badge(status, row.latest?.state);
    return tr;
  }
  function table() {
    const search = query.value.trim().toLowerCase();
    const rows = current().rows.filter(
      (row) => (!team.value || row.team === team.value) && name(row).toLowerCase().includes(search),
    );
    const pages = Math.ceil(rows.length / 3);
    visible = rows.slice(page * 3, page * 3 + 3);
    get("report-rows").replaceChildren(...visible.map(rowFor));
    get("prev-page").disabled = !page;
    get("next-page").disabled = page + 1 >= pages;
    get("result-count").textContent = rows.length
      ? `${rows.length} reports · Page ${page + 1} of ${pages}`
      : "No matches. Try clearing the filters.";
    get("batch").hidden = !admin();
    counts();
  }
  function filter() {
    page = 0;
    table();
  }
  function resetFilters() {
    query.value = team.value = "";
    filter();
  }
  query.addEventListener("input", filter);
  team.addEventListener("change", filter);
  get("reset-filter").onclick = resetFilters;
  get("next-page").onclick = () => {
    page++;
    table();
    if (get("next-page").disabled) get("prev-page").focus();
  };
  get("prev-page").onclick = () => {
    page--;
    table();
    if (!page) get("next-page").focus();
  };
  get("drop-hidden").onclick = () => {
    for (const row of selected()) if (!visible.includes(row)) checked.delete(row.id);
    counts();
    (checked.size ? get("prepare") : query).focus();
  };

  function clearProof() {
    proof.value = "";
    proof.removeAttribute("aria-invalid");
    get("proof-error").textContent = "";
  }
  function discard() {
    clearTimeout(timer);
    clearProof();
    draft = null;
  }
  function schedules() {
    discard();
    receipt = null;
    table();
    view("reports");
  }
  get("schedules").onclick = schedules;
  get("cancel-review").onclick = () => {
    schedules();
    get("schedules").focus();
  };
  root.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && draft) get("cancel-review").click();
  });

  // A workspace switch invalidates the old decision, even on a round trip.
  function valid() {
    return (
      draft &&
      !draft.expired &&
      admin() &&
      draft.owner === account.value &&
      draft.target === current() &&
      draft.revision === current().revision &&
      Date.now() < draft.until &&
      draft.rows.every(
        (row) =>
          current().rows.includes(row) &&
          (draft.retry ? row.latest === draft.retry && draft.retry.state === "ready" : !row.latest),
      )
    );
  }
  function expire(reason) {
    if (!draft) return;
    clearTimeout(timer);
    draft.expired = true;
    get("review-revision").textContent = `${draft.rows.length} selected · Review expired`;
    clearProof();
    proof.disabled = get("apply-schedule").disabled = true;
    get("expire-review").hidden = get("change-revision").hidden = true;
    get("refresh-review").hidden = current() !== draft.target || !admin();
    get("review-state").textContent = reason;
    badge(get("review-state"), "unknown");
  }
  function prepare(rows, retry = null) {
    if (!admin() || !rows.length) return;
    discard();
    const target = current();
    draft = {
      owner: account.value,
      account: "Rook",
      target,
      revision: target.revision,
      rows,
      retry,
      until: Date.now() + 120000,
    };
    get("review-name").textContent = retry
      ? `Review retry for ${retry.attempt}`
      : "Review weekly delivery";
    get("review-origin").textContent = title(draft);
    get("review-items").replaceChildren(
      ...rows.map((row) => {
        const li = document.createElement("li");
        li.textContent = `${name(row)} · ${confirmed(row)} → Weekly${!retry && !visible.includes(row) ? " (outside page)" : ""}`;
        return li;
      }),
    );
    get("review-revision").textContent =
      `${rows.length} selected · Fresh review · Valid for two minutes`;
    get("review-state").textContent = retry
      ? "Only the corrected report will run."
      : rows.length >= 3
        ? "In this exercise the second report will be busy and the third will lose its reply."
        : rows.length === 2
          ? "In this exercise the second report will be busy."
          : "One scheduled report will change.";
    badge(get("review-state"));
    get("proof-label").textContent = "Type WEEKLY to confirm";
    proof.disabled = get("apply-schedule").disabled = false;
    get("expire-review").hidden = get("change-revision").hidden = false;
    get("refresh-review").hidden = true;
    view("schedule-review", "review-name");
    timer = setTimeout(() => expire("Review expired. Check the current values again."), 120000);
  }
  get("prepare").onclick = () => prepare(selected());
  get("refresh-review").onclick = () => {
    if (draft?.target === current()) prepare(draft.rows, draft.retry);
  };
  get("change-revision").onclick = () => {
    current().revision++;
    expire(`Newer settings found · Revision ${current().revision}. Review again.`);
    get("refresh-review").focus();
  };
  get("expire-review").onclick = () => {
    expire("Review expired. Check the current values again.");
    get("refresh-review").focus();
  };
  proof.oninput = () => {
    proof.removeAttribute("aria-invalid");
    get("proof-error").textContent = "";
  };
  get("apply-schedule").onclick = () => {
    if (!valid()) {
      expire("Review expired. Check the current values again.");
      return;
    }
    if (proof.value !== "WEEKLY") {
      proof.setAttribute("aria-invalid", "true");
      get("proof-error").textContent = "Enter WEEKLY exactly.";
      proof.focus();
      return;
    }
    const { owner, account, target, revision, rows, retry } = draft;
    discard();
    const id = `R${++sequence}`;
    const items = rows.map((row) => ({ row, attempt: id, state: "pending" }));
    const entry = {
      id,
      owner,
      account,
      target,
      revision,
      items,
      events: [],
      parent: retry?.attempt,
    };
    if (retry) {
      retry.state = "retried";
      retry.next = id;
    }
    for (const item of items) {
      item.row.latest = item;
      checked.delete(item.row.id);
    }
    target.attempts.unshift(entry);
    target.revision++;
    receipt = entry;
    record(retry ? `Submitted retry of ${retry.attempt}` : "Submitted weekly delivery");
    table();
    openReceipt(entry);
  };
  function summary(entry) {
    const count = (state) => entry.items.filter((item) => item.state === state).length;
    return Object.entries(states)
      .filter(([key]) => count(key))
      .map(([key, label]) => `${count(key)} ${label.toLowerCase()}`)
      .join(" · ");
  }
  function button(text, run) {
    const control = document.createElement("button");
    control.type = "button";
    control.className = "jsy-button";
    control.textContent = text;
    control.onclick = run;
    return control;
  }
  function activity() {
    discard();
    receipt = null;
    get("no-receipts").hidden = !!attempts().length;
    get("attempts").replaceChildren(
      ...attempts().map((entry) => {
        const li = document.createElement("li");
        const time = document.createElement("time");
        time.textContent = entry.events[0].slice(0, 5);
        const label = `${entry.id} · ${entry.target.name} · ${summary(entry)}`;
        li.append(
          time,
          button(label, () => openReceipt(entry)),
        );
        return li;
      }),
    );
    view("activity-list", "history-title");
  }
  get("activity").onclick = get("close-receipt").onclick = activity;
  function openReceipt(entry) {
    if (!attempts().includes(entry)) return;
    discard();
    receipt = entry;
    get("receipt-log").open = false;
    get("receipt-name").textContent =
      `Receipt ${entry.id}${entry.parent ? ` · Retry of ${entry.parent}` : ""}`;
    get("receipt-target").textContent = `${title(entry)} · Weekly on Monday`;
    renderReceipt();
    view("receipt", "receipt-name");
  }
  function renderReceipt(message = "") {
    get("receipt-count").textContent = summary(receipt);
    get("receipt-items").replaceChildren(...receipt.items.map(outcome));
    get("receipt-message").textContent = message;
    get("results").hidden = !receipt.items.some((item) => item.state === "pending");
    get("receipt-log")
      .querySelector("ol")
      .replaceChildren(
        ...receipt.events.map((text) => {
          const li = document.createElement("li");
          li.textContent = text;
          return li;
        }),
      );
  }
  function change(item, state, reason) {
    item.state = state;
    if (state === "verified") {
      item.row.value = "Weekly";
      item.row.at = timestamp();
    }
    record(`${name(item.row)} · ${reason}`);
  }
  get("results").onclick = () => {
    if (!attempts().includes(receipt)) return;
    receipt.items.forEach((item, index) => {
      if (item.state !== "pending") return;
      if (index === 1) change(item, "busy", "Busy. No change made.");
      else if (index === 2) change(item, "unknown", "Reply missing.");
      else change(item, "verified", "Read back weekly delivery.");
    });
    renderReceipt("Last verified values change only after a successful read-back.");
    get("receipt-name").focus();
  };
  function outcome(item) {
    const li = document.createElement("li");
    const { row, state } = item;
    li.dataset.outcome = row.id;
    const heading = document.createElement("strong");
    heading.textContent = name(row);
    const status = document.createElement("span");
    badge(status, state);
    status.textContent = states[state];
    const last = document.createElement("small");
    last.textContent = item.next
      ? `See ${item.next} for the latest result.`
      : `Last verified · ${confirmed(row)}`;
    li.append(heading, status, last);
    const actions = document.createElement("div");
    actions.className = "jsy-cluster";
    function option(label, run) {
      actions.append(
        button(label, () => {
          if (
            !attempts().includes(receipt) ||
            !receipt.items.includes(item) ||
            item.state !== state
          )
            return;
          run();
        }),
      );
    }
    function finish(message) {
      renderReceipt(message);
      const updated = get("receipt-items").querySelector(`[data-outcome="${row.id}"] button`);
      (updated ?? get("close-receipt")).focus();
    }
    if (state === "busy")
      option("Check availability", () => {
        change(item, "ready", "No longer busy. Eligible for a new review.");
        finish("Review the corrected report separately.");
      });
    if (state === "ready") option("Review retry", () => prepare([row], item));
    if (state === "retried")
      option(`Open ${item.next}`, () =>
        openReceipt(attempts().find((entry) => entry.id === item.next)),
      );
    if (state === "unknown") {
      function accept(response) {
        if (
          response.id !== receipt.id ||
          response.workspace !== current().name ||
          response.report !== row.id ||
          response.revision !== receipt.revision
        ) {
          finish("Unrelated response ignored. The original outcome remains unknown.");
          return;
        }
        change(item, "reported", "Completion reported. Verification outstanding.");
        finish("Read the schedule again before treating this change as verified.");
      }
      const response = {
        id: receipt.id,
        workspace: current().name,
        report: row.id,
        revision: receipt.revision,
      };
      option("Receive matching report", () => accept(response));
      option("Simulate wrong target", () => accept({ ...response, report: "X99" }));
    }
    if (state === "reported") {
      option("Verify schedule", () => {
        change(item, "verified", "Weekly delivery verified.");
        finish(`${name(row)} · Verified weekly on Monday.`);
      });
      option("Simulate failed check", () => {
        record(`${name(row)} · Verification unavailable.`);
        finish("Check unavailable. The previous observation is still shown.");
      });
    }
    if (actions.childElementCount) li.append(actions);
    return li;
  }
  function contextChanged() {
    const signedOut = account.value === "offline";
    get("admin-notice").textContent = signedOut
      ? "View cleared. Sign-out confirmation unavailable."
      : admin()
        ? `${current().name} · Practice only · No messages will be sent.`
        : "View only. An administrator can change delivery. Activity belongs to the submitting account.";
    get("admin-tools").hidden = signedOut;
    space.disabled = signedOut;
    checked = admin() ? current().selection : new Set();
    get("attempts").replaceChildren();
    get("receipt-items").replaceChildren();
    get("receipt-log").querySelector("ol").replaceChildren();
    get("receipt-name").textContent = "Change receipt";
    for (const id of ["receipt-count", "receipt-target", "receipt-message"])
      get(id).textContent = "";
    get("report-name").textContent = "Report details";
    for (const field of get("report-detail").querySelectorAll("dd")) field.textContent = "";
    resetFilters();
    get("attempt-count").textContent = String(attempts().length);
    if (draft && draft.owner === account.value) {
      expire(
        current() === draft.target
          ? "Workspace restored. Review the selection again."
          : "Workspace changed. Return to the original workspace for a new review.",
      );
      return;
    }
    get("review-items").replaceChildren();
    get("review-origin").textContent = "";
    get("review-name").textContent = "Review weekly delivery";
    schedules();
    if (signedOut) {
      get("reports").hidden = true;
      get("report-rows").replaceChildren();
    }
  }
  function reset() {
    discard();
    spaces = {
      harbour: workspace("Harbour · H14", [
        "Water levels",
        "Tide watch",
        "Bridge traffic",
        "Wind forecast",
        "Pier traffic",
        "Dock notices",
      ]),
      lagoon: workspace("Lagoon · L28", [
        "Rain gauge",
        "Channel depth",
        "Beach access",
        "Shore counts",
        "Reef survey",
        "Port notices",
      ]),
    };
    tick = 0;
    sequence = 100;
    account.value = "editor";
    space.value = "harbour";
    contextChanged();
  }
  account.onchange = space.onchange = contextChanged;
  get("restart-admin").onclick = reset;
  get("admin-help").hidden = true;
  get("admin-app").hidden = false;
  reset();
})();
