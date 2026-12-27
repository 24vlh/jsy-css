(() => {
  const root = document.getElementById("gateway");
  const elements = new Map(Array.from(root.querySelectorAll("[id]"), (el) => [el.id, el]));
  const get = (id) => elements.get(id);
  const admin = get("device-admin");
  const dialog = get("device-review");
  const role = get("practice-role");
  const hub = practiceGateway();
  const { device, active, blocked, point } = hub;
  const labels = {
    pending: "In progress",
    unknown: "Outcome unknown",
    reported: "Reported complete · Unverified",
    checked: "Service checked · Acceptance pending",
    verified: "Verified",
  };
  const checks = {
    unknown: "Inspect original attempt",
    reported: "Verify service",
    checked: "Accept recovery",
  };
  const verifyLabels = {
    create: "Verify local files",
    copy: "Verify external files",
    startup: "Verify startup",
    remove: "Verify removal",
    restore: "Check restored service",
  };
  const operations = Array.from(admin.querySelectorAll("[data-operation]"));
  const events = (name, detail) => root.dispatchEvent(new CustomEvent(name, { detail }));
  let view = "overview";
  let selected;
  let review;
  let deadline;
  let notifying = false;
  function show(id, text) {
    get(id).textContent = text;
  }
  function status(id, text, tone) {
    show(id, text);
    get(id).className = tone ? `jsy-status jsy-status--${tone}` : "jsy-status";
  }
  function receiptText(entry) {
    return `${entry.id} · ${entry.label} · ${labels[entry.phase]}`;
  }
  function trace(entry) {
    if (entry)
      events("gatewayreceipt", {
        id: entry.id,
        category: entry.category,
        text: receiptText(entry),
      });
  }
  function describeService() {
    const process = hub.relay();
    const publisher = device.publisher ? "Running" : "Stopped";
    const reason = blocked("publish");
    const stale = !device.connected;
    const pending = active();
    const restore = pending?.kind === "restore";
    show("relay-state", process);
    show("relay-evidence", `Last verified · ${device.relayTime}`);
    show(
      "device-finding",
      restore
        ? "Recovery needs verification"
        : stale
          ? "Gateway report is stale"
          : !device.installed
            ? "Relay installation removed"
            : !device.running
              ? "Publisher needs the relay"
              : !device.publisher
                ? "Publisher is stopped"
                : "Outside delivery remains unverified",
    );
    show(
      "device-cause",
      restore
        ? `${receiptText(pending)}. Check the original receipt.`
        : reason || "The relay is running. Local checks cannot establish outside access.",
    );
    show("follow-finding", restore ? "Inspect recovery" : "Inspect relay");
    status(
      "service-status",
      device.installed ? `Installed · 2.4.1 · ${process}` : "Removed · Settings retained",
      device.running ? "positive" : "warning",
    );
    show("service-startup", device.startup ? "Enabled" : "Disabled");
    show("service-readback", `${process} · ${device.relayTime}`);
    show(
      "service-proposal",
      pending?.category === "Service" ? pending.label : "No pending service change",
    );
    show(
      "service-block",
      blocked("relay") ||
        (device.publisher
          ? "Removal unavailable while the publisher uses this relay. Stop the publisher first."
          : !device.installed
            ? "Startup and removal unavailable. Reinstall to reuse the retained settings."
            : "A process change leaves the saved startup setting alone."),
    );
    show(
      "publisher-reason",
      `${publisher}. ${reason || (device.publisher ? "Using the relay. Outside delivery still needs a check." : "Relay running. The publisher can start independently.")}`,
    );
    for (const button of operations) {
      const kind = button.dataset.operation;
      button.disabled = !!blocked(kind);
      if (kind === "relay" || kind === "startup")
        button.textContent = `Review · ${hub.proposal(kind).label}`;
      if (kind === "publish") button.textContent = hub.proposal(kind).label;
    }
  }
  function describePoints() {
    const current = point();
    const pending = active();
    const choice = get("point-id");
    if (choice.options.length !== device.points.length)
      choice.replaceChildren(
        ...device.points.map(
          (p) =>
            new Option(
              `${p.id} · ${p.time} · ${p.scope ? hub.scopeName(p.scope) : "Manifest missing"}`,
              p.id,
            ),
        ),
      );
    choice.value = device.point;
    const destination = device.drive ? `Drive ${device.drive} connected.` : "No drive connected.";
    const local = current.scope
      ? `${current.id} · ${hub.scopeName(current.scope)} verified at ${current.time}.`
      : "Manifest missing. Files cannot be verified.";
    const external = hub.coverage(current);
    const recovery = current.accepted ? `Accepted · ${current.accepted}.` : "No accepted restore.";
    const open = pending?.source === current.id ? receiptText(pending) : "";
    show("local-status", local);
    show(
      "external-status",
      `${destination} ${external}. ${open && pending.kind === "copy" ? open : blocked("copy")}`,
    );
    show(
      "restore-status",
      `${recovery} ${open && pending.kind === "restore" ? open : blocked("restore")}`,
    );
    show(
      "point-note",
      blocked("create") || "The local point remains available if the external copy is interrupted.",
    );
    show("device-protection", `${current.id} · ${external}. ${destination}`);
  }
  function openReceipt(entry, fromFinding = false) {
    if (device.role !== "admin" || !device.receipts.includes(entry)) return;
    selected = entry;
    get("receipt-finding").hidden = !fromFinding;
    navigate("receipt");
    get("device-receipt").focus();
  }
  function describeReceipts() {
    show("device-count", String(device.receipts.length));
    get("receipt-empty").hidden = !!device.receipts.length;
    const pending = active();
    get("device-running").hidden = !pending || (view === "receipt" && selected === pending);
    const latest = device.receipts[0];
    get("device-last").hidden = !latest || !!pending || view === "receipt" || view === "receipts";
    if (latest) show("device-latest", receiptText(latest));
    if (pending) {
      show("device-progress", receiptText(pending));
      get("device-running").querySelector("progress").hidden = pending.phase !== "pending";
    }
    const history = get("device-history");
    for (const entry of device.receipts) {
      let button = history.querySelector(`[data-entry="${entry.id}"]`);
      if (!button) {
        const li = document.createElement("li");
        button = document.createElement("button");
        button.className = "jsy-button";
        button.type = "button";
        button.dataset.entry = entry.id;
        button.onclick = () => openReceipt(entry);
        li.append(button);
        history.prepend(li);
      }
      button.textContent = receiptText(entry);
    }
    if (!selected) return;
    const { id, phase, kind, impact, revision, trail } = selected;
    const closed = phase === "verified";
    const unavailable = hub.unavailable(selected);
    show("device-receipt", `${id} · ${selected.label}`);
    show("receipt-scope", `Gateway 01 · Reporting · Revision ${revision} · ${impact}`);
    status("receipt-phase", labels[phase], closed ? "positive" : "warning");
    get("receipt-wait").hidden = phase !== "pending";
    show(
      "receipt-next",
      closed
        ? "This attempt is closed. Later changes have their own receipts."
        : unavailable ||
            (phase === "unknown"
              ? "Inspect this attempt before considering another change."
              : phase === "checked"
                ? "The relay passed the service check. Accept this result to close recovery."
                : selected.checkFailed
                  ? "Check unavailable. Retry the check without repeating the change."
                  : selected.recovery),
    );
    get("receipt-check").hidden = closed || phase === "pending";
    get("receipt-check").disabled = !!unavailable;
    show(
      "receipt-check",
      phase === "reported" ? (verifyLabels[kind] ?? checks.reported) : (checks[phase] ?? "Verify"),
    );
    get("receipt-fail").hidden = phase !== "reported" || !!unavailable;
    get("device-trail").replaceChildren(
      ...trail.map((text) => {
        const li = document.createElement("li");
        li.textContent = text;
        return li;
      }),
    );
    show("device-return", selected.category === "Service" ? "Back to services" : "Back to backups");
  }
  function render() {
    status(
      "device-contact",
      device.connected ? "Connected" : "Contact lost · Stale",
      device.connected ? "positive" : "warning",
    );
    show("device-time", `Last report ${device.observed} · Review revision ${device.revision}`);
    show("device-refresh", device.connected ? "Refresh report" : "Reconnect");
    get("device-drop").hidden = !device.connected;
    describeService();
    describePoints();
    describeReceipts();
  }
  function navigate(name) {
    view = name;
    for (const panel of admin.querySelectorAll("[data-screen-panel]"))
      panel.hidden = panel.dataset.screenPanel !== view;
    for (const tab of get("device-sections").querySelectorAll("button"))
      tab.setAttribute(
        "aria-pressed",
        String(tab.dataset.screen === (view === "receipt" ? "receipts" : view)),
      );
    render();
  }
  for (const button of admin.querySelectorAll("[data-screen]"))
    button.onclick = () => navigate(button.dataset.screen);
  get("follow-finding").onclick = () => {
    if (active()?.kind === "restore") openReceipt(active(), true);
    else {
      navigate("services");
      get("device-sections").querySelector('[data-screen="services"]').focus();
    }
  };
  get("return-finding").onclick = () => {
    navigate("overview");
    get("follow-finding").focus();
  };
  get("receipt-finding").onclick = get("return-finding").onclick;
  get("inspect-protection").onclick = () => {
    navigate("backups");
    get("point-id").focus();
  };
  get("device-resume").onclick = () => openReceipt(active());
  get("device-latest").onclick = () => openReceipt(device.receipts[0]);
  root.addEventListener("gatewayopen", (event) =>
    openReceipt(device.receipts.find((entry) => entry.id === event.detail)),
  );
  get("device-return").onclick = () => {
    const service = selected.category === "Service";
    if (selected.source) device.point = selected.source;
    if (selected.created) device.point = selected.created;
    navigate(service ? "services" : "backups");
    get("device-sections").querySelector('[aria-pressed="true"]').focus();
  };
  function help(text) {
    show("info-text", text);
    get("device-info").showModal();
  }
  get("provider-help").onclick = () =>
    help(
      "The publisher sends reports through the relay. Installed software can be stopped. Start the relay and verify its process before starting the publisher. Stop the publisher before removing or restoring its provider.",
    );
  get("device-help").onclick = () =>
    help(
      device.role === "admin"
        ? "Start with the finding in Overview. Review a service or create a recovery point. A receipt records the attempt even when a reply goes missing. Reconnect and verify it before making another change. This simulation lasts until reload."
        : "This view uses a fixed public summary. An absent sample gives no measurement. A zero is an observed value.",
    );

  function expire() {
    clearTimeout(deadline);
    review = null;
    get("device-interrupt").checked = false;
    get("device-submit").disabled = true;
    get("device-expire").hidden = true;
    show(
      "device-deadline",
      "Review expired. Cancel and check the current device report before reviewing again.",
    );
    if (dialog.open) get("device-cancel").focus();
  }
  function notify(reason) {
    notifying = true;
    events("gatewayaccess", reason);
    notifying = false;
  }
  function connect(connected) {
    if (dialog.open) expire();
    hub.contact(connected);
    trace(active());
    render();
  }
  root.addEventListener("gatewaycontext", (event) => {
    if (!notifying) connect(event.detail);
  });
  get("device-refresh").onclick = () => {
    connect(true);
    notify();
  };
  get("device-drop").onclick = () => {
    connect(false);
    notify("unknown");
    get("device-refresh").focus();
  };
  for (const [id, key] of [
    ["point-drive", "drive"],
    ["point-id", "point"],
    ["point-scope", "scope"],
  ]) {
    get(id).onchange = () => {
      device[key] = get(id).value;
      if (dialog.open) expire();
      render();
    };
  }
  const identity = (proposal) =>
    `Gateway 01 · Reporting · Administrator · Revision ${proposal.revision}`;
  function matchesReview() {
    return (
      review &&
      role.value === "admin" &&
      get("device-intent").textContent === review.label &&
      get("device-identity").textContent === identity(review) &&
      get("device-impact").textContent === review.impact &&
      get("device-recovery").textContent === review.recovery &&
      get("point-id").value === device.point &&
      get("point-drive").value === device.drive &&
      get("point-scope").value === device.scope
    );
  }
  for (const button of operations)
    button.onclick = () => {
      const kind = button.dataset.operation;
      if (blocked(kind) || dialog.open) return;
      review = { ...hub.proposal(kind), until: Date.now() + 120000 };
      show("device-intent", review.label);
      show("device-identity", identity(review));
      show("device-impact", review.impact);
      show("device-recovery", review.recovery);
      show("device-deadline", "Simulation only · Review valid for two minutes.");
      get("device-interrupt").checked = false;
      get("device-submit").disabled = get("device-expire").hidden = false;
      deadline = setTimeout(expire, 120000);
      dialog.showModal();
      get("device-intent").focus();
    };
  get("device-expire").onclick = expire;
  get("device-cancel").onclick = () => dialog.close();
  dialog.addEventListener("close", () => {
    if (!dialog.open) {
      clearTimeout(deadline);
      review = null;
    }
  });
  get("device-submit").onclick = () => {
    if (!dialog.open) return;
    const entry = matchesReview() && hub.submit(review);
    if (!entry) {
      expire();
      return;
    }
    const lost = get("device-interrupt").checked;
    review = null;
    clearTimeout(deadline);
    dialog.close();
    trace(entry);
    openReceipt(entry);
    setTimeout(() => {
      if (entry.phase !== "pending") return;
      hub.finish(entry, lost);
      if (lost) notify("unknown");
      trace(entry);
      render();
    }, 900);
  };
  function check(failed) {
    if (!selected || hub.unavailable(selected)) return;
    hub.check(selected, failed);
    trace(selected);
    render();
    if (selected.phase === "verified") get("device-return").focus();
  }
  get("receipt-check").onclick = () => check(false);
  get("receipt-fail").onclick = () => check(true);
  function session() {
    if (dialog.open) dialog.close();
    if (get("device-info").open) get("device-info").close();
    show("info-text", "");
    expire();
    device.role = role.value;
    const privileged = device.role === "admin";
    get("public-report").hidden = device.role !== "observer";
    get("device-expired").hidden = device.role !== "expired";
    get("device-help").hidden = device.role === "expired";
    if (privileged) {
      if (!admin.isConnected) root.append(admin, dialog);
      admin.hidden = false;
      navigate("overview");
    } else {
      admin.remove();
      dialog.remove();
    }
    events("gatewayrole", device.role);
    notify(privileged ? (device.connected ? undefined : "unknown") : "access");
  }
  role.onchange = session;
  window.addEventListener("hashchange", () => {
    if (location.hash === "#public-report" && device.role !== "observer") {
      role.value = "observer";
      session();
      role.focus();
    }
  });
  get("device-access").hidden = false;
  role.value = location.hash === "#public-report" ? "observer" : "admin";
  session();
})();
