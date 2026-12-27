document.querySelectorAll("[data-report-desk]").forEach((desk) => {
  const form = desk.querySelector("[data-report]");
  const find = (selector) => form.querySelector(selector);
  const { heading, format, interrupt } = form.elements;
  const steps = [...form.querySelectorAll("[data-step]")];
  const progress = find(".jsy-steps");
  const scope = find("[data-scope]");
  const retry = find("[data-retry-review]");
  const recovery = find("[data-recovery]");
  const back = find("[data-back]");
  const advance = find("[type=submit]");
  const restart = find("[type=reset]");
  const rows = [...desk.querySelectorAll("[data-station]")];
  const selected = () => rows.filter((row) => row.querySelector("input").checked);
  const snapshot = () =>
    JSON.stringify([
      heading.value,
      format.value,
      selected().map((row) => row.querySelector("input").value),
    ]);
  let current = 0;
  let reviewed;
  let pending;
  let stations = selected();

  function describe(note = "") {
    scope.textContent =
      note +
      (stations.length
        ? `Included · ${stations.map((row) => row.dataset.station).join(", ")}`
        : "Select at least one station to continue.");
  }

  function cancelRetry() {
    clearTimeout(pending);
    pending = undefined;
    retry.removeAttribute("aria-busy");
    retry.removeAttribute("aria-disabled");
    recovery.hidden = true;
  }

  function move(index, focus = true) {
    cancelRetry();
    current = index;
    const complete = index === 3;
    progress.hidden = scope.hidden = advance.hidden = complete;
    for (const [i, step] of steps.entries()) {
      step.hidden = i !== Math.min(index, 2);
      const item = progress.children[i];
      if (index === i) item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
    }
    const title = steps[Math.min(index, 2)].querySelector("h3");
    steps[2].querySelector("h3").textContent = complete ? "Local report ready" : "Review report";
    find("[data-edits]").hidden = complete;
    back.hidden = index === 0 || complete;
    advance.textContent = ["Continue", "Review report", "Create local report"][index] ?? "";
    restart.textContent = complete ? "New report" : "Start over";
    if (focus) title.focus();
  }

  function error(field, text) {
    if (text) field.setAttribute("aria-invalid", "true");
    else field.removeAttribute("aria-invalid");
    find(`#${field.getAttribute("aria-describedby")}`).textContent = text;
  }

  function validate() {
    stations = selected();
    describe();
    if (!stations.length) {
      move(0, false);
      const first =
        desk.querySelector("[data-station]:not([hidden]) input") ??
        desk.querySelector("[data-clear]");
      first.focus();
      return false;
    }
    const index = !heading.value.trim() ? 0 : current > 0 && !format.value ? 1 : -1;
    if (index < 0) return true;
    move(index, false);
    const field = index === 0 ? heading : format;
    error(field, index === 0 ? "Enter a report title." : "Choose a report format.");
    field.focus();
    return false;
  }

  function review(focus = true) {
    const preview = find("[data-preview]");
    preview.querySelector("strong").textContent = heading.value.trim();
    preview.querySelector("span").textContent = format.selectedOptions[0].textContent;
    preview.querySelector("ul").replaceChildren(
      ...stations.map(({ dataset }) => {
        const row = document.createElement("li");
        const extra = format.value === "detail" ? ` · ${dataset.time} · ${dataset.status}` : "";
        row.textContent = `${dataset.station} · ${dataset.height} m${extra}`;
        return row;
      }),
    );
    reviewed = snapshot();
    move(2, focus);
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (current === 3 || !recovery.hidden || !validate()) return;
    if (current === 0) move(1);
    else if (current === 2) {
      if (reviewed === snapshot()) move(3);
      else review();
    } else if (interrupt.checked) {
      interrupt.checked = false;
      recovery.hidden = false;
      advance.hidden = true;
      steps[1].hidden = true;
      retry.focus();
    } else review();
  });
  retry.addEventListener("click", () => {
    if (pending) return;
    retry.setAttribute("aria-busy", "true");
    retry.setAttribute("aria-disabled", "true");
    pending = setTimeout(() => {
      if (validate()) review(document.activeElement === retry);
    }, 350);
  });
  back.addEventListener("click", () => move(recovery.hidden ? current - 1 : 1));
  find("[data-edit-title]").addEventListener("click", () => move(0));
  find("[data-edit-format]").addEventListener("click", () => move(1));
  for (const field of [heading, format]) field.addEventListener("input", () => error(field, ""));
  desk.addEventListener("change", () => {
    if (current === 3) return;
    const next = selected();
    if (next.length === stations.length && next.every((row, i) => row === stations[i])) return;
    stations = next;
    if (current > 0) {
      move(0, false);
      describe("Selection changed. Check the report details again. ");
    } else describe();
  });
  form.addEventListener("reset", () => {
    cancelRetry();
    error(heading, "");
    error(format, "");
    const focus = form.contains(document.activeElement);
    requestAnimationFrame(() => {
      stations = selected();
      describe();
      move(0, focus);
    });
  });
  describe();
  advance.disabled = false;
  move(0, false);
  interrupt.closest("label").hidden = false;
});
