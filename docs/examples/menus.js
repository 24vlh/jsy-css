document.querySelectorAll(".jsy-split-button[data-commands]").forEach((group) => {
  const trigger = group.querySelector("[popovertarget]");
  const popup = trigger.popoverTargetElement;
  if (!popup?.showPopover) return;
  const [main, sub] = popup.querySelectorAll('[role="menu"]');
  const parent = main.querySelector("[aria-haspopup]");
  let last = false;
  let prefix = "";
  let typed = 0;

  function level(nested, focus) {
    prefix = "";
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
    if (popup.matches(":popover-open")) {
      (last ? main.lastElementChild : main.firstElementChild).focus();
    }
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
    const items = [...target.parentElement.children];
    const index = items.indexOf(target);
    const moves = {
      Home: 0,
      End: items.length - 1,
      ArrowDown: (index + 1) % items.length,
      ArrowUp: (index + items.length - 1) % items.length,
    };
    if (key === "Tab") {
      // Resume native Tab order from the invoker, in either direction.
      dismiss();
      return;
    }
    if (key === "Escape" || (main.hidden && key === (rtl ? "ArrowRight" : "ArrowLeft"))) {
      event.stopPropagation();
      if (main.hidden) level(false, parent);
      else dismiss();
    } else if (target === parent && key === (rtl ? "ArrowLeft" : "ArrowRight")) {
      level(true, sub.firstElementChild);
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
  group.addEventListener("click", (event) => {
    const item = event.target.closest("button");
    if (!item || item === trigger || item.matches('[aria-disabled="true"]')) return;
    if (item === parent) return level(true, sub.firstElementChild);
    if (item.hasAttribute("data-back")) return level(false, parent);
    if (popup.contains(item)) dismiss();
    group.dispatchEvent(
      new CustomEvent("selectionaction", { bubbles: true, detail: item.dataset.action }),
    );
  });

  // This example adds to the selection. Only Clear removes existing checks.
  const collection = group.closest("[data-collection]");
  const rows = [...collection.querySelectorAll("[data-station]")];
  const count = collection.querySelector("[data-count]");
  function update() {
    if (count)
      count.textContent = `${collection.querySelectorAll("input:checked").length} selected`;
  }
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
  group.hidden = false;
});
