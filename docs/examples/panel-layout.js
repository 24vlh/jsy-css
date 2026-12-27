// The example owns the folders, the simulated copies and which panel is open.
for (const root of document.querySelectorAll("[data-copies]")) {
  const find = (selector) => root.querySelector(selector);
  const rows = find(".jsy-record-list__rows");
  const details = find("[data-details]");
  const form = find("[data-form]");
  const run = find("[data-run]");
  const menu = find('[role="menu"]');
  const commands = [...menu.querySelectorAll('[role="menuitem"]')];
  const question = find("dialog");
  const copies = new Map();
  let chosen;
  let target;
  let origin;

  const opener = (row) => row.querySelector(".jsy-record__open");
  const text = (row, part) => row.querySelector(part).textContent.trim();
  const template = (selector) => find(`template${selector}`).content.cloneNode(true);

  function say(message) {
    find("[data-live]").textContent = message;
  }

  function setState(row, name) {
    row.querySelector(".jsy-record__state").replaceChildren(template(`[data-tone="${name}"]`));
  }

  // One command stops a copy. It is in the open panel, otherwise in the row.
  function render() {
    const open = details.hidden ? undefined : chosen;
    for (const row of rows.children) {
      if (row === open) opener(row).setAttribute("aria-current", "true");
      else opener(row).removeAttribute("aria-current");
      const copy = row.querySelector("[data-copy]");
      if (!copy) continue;
      const busy = copies.has(row);
      copy.textContent = busy ? "Stop copying" : "Copy now";
      copy.setAttribute("aria-label", `${copy.textContent}: ${row.dataset.name}`);
      const moved = busy && row === open;
      if (moved && copy === document.activeElement) run.focus();
      copy.hidden = moved;
    }
    if (!open) return;
    const available = Boolean(open.querySelector("[data-copy]"));
    find("#details-title").textContent = open.dataset.name;
    find("[data-state]").replaceChildren(
      ...open.querySelector(".jsy-record__state").cloneNode(true).childNodes,
    );
    find("[data-folder]").textContent = text(open, "small");
    find("[data-target]").textContent = text(open, ".jsy-record__detail");
    find("[data-reason]").hidden = available;
    if (!available) run.textContent = "Look again";
    else run.textContent = copies.has(open) ? "Stop copying" : "Copy now";
  }

  function show(panel, from) {
    details.hidden = panel !== details;
    form.hidden = panel !== form;
    origin = from;
    render();
    panel?.querySelector(".jsy-side-panel__title").focus();
  }

  // Closing keeps what was typed and returns to the control that opened the panel.
  function close() {
    const from = origin;
    show();
    (from?.isConnected ? from : find("#copies-title")).focus();
  }

  function finish(row, state) {
    clearInterval(copies.get(row));
    copies.delete(row);
    setState(row, state);
  }

  function step(row) {
    const bar = row.querySelector("progress");
    bar.value += 20;
    row.querySelector("[data-percent]").textContent = `Copying, ${bar.value} %`;
    if (bar.value === 100) {
      finish(row, "done");
      say(`${row.dataset.name} is copied.`);
    }
    render();
  }

  function toggle(row) {
    if (copies.has(row)) {
      finish(row, "stopped");
      say(`Stopped copying ${row.dataset.name}.`);
      render();
      return;
    }
    setState(row, "running");
    copies.set(
      row,
      setInterval(() => step(row), 900),
    );
    say(`Copying ${row.dataset.name}.`);
    step(row);
  }

  // The example finds the disk at the first try. The same button then copies.
  function look(row) {
    const button = row.querySelector("[data-look]");
    button.removeAttribute("data-look");
    button.setAttribute("data-copy", "");
    setState(row, "found");
    say(`${text(row, ".jsy-record__detail")} is connected.`);
    render();
  }

  root.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const row = button.closest(".jsy-record");
    if (button.matches(".jsy-record__open")) {
      chosen = row;
      show(details, button);
    } else if (button.matches("[data-look], [data-copy], [data-run]")) {
      const folder = row ?? chosen;
      if (folder.querySelector("[data-look]")) look(folder);
      else toggle(folder);
    } else if (button.matches("[data-add]")) show(form, button);
    else if (button.matches("[data-close]")) close();
    else if (button.matches("[data-cancel]")) {
      form.reset();
      close();
    } else if (button.matches("[popovertarget]")) target = row;
    else if (button.matches("[data-show]")) {
      menu.hidePopover();
      chosen = target;
      show(details, opener(target));
    } else if (button.matches("[data-remove]")) {
      menu.hidePopover();
      find("#remove-title").textContent = `Remove ${target.dataset.name}?`;
      question.returnValue = "";
      question.showModal();
    }
  });

  root.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || event.defaultPrevented || event.isComposing) return;
    if (menu.matches(":popover-open") || question.open) return;
    if (details.hidden && form.hidden) return;
    event.preventDefault();
    close();
  });

  menu.addEventListener("toggle", () => {
    if (menu.matches(":popover-open")) commands[0].focus();
  });
  menu.addEventListener("keydown", (event) => {
    if (event.key === "Tab") menu.hidePopover();
    const index = commands.indexOf(document.activeElement);
    const moves = {
      Home: 0,
      End: commands.length - 1,
      ArrowDown: (index + 1) % commands.length,
      ArrowUp: (index + commands.length - 1) % commands.length,
    };
    if (!Object.hasOwn(moves, event.key)) return;
    event.preventDefault();
    commands[moves[event.key]].focus();
  });

  question.addEventListener("close", () => {
    if (question.returnValue !== "remove") return;
    const next = target.nextElementSibling ?? target.previousElementSibling;
    clearInterval(copies.get(target));
    copies.delete(target);
    target.remove();
    if (target === chosen && !details.hidden) show();
    say(`Removed ${target.dataset.name} from the list.`);
    (next ? opener(next) : find("#copies-title")).focus();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const values = new FormData(form);
    const row = template("[data-row]").firstElementChild;
    row.dataset.name = values.get("name").trim();
    opener(row).textContent = row.dataset.name;
    row.querySelector(".jsy-record__detail").textContent = values.get("target");
    row.querySelector("[popovertarget]").ariaLabel = `More for ${row.dataset.name}`;
    setState(row, "none");
    rows.append(row);
    form.reset();
    origin = opener(row);
    close();
    say(`Added ${row.dataset.name}.`);
  });

  for (const button of root.querySelectorAll("[data-add], .jsy-record [hidden]")) {
    button.hidden = false;
  }
  render();
}
