// Enhance ordinary fragment links. Only the visible destination goes in the URL.
(() => {
  const root = document.getElementById("project-help-title").closest(".jsy");
  const views = [...root.querySelectorAll("[data-view]")];
  const panes = [...root.querySelectorAll("[data-pane]")];
  const tabs = [...root.querySelectorAll("[data-tab]")];
  const back = root.querySelector("[data-return]");
  const help = root.querySelector("[data-help]");
  const dialog = root.querySelector("#project-help-title").closest("dialog");
  const toggles = root.querySelectorAll(".jsy-project__toggle");
  let current;
  let departure;

  function lookup(hash) {
    return views.find((section) => `#${section.id}` === hash);
  }
  function mark(link, active, token = "page") {
    if (active) link.setAttribute("aria-current", token);
    else link.removeAttribute("aria-current");
  }
  function show(view, trigger, keyboard) {
    const pane = view.closest("[data-pane]");
    const mode = pane.dataset.pane;
    const previous = current?.closest("[data-pane]").dataset.pane;
    if (mode === "tools" && back) {
      // History carries two fragment names, never a draft or an approval.
      const saved = history.state?.projectReturn;
      const step = saved && lookup(saved.step);
      if (step?.dataset.step && current) {
        const links = [...step.querySelectorAll("a"), ...tabs];
        departure = { view: step, trigger: links.find((link) => link.hash === saved.action) };
      } else if (previous === "setup") {
        departure = { view: current, trigger };
      }
    }
    const returning = previous === "tools" && view === departure?.view;
    if (mode !== "tools" && !returning) departure = undefined;
    current = view;
    root.dispatchEvent(new CustomEvent("projectview", { detail: view.id }));
    for (const section of views) section.hidden = section !== view;
    for (const region of panes) region.hidden = region !== pane;
    for (const tab of tabs) mark(tab, tab.dataset.tab === mode);
    if (back) {
      back.hidden = mode !== "tools" || !departure;
      const step = mode === "setup" ? view : departure?.view;
      if (step) root.querySelector('[data-tab="setup"]').setAttribute("href", `#${step.id}`);
      if (!back.hidden) {
        const link = back.querySelector("a");
        link.setAttribute("href", `#${departure.view.id}`);
        link.textContent = `Back to step ${step.dataset.step} · ${step.querySelector("h2, h3").textContent}`;
      }
    }
    for (const item of root.querySelectorAll(".jsy-project__tree a")) {
      const active = item.hash === `#${view.id}`;
      mark(item, active, mode === "setup" ? "step" : "page");
      if (active && item.closest("details")) item.closest("details").open = true;
    }
    for (const toggle of toggles) toggle.setAttribute("aria-expanded", "false");
    dialog.querySelector("[data-help-text]").textContent = {
      handbook:
        "Start with setup to prepare a plan. Files shows the current configuration. Changes compares it with the previous edition.",
      files: "Filter by folder or filename. Clearing the filter keeps the open file in view.",
      changes:
        "A minus marks a removal. A plus marks an addition. Open either file to read its current contents.",
      setup:
        "Switching routes keeps both drafts. A change to the source or prerequisites requires a new review.",
      tools:
        "Filter by tool name or topic. All tools returns to your filtered list. Looking up a tool never runs it.",
    }[mode];
    if (returning && departure.trigger?.getClientRects().length) {
      departure.trigger.focus();
    } else if (keyboard) {
      view.tabIndex = -1;
      view.focus({ preventScroll: true });
    }
    if (trigger || keyboard) {
      const target =
        returning && departure.trigger?.getClientRects().length ? departure.trigger : view;
      // Keep the way back in sight even when the new article is taller than the viewport.
      if (target === view) {
        const start = root.querySelector(".jsy-project__header") ?? pane;
        start.scrollIntoView({ block: "start" });
      } else target.scrollIntoView({ block: "nearest" });
    }
  }
  for (const toggle of toggles) {
    toggle.hidden = false;
    toggle.addEventListener("click", () => {
      toggle.setAttribute("aria-expanded", String(toggle.getAttribute("aria-expanded") !== "true"));
    });
    const panel = toggle.nextElementSibling;
    panel.addEventListener("keydown", (event) => {
      if (
        event.key === "Escape" &&
        toggle.getClientRects().length &&
        !event.target.matches("input:valid:not(:placeholder-shown)")
      ) {
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      }
    });
    // Preserve keyboard access when an open desktop rail folds on a narrow screen.
    panel.addEventListener("focusout", (event) => {
      if (!event.relatedTarget && !panel.getClientRects().length && toggle.getClientRects().length)
        toggle.focus();
    });
  }
  for (const filter of root.querySelectorAll("[data-filter]")) {
    const region = filter.closest("[data-pane]");
    const search = filter.querySelector("input");
    const clear = filter.querySelector("button");
    const links = [...region.querySelectorAll("[data-match]")];
    const rows = [...region.querySelectorAll("[data-row]")];
    const groups = [...region.querySelectorAll(".jsy-project__tree details")];
    function apply() {
      const term = search.value.toLowerCase().trim();
      const matches = new Set();
      for (const link of links) {
        link.hidden = !link.dataset.match.toLowerCase().includes(term);
        if (!link.hidden) matches.add(link.hash.slice(1));
      }
      for (const row of rows) row.hidden = !matches.has(row.dataset.row);
      for (const group of groups) {
        group.hidden = !group.querySelector("a:not([hidden])");
        if (term && !group.hidden) group.open = true;
      }
      const none = !matches.size;
      region.querySelector("[data-empty]").hidden = !none;
      const table = region.querySelector("#files .jsy-table-scroll");
      if (table) table.hidden = none;
      filter.querySelector("output").textContent = none
        ? "No matches"
        : `${matches.size} of ${links.length} shown`;
      clear.hidden = !search.value;
    }
    search.addEventListener("input", apply);
    clear.addEventListener("click", () => {
      search.value = "";
      apply();
      search.focus();
    });
    filter.hidden = false;
    apply();
  }

  const book = root.querySelector("#book-check");
  if (book) {
    const edition = book.querySelector("select");
    const message = book.querySelector("output");
    const open = book.querySelector("a");
    const check = book.querySelector("button");
    let timer;
    function reset() {
      clearTimeout(timer);
      open.hidden = true;
      check.textContent = "Check version";
      message.textContent = "";
    }
    edition.addEventListener("change", reset);
    check.addEventListener("click", () => {
      reset();
      message.textContent = "Checking the example collection…";
      timer = setTimeout(() => {
        open.hidden = edition.value !== "current";
        if (edition.value === "missing") {
          message.textContent = "Collection unavailable. Retry or use the local index above.";
          check.textContent = "Retry";
        } else
          message.textContent = open.hidden
            ? "Edition 1 differs from the installed edition. Use the local index above."
            : "Matches edition 2.";
      }, 650);
    });
    book.hidden = false;
  }

  help.hidden = false;
  help.addEventListener("click", () => dialog.showModal());
  dialog.querySelector("button").addEventListener("click", () => dialog.close());
  root.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (
      !link ||
      event.defaultPrevented ||
      event.button ||
      event.altKey ||
      event.shiftKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return;
    const view = lookup(link.hash);
    if (!view) return;
    event.preventDefault();
    if (link.hash !== location.hash) {
      const state = { ...history.state };
      if (current.dataset.step && view.closest('[data-pane="tools"]')) {
        state.projectReturn = { step: `#${current.id}`, action: link.hash };
      } else if (!view.closest('[data-pane="tools"]')) delete state.projectReturn;
      history.pushState(state, "", link.hash);
    }
    // Enter on a link counts as one click in Firefox. No kind of pointer stands behind it.
    show(view, link, event.detail === 0 || event.pointerType === "");
  });
  window.addEventListener("hashchange", () => {
    const view = location.hash ? lookup(location.hash) : views[0];
    if (view && current !== view) show(view, null, true);
  });
  show(lookup(location.hash) ?? views[0]);
})();
