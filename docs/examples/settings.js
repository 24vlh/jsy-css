// Changes wait in the page until somebody saves them. The delay stands in for a device.
for (const form of document.querySelectorAll("form[data-settings]")) {
  const bar = form.querySelector("[data-save-bar]");
  const words = bar.querySelector("[data-changes]");
  const status = form.querySelector("output");
  const [discard, save] = bar.querySelectorAll("button");
  const controls = Array.from(form.elements).filter((control) => control.name);

  // The defaults of the HTML are what is saved now, so Discard is a native reset.
  const ticks = (control) => control.type === "checkbox" || control.type === "radio";
  const chosen = (control) => (ticks(control) ? control.checked : control.value);
  const saved = (control) => {
    if (ticks(control)) return control.defaultChecked;
    if (!control.options) return control.defaultValue;
    // Without a choice in the HTML the browser shows the first option that can be chosen.
    const options = [...control.options];
    return (
      options.find((option) => option.defaultSelected) ?? options.find((option) => !option.disabled)
    )?.value;
  };
  function keep(control, value) {
    if (ticks(control)) control.defaultChecked = value;
    else if (control.options)
      for (const option of control.options) option.defaultSelected = option.value === value;
    else control.defaultValue = value;
  }
  // A group of round buttons is one setting, however many of them changed.
  const changed = () =>
    new Set(
      controls.filter((control) => chosen(control) !== saved(control)).map(({ name }) => name),
    );
  // Count the changes and show the bar. When it goes, its pressed button goes too, so the form
  // takes the focus.
  function render(message) {
    const count = changed().size;
    const inside = bar.contains(document.activeElement);
    words.textContent = `${count} ${count === 1 ? "change" : "changes"} not saved`;
    bar.hidden = count === 0;
    if (inside && bar.hidden) form.focus({ preventScroll: true });
    const text = count ? "Changes are not saved yet" : message;
    if (status.textContent !== text) status.textContent = text;
  }

  form.addEventListener("input", () => render("All changes saved"));
  form.addEventListener("reset", () => requestAnimationFrame(() => render("Changes discarded")));
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (save.getAttribute("aria-busy") === "true") return;
    save.setAttribute("aria-busy", "true");
    save.textContent = "Saving";
    discard.disabled = true;
    // What somebody changes meanwhile is not part of this save, and the bar stays for it.
    const sent = controls.map((control) => [control, chosen(control)]);
    setTimeout(() => {
      for (const [control, value] of sent) keep(control, value);
      save.removeAttribute("aria-busy");
      save.textContent = "Save changes";
      discard.disabled = false;
      render("All changes saved");
    }, 1100);
  });
  form.tabIndex = -1;
  render("All changes saved");
}
