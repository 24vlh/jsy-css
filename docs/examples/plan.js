// The only writable setting in these examples is a value in the current document.
for (const plan of document.querySelectorAll(".jsy-plan[data-simulation]")) {
  const find = (selector) => plan.querySelector(selector);
  const context = find("[data-context]");
  const connected = () => context.dataset.allowed === "true";
  const form = find("form");
  const select = find("select");
  const current = find("[data-current]");
  const saved = find("[data-saved]");
  const initial = current.textContent;
  // The setting may stand anywhere on the page, for example in an overview. Otherwise the plan shows it itself.
  const setting = document.querySelector("[data-plan-value]") ?? current;
  const note = setting.parentElement.querySelector("[data-plan-pending]");
  const provider = find("[data-provider]");
  const ready = provider.textContent;
  const locked = find("[data-locked]");
  const attempt = form.elements.namedItem("attempt");
  const warnings = {
    normal: "",
    fail: "The next simulated write will fail.",
    lost: "The response will be lost. Inspect the result before continuing.",
  };
  const reason = find("#plan-reason");
  const review = find("[data-review]");
  const refresh = find("[data-refresh]");
  const dialog = find("dialog");
  const apply = find("[data-apply]");
  const cancel = find("[data-cancel]");
  const expired = find("[data-expired]");
  const result = find("[data-result]");
  const edit = find("[data-edit]");
  let revision = 0;
  let pending = null;
  let unverified = null;
  // The simulator can change before the page receives a confirmed reading.
  let simulatedValue = initial;

  function step(index) {
    for (const [i, item] of plan.querySelectorAll(".jsy-steps li").entries()) {
      if (i === index) item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
    }
  }

  function check(item, trouble, ok) {
    item.textContent = trouble || ok;
    item.classList.toggle("jsy-status--warning", Boolean(trouble));
    item.classList.toggle("jsy-status--positive", !trouble);
  }

  function update() {
    const value = setting.textContent;
    const conflict = saved.textContent !== value;
    const same = select.value === value;
    current.textContent = value;
    find("[data-proposed]").textContent = select.value;
    const kind = find("[data-kind]");
    kind.textContent = conflict ? "Conflict" : same ? "Unchanged" : "Changed";
    kind.classList.toggle("jsy-badge--warning", conflict);
    kind.classList.toggle("jsy-badge--subtle", !conflict);
    find(".jsy-comparison__row").classList.toggle("jsy-comparison__row--conflict", conflict);
    check(provider, plan.dataset.blocked, ready);
    check(find("[data-access]"), locked.checked && "Read-only access", "Write access available");
    check(find("[data-version]"), conflict && "Current value changed", "Saved value is current");
    refresh.hidden = !conflict;
    const block =
      (!connected() && "Restore the original connection to review this target.") ||
      plan.dataset.blocked ||
      (locked.checked && "Clear read-only access in Simulation options.") ||
      (conflict && "Check the new value before updating the baseline.") ||
      (same && "Choose a different value to review.");
    review.disabled = Boolean(block);
    reason.textContent = block || warnings[attempt.value];
  }

  function invalidate() {
    if (!pending) return;
    pending = null;
    find("[data-review-body]").hidden = true;
    apply.hidden = true;
    expired.textContent =
      "Review expired. The plan or its prerequisites changed. Check the latest values before reviewing again.";
    expired.hidden = false;
    cancel.textContent = "Return to plan";
    cancel.focus();
  }

  function changed() {
    invalidate();
    update();
  }

  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("change", changed);
  plan.addEventListener("prerequisites", changed);
  context.addEventListener("contextchange", ({ detail }) => {
    changed();
    edit.disabled = Boolean(unverified && !connected());
    if (!detail.local) return;
    if (!connected())
      (dialog.open ? dialog : context).querySelector("[data-restore-target]").focus();
    else if (dialog.open) cancel.focus();
    else (form.hidden ? edit : select).focus();
  });
  refresh.addEventListener("click", () => {
    saved.textContent = setting.textContent;
    changed();
    select.focus();
  });

  review.addEventListener("click", () => {
    update();
    if (review.disabled || dialog.open || form.hidden) return;
    pending = {
      id: ++revision,
      epoch: context.dataset.epoch,
      connection: context.dataset.targetName,
      before: setting.textContent,
      after: select.value,
      attempt: attempt.value,
    };
    find("[data-revision]").textContent = `Review ${revision}`;
    find("[data-before]").textContent = pending.before;
    find("[data-after]").textContent = pending.after;
    find("[data-warning]").textContent = warnings[pending.attempt];
    find("[data-warning]").hidden = pending.attempt === "normal";
    apply.textContent = `Apply ${pending.after}`;
    apply.hidden = find("[data-review-body]").hidden = false;
    expired.hidden = true;
    cancel.textContent = "Cancel";
    step(1);
    dialog.showModal();
    find("#review-title").focus();
    dialog.scrollTop = 0;
  });

  function leaveReview() {
    pending = null;
    dialog.close();
    step(0);
    if (!connected()) context.querySelector("[data-restore-target]").focus();
    else if (!refresh.hidden) refresh.focus();
    else if (review.disabled) select.focus();
    else review.focus();
  }

  // Back or forward navigation must not leave a modal open over a different view.
  window.addEventListener("popstate", () => {
    if (dialog.open) leaveReview();
  });
  cancel.addEventListener("click", leaveReview);
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    leaveReview();
  });
  find("[data-external]").addEventListener("click", () => {
    if (!pending) return;
    const other = Array.from(select.options).find(
      (option) => ![pending.before, pending.after].includes(option.value),
    );
    simulatedValue = setting.textContent = other.value;
    changed();
  });

  function showResult(tone, title, detail, action) {
    const notice = result.querySelector(".jsy-notice");
    notice.className = `jsy-notice jsy-notice--${tone}`;
    const heading = notice.querySelector("h4");
    heading.textContent = title;
    notice.querySelector("p").textContent = detail;
    edit.textContent = action;
    result.hidden = false;
    heading.focus();
  }

  function report(ticket, observed) {
    const { id, before, after, connection } = ticket;
    if (note) {
      note.hidden = observed !== null;
      note.textContent = note.hidden ? "" : ` (last verified) · Review ${id} pending`;
    }
    plan.dispatchEvent(
      new CustomEvent("result", { detail: { id, before, after, observed, connection } }),
    );
  }

  function inspect(ticket) {
    const observed = simulatedValue;
    setting.textContent = current.textContent = observed;
    const verified = observed === ticket.after;
    find("[data-verified]").textContent = observed;
    if (verified) {
      saved.textContent = observed;
      showResult(
        "success",
        "Change verified",
        `The sample now reports ${observed}. Reload the page to restore the original settings.`,
        "Plan another change",
      );
    } else {
      showResult(
        "error",
        "Write failed",
        "The requested value was not found. Check the current setting before reviewing the proposal again.",
        "Return to plan",
      );
    }
    report(ticket, observed);
  }

  apply.addEventListener("click", () => {
    const ticket = pending;
    if (!dialog.open || !ticket) return;
    update();
    if (
      review.disabled ||
      ticket.epoch !== context.dataset.epoch ||
      ticket.connection !== context.dataset.targetName ||
      setting.textContent !== ticket.before ||
      select.value !== ticket.after ||
      attempt.value !== ticket.attempt
    ) {
      invalidate();
      return;
    }
    // Consume this review before any observer can trigger a second submission.
    pending = null;
    simulatedValue = ticket.attempt === "fail" ? ticket.before : ticket.after;
    attempt.value = "normal";
    dialog.close();
    form.hidden = true;
    step(2);
    find("[data-receipt]").textContent = String(ticket.id);
    find("[data-connection-name]").textContent = ticket.connection;
    find("[data-request]").textContent = `${ticket.before} → ${ticket.after}`;
    if (ticket.attempt === "lost") {
      unverified = ticket;
      find("[data-verified]").textContent = "Unknown";
      showResult(
        "warning",
        "Response lost",
        `The last verified value was ${ticket.before}. Inspect this attempt before starting another.`,
        "Inspect result",
      );
      report(ticket, null);
    } else inspect(ticket);
  });

  function start() {
    result.hidden = true;
    form.hidden = false;
    step(0);
    update();
  }

  edit.addEventListener("click", () => {
    if (unverified) {
      if (!connected() || unverified.connection !== context.dataset.targetName) return;
      const ticket = unverified;
      unverified = null;
      inspect(ticket);
      return;
    }
    start();
    select.focus();
  });
  form.addEventListener("reset", () => {
    pending = null;
    unverified = null;
    dialog.close();
    simulatedValue = saved.textContent = setting.textContent = initial;
    if (note) note.hidden = true;
    revision = 0;
    queueMicrotask(start);
  });
  if (!context.dataset.epoch) continue;
  find("[data-preview]").hidden = true;
  select.closest("label").hidden = false;
  find("details").hidden = false;
  find(".jsy-plan__actions").hidden = false;
  start();
}
