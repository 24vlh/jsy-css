// The native select remains the submitted value. Typing only previews matches.
for (const field of document.querySelectorAll("[data-station-picker]")) {
  const select = field.querySelector("select");
  const box = field.querySelector(".jsy-combobox");
  const input = box.querySelector("input");
  const toggle = box.querySelector("button");
  const popup = box.querySelector(".jsy-combobox__list");
  const list = popup.querySelector('[role="listbox"]');
  const line = popup.querySelector(".jsy-combobox__status");
  const error = field.querySelector(".jsy-field__error");
  const status = field.querySelector("output");
  const chips = field.querySelector("[data-chips]");
  const options = Array.from(select.options);
  const multiple = select.multiple;
  // One word for one entry and one for several. The wait stands in for a server.
  const { one = "station", many = "stations", wait = "0" } = field.dataset;
  let active;
  let editing = false;
  let request = 0;
  let loading = false;

  if (
    typeof popup.showPopover === "function" &&
    CSS.supports("anchor-scope: --picker") &&
    CSS.supports("position-area: block-end") &&
    CSS.supports("position-try-fallbacks: flip-block")
  )
    popup.popover = "manual";

  const items = () => Array.from(list.querySelectorAll('[role="option"]'));

  // The option that Enter takes. aria-selected stays with the option that is chosen now.
  function highlight(item) {
    active?.removeAttribute("data-jsy-active");
    active = item;
    if (item) {
      item.setAttribute("data-jsy-active", "");
      input.setAttribute("aria-activedescendant", item.id);
      item.scrollIntoView({ block: "nearest" });
    } else input.removeAttribute("aria-activedescendant");
  }

  function expand(open) {
    if (open === popup.hidden) {
      if (!open && popup.popover) popup.hidePopover();
      popup.hidden = !open;
      if (open && popup.popover) popup.showPopover();
    }
    const filled = String(open && items().length > 0);
    input.setAttribute("aria-expanded", filled);
    toggle.setAttribute("aria-expanded", filled);
  }

  function restore(message = "") {
    request++;
    loading = false;
    highlight(null);
    expand(false);
    editing = false;
    input.value = multiple ? "" : (select.selectedOptions[0]?.label ?? "");
    input.removeAttribute("aria-invalid");
    error.textContent = "";
    status.textContent = message;
  }

  function row(option) {
    const item = document.createElement("div");
    item.id = `${list.id}-${option.index}`;
    item.dataset.index = String(option.index);
    item.setAttribute("role", "option");
    item.setAttribute("aria-selected", String(!multiple && option.selected));
    const { src, detail } = option.dataset;
    if (src) {
      const picture = document.createElement("img");
      picture.className = "jsy-combobox__picture";
      picture.src = src;
      picture.alt = "";
      item.append(picture);
    }
    const text = document.createElement("span");
    text.className = "jsy-combobox__text";
    text.textContent = option.label;
    if (detail) {
      const small = document.createElement("small");
      small.textContent = detail;
      text.append(small);
    }
    item.append(text);
    return item;
  }

  // Keep the groups of the select. A group without a match disappears.
  function rows(matches) {
    const groups = new Map();
    const result = [];
    for (const option of matches) {
      const name = option.closest("optgroup")?.label;
      if (!name) {
        result.push(row(option));
        continue;
      }
      if (!groups.has(name)) {
        const group = document.createElement("div");
        const heading = document.createElement("div");
        heading.className = "jsy-combobox__heading";
        heading.id = `${list.id}-group-${groups.size}`;
        heading.textContent = name;
        group.setAttribute("role", "group");
        group.setAttribute("aria-labelledby", heading.id);
        group.append(heading);
        groups.set(name, group);
        result.push(group);
      }
      groups.get(name).append(row(option));
    }
    return result;
  }

  // Say in the open list what is going on, and say the same to a screen reader.
  function tell(message, busy = false) {
    line.hidden = !message;
    line.textContent = message;
    if (busy) {
      const spinner = document.createElement("span");
      spinner.className = "jsy-spinner";
      line.prepend(spinner);
    }
  }

  function render(query) {
    loading = false;
    highlight(null);
    const term = query.trim().toLowerCase();
    const available = options.filter((option) => !multiple || !option.selected);
    const matches = available.filter((option) => option.label.toLowerCase().includes(term));
    list.replaceChildren(...rows(matches));
    const message = !available.length
      ? `All ${many} selected. Remove a ${one} to add it again.`
      : !matches.length
        ? `No matching ${many}. Try a different name.`
        : "";
    tell(message);
    expand(true);
    popup.scrollTop = 0;
    if (!term) list.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
    status.textContent =
      message || `${matches.length} ${matches.length === 1 ? one : many} available.`;
  }

  function show(query) {
    editing = true;
    input.removeAttribute("aria-invalid");
    error.textContent = "";
    if (!Number(wait)) return render(query);
    // Old results stay until the new ones arrive. An answer to an older question is ignored.
    const turn = ++request;
    loading = true;
    if (!items().length) {
      tell(`Loading ${many}`, true);
      expand(true);
      status.textContent = `Loading ${many}`;
    } else expand(true);
    setTimeout(() => {
      if (turn === request) render(query);
    }, Number(wait));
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
    if (popup.hidden) return;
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

  function move(step) {
    const all = items();
    if (!all.length) return;
    const next = active ? all.indexOf(active) + step : step > 0 ? 0 : -1;
    highlight(all.at(next % all.length));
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
    if (!popup.hidden) restore();
    else browse();
  });
  popup.addEventListener("pointerdown", (event) => event.preventDefault());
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
      if (popup.hidden) browse();
      move(event.key === "ArrowDown" ? 1 : -1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const all = items();
      if (!editing) browse();
      else if (loading) return;
      else if (active || all.length === 1) accept(active ?? all[0]);
      else if (multiple && select.selectedOptions.length === options.length) return;
      else {
        expand(false);
        input.setAttribute("aria-invalid", "true");
        error.textContent = !all.length
          ? `Enter an available ${one} name.`
          : `More than one match. Press ↓ to choose a ${one}.`;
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
  select.form?.addEventListener("reset", () => requestAnimationFrame(reset));
  select.hidden = true;
  field.querySelector("label").htmlFor = input.id;
  field.querySelector(".jsy-field__hint").hidden = false;
  box.hidden = false;
  reset();
}
