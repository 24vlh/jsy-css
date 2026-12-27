// The plain field or the native select stays the submitted value. The tags show and change it.
document.querySelectorAll("[data-tags]").forEach((field) => {
  const source = field.querySelector("input[name], select");
  const box = field.querySelector(".jsy-combobox");
  const tags = box.querySelector("ul");
  const input = box.querySelector(".jsy-tag-field__input");
  const list = box.querySelector('[role="listbox"]');
  const hint = field.querySelector(".jsy-field__hint");
  const error = field.querySelector(".jsy-field__error");
  const status = field.querySelector("output");
  const room = field.querySelector("[data-room]");
  const limit = Number(field.dataset.limit) || Infinity;
  // A select accepts only its own options. A text field also accepts new words.
  const free = source.localName === "input";
  const split = (text) =>
    text
      .split(/[,;\t\n]+/)
      .map((word) => word.trim().replaceAll(/\s+/g, " "))
      .filter(Boolean);
  const known = free
    ? split(field.dataset.known)
    : Array.from(source.options, (option) => option.label);
  const same = (a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }) === 0;
  let chosen = [];
  let active = null;

  if (
    typeof list.showPopover === "function" &&
    CSS.supports("anchor-scope: --jsy-combobox") &&
    CSS.supports("position-area: block-end")
  )
    list.popover = "manual";

  function expand(open) {
    if (open === !list.hidden) return;
    if (!open) {
      highlight(null);
      if (list.popover) list.hidePopover();
    }
    list.hidden = !open;
    if (open && list.popover) list.showPopover();
    input.setAttribute("aria-expanded", String(open));
  }
  function highlight(option) {
    active?.setAttribute("aria-selected", "false");
    active = option;
    if (!option) return input.removeAttribute("aria-activedescendant");
    option.setAttribute("aria-selected", "true");
    input.setAttribute("aria-activedescendant", option.id);
    option.scrollIntoView({ block: "nearest" });
  }
  function explain(message) {
    error.textContent = message;
    if (message) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
    if (message) status.textContent = message;
  }

  function suggest() {
    highlight(null);
    const text = input.value.trim();
    const left = known.filter((name) => !chosen.some((tag) => same(tag, name)));
    const found = left.filter((name) => name.toLowerCase().includes(text.toLowerCase()));
    const entries = found.map((name) => ({ name, words: name }));
    if (free && text && ![...known, ...chosen].some((name) => same(name, text)))
      entries.push({ name: text, words: `Add “${text}” as a new tag`, added: true });
    list.replaceChildren(
      ...entries.map(({ name, words, added }, index) => {
        const option = document.createElement("div");
        option.id = `${list.id}-${index}`;
        option.dataset.name = name;
        option.setAttribute("role", "option");
        option.setAttribute("aria-selected", "false");
        option.classList.toggle("jsy-tag-field__new", Boolean(added));
        option.textContent = words;
        return option;
      }),
    );
    expand(entries.length > 0 && chosen.length < limit);
    // Only an existing option can be chosen here, so Enter takes the first match.
    if (!free && text && !list.hidden) highlight(list.firstElementChild);
    if (!list.hidden)
      status.textContent = `${found.length} ${found.length === 1 ? "suggestion" : "suggestions"}`;
  }

  function render() {
    tags.replaceChildren(
      ...chosen.map((name) => {
        const tag = document.createElement("li");
        tag.className = "jsy-tag-field__tag";
        const words = document.createElement("span");
        words.textContent = name;
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "jsy-tag-field__remove";
        remove.tabIndex = -1;
        remove.setAttribute("aria-label", `Remove ${name}`);
        remove.innerHTML =
          '<svg class="jsy-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>';
        remove.addEventListener("click", () => take(name));
        tag.append(words, remove);
        return tag;
      }),
    );
    if (room) room.textContent = `${chosen.length} of ${limit}`;
  }
  function store() {
    if (free) source.value = chosen.join(", ");
    else for (const option of source.options) option.selected = chosen.includes(option.label);
    render();
    source.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function add(words) {
    const added = [];
    const again = [];
    const unknown = [];
    let full = 0;
    for (const word of words) {
      const name = known.find((one) => same(one, word)) ?? (free ? word : null);
      if (!name) unknown.push(word);
      else if (chosen.some((tag) => same(tag, name))) again.push(name);
      else if (chosen.length === limit) full++;
      else {
        chosen.push(name);
        added.push(name);
      }
    }
    if (added.length) store();
    explain(
      unknown.length
        ? `There is no “${unknown.join("”, “")}” in the list.`
        : full
          ? `${limit} at most. Remove one to add another.`
          : "",
    );
    // Show where the value already is.
    for (const tag of tags.children)
      if (again.some((name) => same(name, tag.textContent))) {
        tag.classList.add("jsy-tag-field__tag--again");
        setTimeout(() => tag.classList.remove("jsy-tag-field__tag--again"), 1200);
      }
    if (!error.textContent)
      status.textContent = added.length
        ? `${added.join(", ")} added. ${chosen.length} in all.`
        : again.length
          ? `${again.join(", ")} is already there.`
          : "";
    // Words that did not fit stay in the field, so nobody has to type them again.
    input.value = unknown.length || full ? words.slice(-(unknown.length + full)).join(", ") : "";
    expand(false);
  }
  function take(name) {
    const at = chosen.indexOf(name);
    chosen.splice(at, 1);
    store();
    explain("");
    status.textContent = `${name} removed. ${chosen.length} left.`;
    (tags.children[at]?.querySelector("button") ?? input).focus();
  }

  input.addEventListener("input", (event) => {
    if (event.isComposing) return;
    explain("");
    suggest();
  });
  input.addEventListener("compositionend", suggest);
  input.addEventListener("click", suggest);
  // The list belongs to the words that are typed. It would cover what comes next while somebody removes a tag.
  input.addEventListener("blur", () => expand(false));
  input.addEventListener("paste", (event) => {
    const words = split(event.clipboardData.getData("text"));
    if (words.length < 2) return;
    event.preventDefault();
    add(words);
  });
  input.addEventListener("keydown", (event) => {
    const { key } = event;
    if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    const start = !input.selectionStart && !input.selectionEnd;
    const back = input.matches(":dir(rtl)") ? "ArrowRight" : "ArrowLeft";
    if (key === "ArrowDown" || key === "ArrowUp") {
      event.preventDefault();
      if (list.hidden) suggest();
      if (list.hidden) return;
      const options = [null, ...list.children];
      const step = key === "ArrowDown" ? 1 : -1;
      highlight(options[(options.indexOf(active) + step + options.length) % options.length]);
    } else if (key === "Enter" && (active || input.value.trim())) {
      event.preventDefault();
      add(active ? [active.dataset.name] : split(input.value));
    } else if ((key === "," || key === ";") && input.value.trim()) {
      event.preventDefault();
      add(split(input.value));
    } else if (key === "Escape" && !list.hidden) {
      event.preventDefault();
      expand(false);
    } else if (chosen.length && start && (key === back || (key === "Backspace" && !input.value))) {
      // The first press only goes to the last tag. The second one removes it.
      event.preventDefault();
      tags.lastElementChild.querySelector("button").focus();
    }
  });
  tags.addEventListener("keydown", (event) => {
    const buttons = Array.from(tags.querySelectorAll("button"));
    const at = buttons.indexOf(event.target);
    const rtl = tags.matches(":dir(rtl)");
    if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      const name = chosen[at];
      take(name);
      // Backspace walks towards the start, as it does in a text.
      if (event.key === "Backspace" && at > 0)
        tags.children[at - 1].querySelector("button").focus();
    } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const step = (event.key === "ArrowRight") === rtl ? -1 : 1;
      (at + step < 0 ? buttons[0] : (buttons[at + step] ?? input)).focus();
    } else if (event.key.length === 1 && event.key !== " " && !event.ctrlKey && !event.metaKey)
      input.focus();
  });
  list.addEventListener("mousedown", (event) => event.preventDefault());
  list.addEventListener("click", (event) => {
    const option = event.target.closest('[role="option"]');
    if (option) add([option.dataset.name]);
  });
  // A press beside the tags also starts typing.
  box.querySelector(".jsy-tag-field").addEventListener("mousedown", (event) => {
    if (event.target === input || event.target.closest("button")) return;
    event.preventDefault();
    input.focus();
  });
  // A word that was typed but not confirmed is not lost.
  box.addEventListener("focusout", (event) => {
    if (box.contains(event.relatedTarget)) return;
    if (input.value.trim() && !error.textContent) add(split(input.value));
  });

  function load() {
    chosen = free
      ? split(source.value)
      : Array.from(source.selectedOptions, (option) => option.label);
    input.value = "";
    explain("");
    status.textContent = "";
    render();
  }
  source.form?.addEventListener("reset", () => setTimeout(load));
  source.hidden = true;
  field.querySelector("label").htmlFor = input.id;
  if (hint?.dataset.hint) hint.textContent = hint.dataset.hint;
  box.hidden = false;
  load();
});

// Your application sends the form. The example shows what it would send.
document.getElementById("film-details")?.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.target);
  const stations = data.getAll("stations").length;
  event.target.querySelector("[data-saved]").textContent =
    `Saved: ${data.get("tags") || "no tags"} · ${stations} ${stations === 1 ? "station" : "stations"}`;
});
