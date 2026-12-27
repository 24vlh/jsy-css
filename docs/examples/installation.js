// The manual owns a disposable draft. Import only the three built-in examples.
(() => {
  const root = document.getElementById("routes").closest(".jsy");
  const get = (id) => document.getElementById(id);
  const routes = get("routes");
  const source = get("source-plan");
  const ready = get("ready");
  const name = get("kit-name");
  const disks = get("extra-disks");
  const review = get("review-status");
  const approve = get("approve-plan");
  const plans = {
    pair: { name: "Harbour", disks: ["Basin", "Pier"] },
    empty: { name: "Shore", disks: [] },
    conflict: { name: "Estuary", disk: "Pier", disks: ["Basin"] },
    unknown: { name: "Quay", disks: [], pool: "East" },
  };
  const choices = { empty: [], one: ["Basin"], pair: ["Basin", "Pier"] };
  let imported;
  let accepted = false;
  let checked = false;
  let expired = false;

  function describe(plan) {
    return `${plan.name} · ${plan.disks.length} extra ${plan.disks.length === 1 ? "disk" : "disks"}${plan.disks.length ? ` · ${plan.disks.join(", ")}` : ""}`;
  }
  function update() {
    const route = routes.querySelector(":checked").value;
    for (const link of root.querySelectorAll(
      '[data-pane="setup"] a[href="#manual-plan"], [data-pane="setup"] a[href="#plan-file"]',
    )) {
      link.hidden = link.hash !== `#${route}`;
    }
    const manual = route === "manual-plan";
    const plan = manual
      ? { name: name.value.trim(), disks: choices[disks.value] }
      : accepted && plans[imported];
    get("summary-plan").textContent = !plan
      ? "No current import"
      : !plan.name
        ? "Kit name missing"
        : (manual ? "Manual entry · " : "Imported plan · ") + describe(plan);
    const issue = expired
      ? "Review expired. Check the prerequisites again."
      : !plan
        ? "Import a valid plan or restore the last valid one."
        : !plan.name
          ? "Enter a kit name before review."
          : !ready.checked
            ? "Check that both gauges are available first."
            : "";
    approve.disabled = Boolean(issue) || checked;
    get("expire-plan").hidden = !checked;
    get("expire-away").hidden = !checked;
    review.className = `jsy-status${issue ? " jsy-status--warning" : ""}`;
    review.textContent =
      issue ||
      (checked
        ? "Review recorded for this draft. Nothing was installed."
        : "Ready for review. Nothing has run.");
  }
  function edit() {
    checked = false;
    update();
  }
  function chooseSource() {
    accepted = false;
    get("original-plan").textContent = JSON.stringify(plans[source.value], null, 2);
    get("import-status").textContent = "Preview only. Import to use this plan.";
    get("restore-plan").hidden = !imported;
    edit();
  }
  function accept() {
    const plan = plans[source.value];
    const unsupported = Object.keys(plan).find((key) => !["name", "disks"].includes(key));
    if ("disk" in plan && "disks" in plan) {
      get("import-status").textContent =
        "Conflict. Both disk and disks are present. Choose one source. The draft is unchanged.";
      accepted = false;
    } else if (unsupported) {
      get("import-status").textContent =
        `Unsupported field “${unsupported}”. The draft is unchanged.`;
      accepted = false;
    } else {
      imported = source.value;
      accepted = true;
      get("import-status").textContent = "Imported into the example.";
    }
    get("retained").textContent = imported
      ? `Last valid plan · ${describe(plans[imported])}`
      : "No valid plan yet.";
    get("restore-plan").hidden = accepted || !imported;
    edit();
  }
  source.addEventListener("change", chooseSource);
  get("import-plan").addEventListener("click", accept);
  get("restore-plan").addEventListener("click", () => {
    source.value = imported;
    chooseSource();
    accept();
    source.focus();
  });
  routes.addEventListener("change", edit);
  ready.addEventListener("change", () => {
    expired = false;
    edit();
  });
  name.addEventListener("input", edit);
  disks.addEventListener("change", edit);
  approve.addEventListener("click", () => {
    checked = true;
    update();
    get("expire-plan").focus();
  });
  function expire() {
    expired = true;
    ready.checked = false;
    edit();
  }
  get("expire-plan").addEventListener("click", () => {
    expire();
    get("review").querySelector('a[href="#requirements"]').focus();
  });
  get("expire-away").addEventListener("click", () => {
    expire();
    root.querySelector("[data-return] a").focus();
  });
  // An old browser history entry can point to the other route's third step.
  root.addEventListener("projectview", (event) => {
    const route = Array.from(routes.querySelectorAll("input")).find(
      (input) => input.value === event.detail,
    );
    if (route && !route.checked) {
      route.checked = true;
      edit();
    }
  });
  for (const element of [
    routes,
    ready.parentElement,
    get("editor"),
    get("importer"),
    get("summary-panel"),
  ])
    element.hidden = false;
  chooseSource();
})();
