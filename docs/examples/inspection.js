// Fictional records only. No document parser, signature service, storage or file writes.
(() => {
  const root = document.getElementById("inspection-demo");
  const byId = (id) => document.getElementById(id);
  const picker = root.querySelector('input[type="file"]');
  const workspace = root.querySelector(".jsy-panel-layout");
  const rows = byId("rows");
  const controls = root.querySelectorAll("[data-scope]");
  const samples = [...root.querySelectorAll("[data-document]")];
  const outputs = byId("outputs");
  const policy = byId("policy");
  const scenario = byId("scenario");
  const run = byId("run");
  const conclusion = byId("conclusion");
  const status = (element, text, tone = "") => {
    element.textContent = text;
    element.className = tone ? `jsy-status jsy-status--${tone}` : "jsy-status";
  };
  let single = false;
  let updated = false;
  let pending = false;
  let revisionOnly = false;
  let outcome = "default";
  let records = [];
  let selected = 0;
  let scope = "report";
  let attempt = 0;
  let timer;
  let saveTimer;

  function resetSave() {
    clearTimeout(saveTimer);
    byId("receipt").textContent = "";
    byId("save").disabled = false;
  }

  function preview(choice) {
    resetSave();
    scope = choice;
    for (const control of controls) {
      control.setAttribute("aria-pressed", String(control.dataset.scope === scope));
    }
    const record = records[selected];
    const label = `Signature ${selected + 1}`;
    const descriptions = {
      report: records.map((item, index) => `Signature ${index + 1} · ${item.result}`).join(". "),
      extract: `${label} · ${record.result} · ${record.time} UTC · Revision ${selected + 1} of ${records.length}`,
      certificate: `${label} · Certificate · ${record.certificate ?? "Unavailable"}`,
    };
    const name = document.createElement("bdi");
    name.textContent = byId("document-name").textContent;
    byId("preview").replaceChildren(name, ` · ${conclusion.textContent}. ${descriptions[scope]}.`);
    byId("save-controls").hidden = scope === "certificate" && !record.certificate;
    byId("filename").value = `${scope}.txt`;
  }

  for (const control of controls) {
    control.addEventListener("click", () => preview(control.dataset.scope));
  }
  byId("filename").addEventListener("input", resetSave);
  byId("save").addEventListener("click", () => {
    const name = byId("filename").value.trim();
    const receipt = byId("receipt");
    if (!name || name === "report.txt") {
      receipt.textContent = name ? "That name is taken. Enter a different name." : "Enter a name.";
      byId("filename").focus();
      return;
    }
    receipt.textContent = "Simulating save…";
    byId("save").disabled = true;
    saveTimer = setTimeout(() => {
      receipt.textContent = `Simulation complete for ${name}. No file was written.`;
      byId("save").disabled = false;
    }, 850);
  });

  function select(index) {
    selected = index;
    const record = records[index];
    for (const [i, button] of rows.querySelectorAll(".jsy-collection__item").entries()) {
      if (i === index) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    }
    const number = index + 1;
    const total = records.length;
    byId("position").textContent = `Signature ${number} of ${total}`;
    byId("finding").textContent = record.detail;
    byId("version").textContent = `Revision ${number} of ${total}`;
    byId("recorded").textContent = `${record.time} UTC`;
    byId("certificate").textContent = record.certificate ?? "Unavailable";
    byId("applied").textContent = policy.options[Number(revisionOnly)].text;
    const previous = byId("previous");
    const next = byId("next");
    const focused = document.activeElement;
    previous.disabled = index === 0;
    next.disabled = number === total;
    if (focused === next && next.disabled) previous.focus();
    if (focused === previous && previous.disabled) next.focus();
    preview(scope);
  }
  byId("previous").addEventListener("click", () => select(selected - 1));
  byId("next").addEventListener("click", () => select(selected + 1));

  function showRecords() {
    const first = {
      result: "Passed",
      tone: "positive",
      certificate: "Reed 01",
      time: "09:15",
      detail: single
        ? "The sample check passed for this document’s only revision."
        : "Passed for revision 1 only. The two later revisions fall outside this signature’s scope.",
    };
    const second = {
      result: updated || revisionOnly ? "Passed" : "Missing evidence",
      tone: updated || revisionOnly ? "positive" : "warning",
      certificate: updated ? "Reed 02" : null,
      time: "10:20",
      detail: revisionOnly
        ? "Revision 2 passed. Certificate checks were excluded."
        : updated
          ? "Revision 2 passed with the updated sample certificate."
          : "The certificate for revision 2 is missing. Update the sample evidence to check again.",
    };
    const third = {
      result: "Changed",
      tone: "negative",
      certificate: "Reed 03",
      time: "11:40",
      detail:
        "The text in revision 3 changed after signing. Review this revision before continuing.",
    };
    records = single ? [first] : [first, second, third];
    status(
      conclusion,
      single
        ? "Sample passed · 1 signature"
        : `Review needed · 3 signatures · Check ${updated || revisionOnly ? "signature 3" : "signatures 2 and 3"}`,
      single ? "positive" : "warning",
    );
    for (const [index, item] of records.entries()) {
      const row = document.createElement("li");
      row.className = "jsy-collection__row";
      const button = document.createElement("button");
      button.type = "button";
      button.className = "jsy-collection__item";
      const result = document.createElement("span");
      status(result, item.result, item.tone);
      button.append(`Signature ${index + 1}`, result);
      button.addEventListener("click", () => {
        select(index);
        const detail = workspace.querySelector(".jsy-panel-layout__detail");
        const list = workspace.querySelector(".jsy-panel-layout__list");
        detail.scrollTop = 0;
        if (detail.offsetTop >= list.offsetTop + list.offsetHeight) {
          byId("position").focus();
        }
      });
      row.append(button);
      rows.append(row);
    }
    workspace.hidden = outputs.hidden = false;
    select(selected);
  }

  function restoreSettings() {
    policy.selectedIndex = Number(revisionOnly);
    scenario.value = outcome;
    byId("settings").open = false;
  }

  function finish(message, tone) {
    clearInterval(timer);
    byId("busy").hidden = true;
    run.textContent = message ? "Retry" : "Check again";
    if (message) {
      status(conclusion, pending ? `${message} · Evidence pending recheck` : message, tone);
      return;
    }
    pending = false;
    showRecords();
  }

  function check() {
    const id = ++attempt;
    clearInterval(timer);
    resetSave();
    restoreSettings();
    records = [];
    rows.replaceChildren();
    byId("preview").textContent = "";
    byId("filename").value = "";
    for (const key of ["position", "finding", "version", "recorded", "certificate", "applied"]) {
      byId(key).textContent = "";
    }
    scope = "report";
    workspace.hidden = outputs.hidden = true;
    outputs.open = byId("evidence").open = false;
    byId("busy").hidden = false;
    status(conclusion, pending ? "Evidence updated · Rechecking…" : "Checking sample…");
    run.textContent = "Cancel";
    const start = performance.now();
    const tick = () => {
      byId("elapsed").textContent =
        `Attempt ${id} · ${Math.floor((performance.now() - start) / 1000)} s`;
    };
    tick();
    timer = setInterval(tick, 1000);
    const result = outcome;
    if (result === "timeout") outcome = scenario.value = "default";
    setTimeout(
      () => {
        // Ignore even a late error after replacement, cancellation or retry.
        if (id !== attempt) return;
        if (result === "timeout") finish("Timed out · No result", "warning");
        else if (result === "unreadable") finish("Unreadable document · No result", "negative");
        else if (result === "partial") finish("Partial check · No conclusion", "warning");
        else if (result === "none") finish("Readable document · No signatures");
        else finish();
      },
      single ? 1100 : 1850,
    );
  }

  run.addEventListener("click", () => {
    if (byId("busy").hidden) return check();
    ++attempt;
    finish("Cancelled · No result");
  });
  byId("discard").addEventListener("click", () => {
    restoreSettings();
    byId("settings").querySelector("summary").focus();
  });
  byId("apply").addEventListener("click", () => {
    revisionOnly = policy.selectedIndex === 1;
    outcome = scenario.value;
    check();
    run.focus();
  });
  byId("update").addEventListener("click", () => {
    updated = pending = true;
    outcome = "default";
    check();
    run.focus();
  });
  const dialog = root.querySelector("dialog");
  byId("explain").addEventListener("click", () => dialog.showModal());
  dialog.querySelector("button").addEventListener("click", () => dialog.close());

  function choose(name, isSingle) {
    byId("file-error").hidden = true;
    picker.removeAttribute("aria-invalid");
    byId("document-name").textContent = name;
    single = isSingle;
    selected = 0;
    updated = pending = false;
    outcome = "default";
    check();
  }
  function chooseFiles(files) {
    if (files.length === 1 && files[0].size && /\.pdf$/i.test(files[0].name)) {
      choose(files[0].name, false);
    } else {
      byId("file-error").textContent =
        "Choose one non-empty PDF. The current document is unchanged.";
      byId("file-error").hidden = false;
      picker.setAttribute("aria-invalid", "true");
    }
  }
  picker.addEventListener("change", () => {
    if (picker.files.length) chooseFiles(picker.files);
    picker.value = "";
  });
  const type = "application/x-sample-document";
  for (const sample of samples) {
    sample.addEventListener("click", () =>
      choose(sample.textContent.trim(), sample.dataset.document === "single"),
    );
    sample.addEventListener("dragstart", (event) =>
      event.dataTransfer.setData(type, sample.dataset.document),
    );
  }
  const drop = picker.closest("label");
  drop.addEventListener("dragover", (event) => {
    event.preventDefault();
    drop.dataset.dragging = "";
  });
  drop.addEventListener("dragleave", () => delete drop.dataset.dragging);
  drop.addEventListener("drop", (event) => {
    event.preventDefault();
    delete drop.dataset.dragging;
    const sample = samples.find(
      (item) => item.dataset.document === event.dataTransfer.getData(type),
    );
    if (sample && !event.dataTransfer.files.length) sample.click();
    else chooseFiles(event.dataTransfer.files);
  });
  byId("inspection-fallback").hidden = true;
  root.hidden = false;
  showRecords();
})();
