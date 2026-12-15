// The native select remains the submitted value. Typing only previews matches.
for (const field of document.querySelectorAll("[data-station-picker]")) {
  const select = field.querySelector("select");
  const box = field.querySelector(".jsy-combobox");
  const input = box.querySelector("input");
  const toggle = box.querySelector("button");
  const list = box.querySelector('[role="listbox"]');
  const error = field.querySelector(".jsy-field__error");
  const status = field.querySelector("output");
  const chips = field.querySelector("[data-chips]");
  const options = Array.from(select.options);
  const multiple = select.multiple;
  let active;
  let editing = false;

  if (
    typeof list.showPopover === "function" &&
    CSS.supports("anchor-scope: --picker") &&
    CSS.supports("position-area: block-end") &&
    CSS.supports("position-try-fallbacks: flip-block")
  )
    list.popover = "manual";

  function highlight(item) {
    active?.setAttribute("aria-selected", "false");
    active = item;
    if (item) {
      item.setAttribute("aria-selected", "true");
      input.setAttribute("aria-activedescendant", item.id);
      item.scrollIntoView({ block: "nearest" });
    } else input.removeAttribute("aria-activedescendant");
  }

  function expand(open) {
    if (open === !list.hidden) return;
    if (!open && list.popover) list.hidePopover();
    list.hidden = !open;
    if (open && list.popover) list.showPopover();
    input.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-expanded", String(open));
  }

  function restore(message = "") {
    highlight(null);
    expand(false);
    editing = false;
    input.value = multiple ? "" : (select.selectedOptions[0]?.label ?? "");
    input.removeAttribute("aria-invalid");
    error.textContent = "";
    status.textContent = message;
  }

  function show(query) {
    editing = true;
    highlight(null);
    input.removeAttribute("aria-invalid");
    error.textContent = "";
    const term = query.trim().toLowerCase();
    const available = options.filter((option) => !multiple || !option.selected);
    const matches = available.filter((option) => option.label.toLowerCase().includes(term));
    list.replaceChildren(
      ...matches.map((option) => {
        const row = document.createElement("div");
        row.id = `${list.id}-${option.index}`;
        row.dataset.index = String(option.index);
        row.setAttribute("role", "option");
        row.setAttribute("aria-selected", "false");
        row.textContent = option.label;
        return row;
      }),
    );
    expand(matches.length > 0);
    list.scrollTop = 0;
    status.textContent = !available.length
      ? "All stations selected. Remove a station to add it again."
      : !matches.length
        ? "No matching stations. Try a different name."
        : `${matches.length} ${matches.length === 1 ? "station" : "stations"} available.`;
  }

  function addChip(option) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "jsy-chip";
    button.textContent = option.label;
    button.setAttribute("aria-label", `Remove ${option.label}`);
    button.addEventListener("click", () => {
      const next = button.nextElementSibling ?? button.previousElementSibling ?? input;
      option.selected = false;
      button.remove();
      chips.hidden = !chips.childElementCount;
      restore(`${option.label} removed.`);
      next.focus();
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    chips.append(button);
    chips.hidden = false;
  }

  function accept(item) {
    if (list.hidden) return;
    const option = options[item.dataset.index];
    option.selected = true;
    if (multiple) addChip(option);
    restore(`${option.label} ${multiple ? "added" : "selected"}.`);
    input.focus();
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function browse() {
    input.focus();
    if (!editing) input.select();
    show(editing ? input.value : "");
  }

  input.addEventListener("focus", () => input.select());
  input.addEventListener("input", () => show(input.value));
  input.addEventListener("click", () => {
    if (!editing) browse();
  });
  input.addEventListener("blur", () => {
    if (editing) restore();
  });
  toggle.addEventListener("mousedown", (event) => event.preventDefault());
  toggle.addEventListener("click", () => {
    if (!list.hidden) restore();
    else browse();
  });
  list.addEventListener("pointerdown", (event) => event.preventDefault());
  list.addEventListener("click", (event) => {
    const item = event.target.closest('[role="option"]');
    if (item) accept(item);
  });
  input.addEventListener("keydown", (event) => {
    if (event.isComposing || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "Escape" && editing) {
      event.preventDefault();
      restore();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (list.hidden) browse();
      if (list.hidden) return;
      if (event.key === "ArrowDown")
        highlight(active?.nextElementSibling ?? list.firstElementChild);
      else highlight(active?.previousElementSibling ?? list.lastElementChild);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (!editing) browse();
      else if (active || list.childElementCount === 1) accept(active ?? list.firstElementChild);
      else if (multiple && select.selectedOptions.length === options.length) return;
      else {
        expand(false);
        input.setAttribute("aria-invalid", "true");
        error.textContent = !list.childElementCount
          ? "Enter an available station name."
          : "More than one match. Press ↓ to choose a station.";
      }
    }
  });

  function reset() {
    restore();
    chips.replaceChildren();
    chips.hidden = true;
    if (multiple) for (const option of select.selectedOptions) addChip(option);
  }
  // A native reset restores the option defaults after firing its reset event.
  select.form.addEventListener("reset", () => requestAnimationFrame(reset));
  select.hidden = true;
  field.querySelector("label").htmlFor = input.id;
  field.querySelector(".jsy-field__hint").hidden = false;
  box.hidden = false;
  reset();
}
