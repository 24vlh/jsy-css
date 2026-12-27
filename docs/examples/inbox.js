// The panel and the page show the same entries. The preview keeps the changes until you reload.
(() => {
  const root = document.querySelector("[data-inbox]");
  const page = root.querySelector("#inbox-page");
  const panel = root.querySelector("#inbox-panel");
  const bell = root.querySelector("[data-bell]");
  const count = bell.querySelector(".jsy-count");
  const status = root.querySelector("output");
  const none = root.querySelector("[data-none]");
  const filter = root.querySelector("[data-filter]");
  const preview = root.querySelector("[data-preview]");
  const everything = [...root.querySelectorAll("[data-read-all]")];
  const news = [
    ["Outer pier reports 9 m/s wind", "The limit for small boats is 8 m/s"],
    ["East channel is back", "Two readings came in late and are complete"],
    ["The night watch has changed", "You now start on Friday at 23:00"],
  ];
  let undo = [];
  let arrived = 0;

  function mark(entry, unread) {
    for (const twin of root.querySelectorAll(`[data-entry="${entry.dataset.entry}"]`)) {
      twin.toggleAttribute("data-jsy-unread", unread);
      twin.querySelector("[data-unread]").hidden = !unread;
    }
  }

  function render() {
    const unread = page.querySelectorAll("[data-jsy-unread]").length;
    count.textContent = unread > 99 ? "99+" : unread;
    count.hidden = unread === 0;
    bell.setAttribute("aria-label", `Notifications, ${unread || "none"} unread`);
    for (const button of everything) {
      button.textContent = undo.length ? "Undo" : "Mark all as read";
      button.hidden = !unread && !undo.length;
    }
  }

  // The list changes with the filter. An entry that is read meanwhile stays where it is.
  function sift() {
    const only = filter.querySelector(":checked").value === "unread";
    let left = false;
    for (const list of page.querySelectorAll(".jsy-inbox__list")) {
      let some = false;
      for (const entry of list.children) {
        entry.hidden = only && !entry.hasAttribute("data-jsy-unread");
        some ||= !entry.hidden;
      }
      // A day without entries needs no heading.
      list.hidden = !some;
      list.previousElementSibling.hidden = !some;
      left ||= some;
    }
    none.hidden = left;
  }

  root.addEventListener("click", (event) => {
    const entry = event.target.closest("a")?.closest("[data-entry]");
    if (!entry) return;
    // Opening is reading. The preview stays on this page, a new tab still opens.
    if (!event.ctrlKey && !event.metaKey) event.preventDefault();
    undo = [];
    mark(entry, false);
    render();
    status.textContent = "Marked as read";
  });
  for (const button of everything) {
    button.addEventListener("click", () => {
      if (undo.length) {
        for (const entry of undo) mark(entry, true);
        undo = [];
        status.textContent = "They are unread again";
      } else {
        undo = [...root.querySelectorAll("[data-jsy-unread]")];
        for (const entry of undo) mark(entry, false);
        status.textContent = "All notifications are read";
      }
      render();
      sift();
    });
  }
  filter.addEventListener("change", sift);
  preview.querySelector("button").addEventListener("click", () => {
    const [title, detail] = news[arrived % news.length];
    arrived += 1;
    undo = [];
    for (const list of [panel, page].map((part) => part.querySelector(".jsy-inbox__list"))) {
      const entry = root.querySelector('[data-entry="late"]').cloneNode(true);
      entry.dataset.entry = `new-${arrived}`;
      entry.querySelector(".jsy-inbox__open").lastChild.textContent = title;
      entry.querySelector(".jsy-inbox__detail").lastChild.textContent = ` · ${detail}`;
      entry.querySelector("time").textContent = "Just now";
      list.prepend(entry);
      mark(entry, true);
    }
    render();
    sift();
    // Take the mark off and set it again, so the number moves every time.
    count.removeAttribute("data-jsy-arrived");
    requestAnimationFrame(() => count.setAttribute("data-jsy-arrived", ""));
    status.textContent = `New: ${title}`;
  });
  panel.querySelector(".jsy-inbox__footer a").addEventListener("click", () => panel.hidePopover());
  filter.hidden = false;
  preview.hidden = false;
  render();
})();
