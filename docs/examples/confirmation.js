// Ask before a report is deleted. The delay stands in for the archive.
for (const area of document.querySelectorAll("[data-reports]")) {
  const dialog = area.querySelector("dialog");
  const title = dialog.querySelector(".jsy-dialog__title");
  const detail = dialog.querySelector("[data-detail]");
  const problem = dialog.querySelector("[data-problem]");
  const keep = dialog.querySelector("[data-keep]");
  const remove = dialog.querySelector("[data-delete]");
  const fail = area.querySelector("[data-fail]");
  const status = area.querySelector("output");
  let row;
  let running = false;

  function wait(on) {
    running = on;
    keep.disabled = on;
    // The red button keeps the focus and its colour. A second press does nothing.
    remove.setAttribute("aria-busy", String(on));
    remove.textContent = on ? "Deleting" : problem.hidden ? "Delete report" : "Try again";
  }
  function done() {
    const name = row.dataset.report;
    const next = row.nextElementSibling ?? row.previousElementSibling;
    row.remove();
    dialog.close();
    const left = area.querySelectorAll("[data-report]").length;
    status.textContent = `${name} deleted. ${left} ${left === 1 ? "report" : "reports"} left.`;
    // The button that opened the dialog is gone. Its neighbour takes the focus, else the heading.
    (next?.querySelector("button") ?? area.querySelector("h3")).focus();
  }

  for (const button of area.querySelectorAll("[data-report] button")) {
    button.addEventListener("click", () => {
      row = button.closest("[data-report]");
      title.textContent = `Delete the ${row.dataset.report}?`;
      detail.textContent = row.dataset.detail;
      problem.hidden = true;
      wait(false);
      dialog.showModal();
      // The safe answer is ready. Enter alone never deletes.
      keep.focus();
    });
    button.hidden = false;
  }
  keep.addEventListener("click", () => dialog.close());
  // Nobody can say halfway whether the report still exists, so the dialog waits for the answer.
  dialog.addEventListener("cancel", (event) => {
    if (running) event.preventDefault();
  });
  remove.addEventListener("click", () => {
    if (running) return;
    problem.hidden = true;
    wait(true);
    setTimeout(() => {
      problem.hidden = !fail.checked;
      wait(false);
      if (fail.checked) fail.checked = false;
      else done();
    }, 1300);
  });
  fail.closest("label").hidden = false;
}

// Escape, a press outside and Cancel ask the same question, but only when there is something to lose.
for (const group of document.querySelectorAll("[data-draft]")) {
  const [editor, question] = group.querySelectorAll("dialog");
  const form = editor.querySelector("form");
  const field = form.querySelector("textarea");
  function leave(event) {
    if (field.value === field.defaultValue) return;
    event.preventDefault();
    question.returnValue = "";
    question.showModal();
  }
  editor.addEventListener("cancel", leave);
  editor.querySelector("[data-cancel]").addEventListener("click", leave);
  form.addEventListener("submit", () => {
    field.defaultValue = field.value;
  });
  question.addEventListener("close", () => {
    if (question.returnValue !== "discard") return;
    form.reset();
    editor.close();
  });
}

// The red button answers only after the name is typed.
for (const dialog of document.querySelectorAll("dialog[data-typed]")) {
  const form = dialog.querySelector("form");
  const input = form.querySelector("input");
  // The words below the field take the place of the browser's own message.
  form.noValidate = true;
  form.addEventListener("submit", (event) => {
    if (event.submitter?.formNoValidate || input.validity.valid) return;
    event.preventDefault();
    input.setAttribute("aria-invalid", "true");
    input.focus();
  });
  input.addEventListener("input", () => input.removeAttribute("aria-invalid"));
  // A name that was typed once does not count for the next time.
  dialog.addEventListener("close", () => {
    form.reset();
    input.removeAttribute("aria-invalid");
  });
}
