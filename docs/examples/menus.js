// A menu opens in a popover. Arrow keys, Home, End and the first letters move inside it.
for (const group of document.querySelectorAll("[data-menu], .jsy-split-button[data-commands]")) {
  const trigger = group.querySelector("[popovertarget]");
  const popup = trigger.popoverTargetElement;
  if (!popup?.showPopover) continue;
  const [main, sub] = popup.querySelectorAll('[role="menu"]');
  const parent = sub && main.querySelector("[aria-haspopup]");
  // Headings, groups and lines stand between the entries, so look for the entries themselves.
  const entries = (menu) => Array.from(menu.querySelectorAll('[role^="menuitem"]'));
  let last = false;
  let enter = false;
  let prefix = "";
  let typed = 0;

  function level(nested, focus) {
    prefix = "";
    if (!sub) return;
    parent.setAttribute("aria-expanded", String(nested));
    main.hidden = nested;
    sub.hidden = !nested;
    focus?.focus();
  }

  function dismiss() {
    popup.hidePopover();
    trigger.focus();
  }

  popup.addEventListener("beforetoggle", (event) => {
    const opening = event.newState === "open";
    trigger.setAttribute("aria-expanded", String(opening));
    if (opening) level(false);
  });
  popup.addEventListener("toggle", () => {
    if (popup.matches(":popover-open"))
      entries(main)
        .at(last ? -1 : 0)
        .focus();
    last = false;
  });
  trigger.addEventListener("keydown", (event) => {
    if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
    event.preventDefault();
    last = event.key === "ArrowUp";
    trigger.click();
  });
  popup.addEventListener("focusout", (event) => {
    if (event.relatedTarget && !group.contains(event.relatedTarget)) popup.hidePopover();
  });
  popup.addEventListener("keydown", (event) => {
    if (event.isComposing || event.ctrlKey || event.altKey || event.metaKey) return;
    const { target, key } = event;
    const rtl = target.matches(":dir(rtl)");
    const items = entries(sub && main.hidden ? sub : main);
    const index = items.indexOf(target);
    const moves = {
      Home: 0,
      End: items.length - 1,
      ArrowDown: (index + 1) % items.length,
      ArrowUp: (index + items.length - 1) % items.length,
    };
    enter = key === "Enter";
    if (key === "Tab") {
      // Resume native Tab order from the invoker, in either direction.
      dismiss();
      return;
    }
    if (key === "Escape" || (main.hidden && key === (rtl ? "ArrowRight" : "ArrowLeft"))) {
      event.stopPropagation();
      if (main.hidden) level(false, parent);
      else dismiss();
    } else if (sub && target === parent && key === (rtl ? "ArrowLeft" : "ArrowRight")) {
      level(true, entries(sub)[0]);
    } else if (Object.hasOwn(moves, key)) {
      prefix = "";
      items[moves[key]].focus();
    } else if (key.length === 1 && key.trim()) {
      const now = performance.now();
      const letter = key.toLowerCase();
      prefix = now - typed < 650 && prefix !== letter ? prefix + letter : letter;
      typed = now;
      const ordered = [...items.slice(index + 1), ...items.slice(0, index + 1)];
      ordered.find((item) => item.textContent.trim().toLowerCase().startsWith(prefix))?.focus();
    } else return;
    event.preventDefault();
  });

  // One of several, or on and off.
  function tick(item) {
    if (item.getAttribute("role") === "menuitemradio") {
      const set = item.closest('[role="group"]') ?? main;
      for (const other of set.querySelectorAll('[role="menuitemradio"]'))
        other.setAttribute("aria-checked", String(other === item));
    } else item.setAttribute("aria-checked", String(item.getAttribute("aria-checked") !== "true"));
    item.dispatchEvent(new Event("change", { bubbles: true }));
  }

  group.addEventListener("click", (event) => {
    const item = event.target.closest("button");
    const byEnter = enter;
    enter = false;
    if (!item || item === trigger || item.matches('[aria-disabled="true"]')) return;
    if (parent && item === parent) return level(true, entries(sub)[0]);
    if (item.hasAttribute("data-back")) return level(false, parent);
    if (item.hasAttribute("aria-checked")) {
      // Space and a click leave the menu open, so people can change several at once.
      tick(item);
      if (byEnter) dismiss();
      return;
    }
    if (popup.contains(item)) dismiss();
    group.dispatchEvent(
      new CustomEvent("selectionaction", { bubbles: true, detail: item.dataset.action }),
    );
  });

  // The keys named in the menu work without it.
  const shortcuts = popup.querySelectorAll("[aria-keyshortcuts]");
  if (shortcuts.length)
    document.addEventListener("keydown", (event) => {
      if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const keys = `Alt+${event.key.toUpperCase()}`;
      const item = Array.from(shortcuts).find(
        (entry) => entry.getAttribute("aria-keyshortcuts") === keys,
      );
      if (!item) return;
      event.preventDefault();
      tick(item);
    });

  // This example only repeats what is ticked. Your page changes its view.
  const view = group.querySelector("output");
  if (view)
    group.addEventListener("change", () => {
      const names = Array.from(popup.querySelectorAll('[aria-checked="true"]'), (item) =>
        item.firstChild.textContent.trim(),
      );
      view.textContent = `Shown: ${names.join(", ")}`;
    });

  // This example adds to the selection. Only Clear removes existing checks.
  const collection = group.closest("[data-collection]");
  if (collection) {
    const rows = [...collection.querySelectorAll("[data-station]")];
    const count = collection.querySelector("[data-count]");
    const update = () => {
      if (count)
        count.textContent = `${collection.querySelectorAll("input:checked").length} selected`;
    };
    collection.addEventListener("selectionaction", ({ detail }) => {
      for (const row of rows) {
        const box = row.querySelector("input");
        if (detail === "clear") box.checked = false;
        else if (
          !row.hasAttribute("data-excluded") &&
          (detail === "all" || (detail === "page" && !row.hidden) || detail === row.dataset.status)
        ) {
          box.checked = true;
        }
      }
      collection.dispatchEvent(new Event("change", { bubbles: true }));
    });
    collection.addEventListener("change", update);
    collection.addEventListener("reset", () => requestAnimationFrame(update));
    update();
  }
  trigger.hidden = false;
  group.hidden = false;
}
