// Check the form in the page and list what is missing. Nothing is sent.
for (const form of document.querySelectorAll("form[data-checked]")) {
  const summary = form.querySelector("[data-errors]");
  const result = form.querySelector("output");
  const controls = Array.from(form.elements).filter((control) => control.required);
  const before = controls.map((control) => control.getAttribute("aria-invalid"));
  const mark = (control) => control.setAttribute("aria-invalid", String(!control.validity.valid));
  const text = (control, name) =>
    control.closest(".jsy-field").querySelector(`.jsy-field__${name}`).firstChild.textContent;

  function link(control) {
    const item = document.createElement("li");
    const target = document.createElement("a");
    target.className = "jsy-link";
    target.href = `#${control.id}`;
    target.textContent = `${text(control, "label").trim()}: ${text(control, "error")}`;
    target.addEventListener("click", (event) => {
      event.preventDefault();
      control.scrollIntoView({ block: "center" });
      control.focus({ preventScroll: true });
    });
    item.append(target);
    return item;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    controls.forEach(mark);
    const wrong = controls.filter((control) => !control.validity.valid);
    summary.hidden = !wrong.length;
    result.textContent = wrong.length ? "" : "Checked. All settings can be saved.";
    if (!wrong.length) return;
    summary.querySelector("strong").textContent =
      wrong.length === 1
        ? "1 setting needs a correction"
        : `${wrong.length} settings need a correction`;
    summary.querySelector("ul").replaceChildren(...wrong.map(link));
    // The list takes the focus, so it is read out and Tab reaches its first link.
    summary.focus();
  });
  form.addEventListener("input", ({ target }) => {
    result.textContent = "";
    if (target.hasAttribute("aria-invalid")) mark(target);
  });
  form.addEventListener("reset", () => {
    summary.hidden = true;
    result.textContent = "";
    controls.forEach((control, index) => {
      if (before[index]) control.setAttribute("aria-invalid", before[index]);
      else control.removeAttribute("aria-invalid");
    });
  });
  // The list replaces the browser's own message, which shows one field at a time.
  form.noValidate = true;
}
