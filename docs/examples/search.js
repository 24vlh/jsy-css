// Suggestions below a search field, and the same list in a dialog for pages and commands.
// The entries are in the HTML and a timer stands for the server. Nothing is sent.
(() => {
  const answer = document.querySelector('[name="answer"]');
  const done = document.querySelector("[data-done]");
  const apple = /mac|iphone|ipad/i.test(navigator.platform);

  // Compare without accents and capitals. Every sign keeps its place, so a match can be marked.
  function plain(text) {
    return Array.from(text, (sign) =>
      sign.length > 1 ? sign : sign.normalize("NFD")[0].toLowerCase(),
    ).join("");
  }
  // Only text moves here, so typed code stays text.
  function mark(element, words) {
    const text = element.textContent;
    const parts = [];
    let at = 0;
    if (words.length) {
      const pattern = words.map((word) => word.replaceAll(/[^\p{L}\p{N}]/gu, "\\$&")).join("|");
      for (const { 0: found, index } of plain(text).matchAll(new RegExp(pattern, "g"))) {
        const match = document.createElement("mark");
        match.textContent = text.slice(index, index + found.length);
        parts.push(text.slice(at, index), match);
        at = index + found.length;
      }
    }
    element.replaceChildren(...parts, text.slice(at));
  }

  function connect(form) {
    const find = (selector) => form.querySelector(selector);
    const dialog = form.closest("dialog");
    // In a dialog and in a list of its own nothing opens or closes below the field.
    const fixed = dialog || form.matches(".jsy-search--inline");
    const limit = Number(form.dataset.limit) || 4;
    const input = find(".jsy-search__input");
    const panel = find(".jsy-search__panel");
    const area = find(".jsy-state");
    const list = find('[role="listbox"]');
    const status = find("output");
    const groups = Array.from(list.querySelectorAll('[role="group"]'), (element) => ({
      element,
      start: element.hasAttribute("data-start"),
      number: element.querySelector(".jsy-count"),
      all: element.querySelector(".jsy-search__all"),
      open: false,
      entries: Array.from(
        element.querySelectorAll("[role=option]:not(.jsy-search__all)"),
        (option) => ({
          option,
          title: plain(option.querySelector(".jsy-search__title").textContent),
          text: plain(`${option.textContent} ${option.dataset.words ?? ""}`),
        }),
      ),
    }));
    let active = null;
    let turn = 0;

    const options = () =>
      Array.from(list.querySelectorAll('[role="option"]')).filter((option) =>
        option.checkVisibility(),
      );
    const typed = () => plain(input.value).split(/\s+/).filter(Boolean);

    function highlight(option, follow = true) {
      active?.setAttribute("aria-selected", "false");
      active = option;
      if (!active) return input.removeAttribute("aria-activedescendant");
      active.setAttribute("aria-selected", "true");
      input.setAttribute("aria-activedescendant", active.id);
      if (!follow) return;
      // The first entry also shows the name of its group.
      if (active === options()[0]) area.scrollTop = 0;
      else active.scrollIntoView({ block: "nearest" });
    }

    // The top layer keeps the panel whole, also inside an area that scrolls.
    const layered =
      !fixed &&
      typeof panel.showPopover === "function" &&
      CSS.supports("position-area: block-end") &&
      CSS.supports("anchor-scope: --jsy-search");
    if (layered) panel.popover = "manual";
    function expand(open) {
      if (fixed || open === !panel.hidden) return;
      if (!open) {
        highlight(null);
        if (layered) panel.hidePopover();
      }
      panel.hidden = !open;
      if (open && layered) panel.showPopover();
      input.setAttribute("aria-expanded", String(open));
    }

    function state(name) {
      area.dataset.jsyState = name;
      area.setAttribute("aria-busy", String(name === "loading" || name === "refreshing"));
    }

    function show(words) {
      highlight(null);
      let count = 0;
      for (const group of groups) {
        const { element, start, entries, all, number } = group;
        const found = entries.filter(({ option, text }) =>
          words.length
            ? !option.dataset.query && words.every((word) => text.includes(word))
            : start,
        );
        // A title that begins with the words comes first.
        if (words.length)
          found.sort((a, b) => b.title.startsWith(words[0]) - a.title.startsWith(words[0]));
        const kept = group.open ? found : found.slice(0, limit);
        for (const { option } of entries) option.hidden = true;
        for (const { option } of words.length ? kept : entries) element.append(option);
        for (const { option } of kept) {
          option.hidden = false;
          for (const part of option.querySelectorAll(".jsy-search__title, .jsy-search__detail"))
            mark(part, words);
        }
        if (number) number.textContent = found.length;
        if (all) {
          all.hidden = kept.length === found.length;
          all.querySelector(".jsy-search__title").textContent = `Show all ${found.length}`;
          element.append(all);
        }
        element.hidden = !kept.length;
        count += all ? found.length : kept.length;
      }
      area.scrollTop = 0;
      state(count ? "ready" : "no-match");
      status.textContent = count
        ? `${count} ${count === 1 ? "entry" : "entries"}`
        : `Nothing found for “${input.value.trim()}”`;
      // Enter opens the first entry of a list that is always there. Below a field it searches for
      // the typed words.
      if (count && (dialog || (fixed && words.length))) highlight(options()[0], false);
    }

    function update() {
      const words = typed();
      const mine = ++turn;
      for (const place of form.querySelectorAll("[data-said]"))
        place.textContent = input.value.trim();
      for (const group of groups) group.open = false;
      if (!fixed) {
        const recent = find("[data-query]");
        find("[data-forget]").hidden = Boolean(words.length) || !recent;
        find("[data-all]").hidden = !words.length;
      }
      if (fixed || !words.length) return show(words);
      highlight(null);
      const mode = answer?.value;
      // Earlier entries stay readable. A placeholder shows only when there are none.
      state(["ready", "refreshing"].includes(area.dataset.jsyState) ? "refreshing" : "loading");
      setTimeout(
        () => {
          // Someone typed on, so this answer comes too late.
          if (mine !== turn) return;
          if (mode !== "fail") return show(words);
          highlight(null);
          state("failed");
          status.textContent = "The search did not answer. Your words are still in the field.";
          answer.value = "quick";
        },
        mode === "slow" ? 2000 : 150,
      );
    }

    input.addEventListener("input", (event) => {
      // Letters that are still being composed are no search yet.
      if (event.isComposing) return;
      expand(true);
      update();
    });
    input.addEventListener("compositionend", () => {
      expand(true);
      update();
    });
    input.addEventListener("click", () => expand(true));
    input.addEventListener("keydown", (event) => {
      if (event.isComposing) return;
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        expand(true);
        // Beside the entries, the field itself is a stop: the typed words.
        const stops = dialog ? options() : [null, ...options()];
        if (!stops.length) return;
        const step = event.key === "ArrowDown" ? 1 : -1;
        const next = (stops.indexOf(active) + step + stops.length) % stops.length;
        highlight(stops[next] ?? null);
      } else if (event.key === "Enter" && active) {
        event.preventDefault();
        const { ctrlKey, metaKey, shiftKey } = event;
        active.dispatchEvent(
          new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey, metaKey, shiftKey }),
        );
      } else if (event.key === "Escape" && !dialog && ((!fixed && !panel.hidden) || input.value)) {
        event.preventDefault();
        if (fixed || panel.hidden) {
          input.value = "";
          update();
        } else expand(false);
      }
    });
    // A press in the panel leaves the caret in the field.
    panel.addEventListener("mousedown", (event) => event.preventDefault());
    form.addEventListener("focusout", (event) => {
      if (!form.contains(event.relatedTarget)) expand(false);
    });
    list.addEventListener("click", (event) => {
      const option = event.target.closest('[role="option"]');
      if (!option) return;
      const group = groups.find(({ all }) => all === option);
      if (group) {
        const first = group.entries.filter((entry) => !entry.option.hidden).length;
        group.open = true;
        show(typed());
        // Go on at the first entry that is new.
        highlight(options().filter((one) => group.element.contains(one))[first]);
        return;
      }
      if (option.dataset.query) {
        input.value = option.dataset.query;
        update();
        return;
      }
      if (dialog) dialog.close();
      else expand(false);
      if (option.dataset.run) run(option.dataset.run);
    });
    if (fixed)
      list.addEventListener("pointermove", (event) => {
        const option = event.target.closest('[role="option"]');
        if (option && option !== active) highlight(option, false);
      });

    find("[data-clear]").addEventListener("click", () => {
      input.value = "";
      update();
      input.focus();
    });
    find("[data-clear]").hidden = false;
    find("[data-retry]")?.addEventListener("click", () => {
      update();
      input.focus();
    });
    find("[data-forget]")?.addEventListener("click", () => {
      for (const option of form.querySelectorAll("[data-query]")) option.remove();
      groups.shift().element.remove();
      update();
      status.textContent = "Recent searches cleared";
      input.focus();
    });
    // Enter and the last line of the panel do the same.
    const submit = find("[data-submit]");
    if (submit) submit.hidden = true;

    for (const [index, option] of list.querySelectorAll('[role="option"]').entries())
      option.id = `${list.id}-${index}`;
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-controls", list.id);
    input.setAttribute("aria-expanded", String(Boolean(fixed)));
    if (fixed) update();
    return { input, update };
  }

  const searches = new Map();
  for (const form of document.querySelectorAll("form.jsy-search:has([role=listbox])"))
    searches.set(form, connect(form));

  // From here on: the dialog for pages and commands.
  const dialog = document.getElementById("go");
  if (!dialog) return;
  const page = dialog.closest(".jsy");

  // Your application does the real work here.
  const commands = {
    report: () => "A new report is open.",
    quiet: () => "Alerts are paused for one hour.",
    light() {
      const dark = page.dataset.jsyAppearance === "dark";
      page.dataset.jsyAppearance = dark ? "light" : "dark";
      return dark ? "The page is light." : "The page is dark.";
    },
    async copy() {
      try {
        await navigator.clipboard.writeText(location.href);
        return "The link is copied.";
      } catch {
        return "The browser did not allow copying. Copy the address from the address bar.";
      }
    },
  };
  async function run(name) {
    done.textContent = await commands[name]();
  }

  const { input, update } = searches.get(dialog.querySelector("form"));
  function open() {
    if (dialog.open) return input.select();
    dialog.showModal();
    input.value = "";
    update();
    input.focus();
  }
  page.querySelector("[data-open]").addEventListener("click", open);
  dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
  // Listen first, so that no other search on the page answers the same keys.
  document.addEventListener(
    "keydown",
    (event) => {
      const { key, code, altKey, ctrlKey, metaKey, shiftKey, target } = event;
      if (event.isComposing || shiftKey || target.isContentEditable) return;
      if (document.querySelector(":modal:not(#go)")) return;
      if ((ctrlKey || metaKey) && !altKey && key.toLowerCase() === "k") {
        event.preventDefault();
        open();
      } else if (altKey && !ctrlKey && !metaKey) {
        const shortcut = `Alt+${code.replace("Key", "")}`;
        const option = dialog.querySelector(`[aria-keyshortcuts="${shortcut}"]`);
        if (!option) return;
        event.preventDefault();
        dialog.close();
        run(option.dataset.run);
      }
    },
    true,
  );

  if (apple)
    for (const label of page.querySelectorAll(".jsy-key"))
      label.textContent = { Ctrl: "⌘", Alt: "⌥" }[label.textContent] ?? label.textContent;
  for (const extra of page.querySelectorAll("[data-extra]")) extra.hidden = false;
})();
