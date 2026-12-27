// The host decides whether to accept a move and when to commit the result.
document.querySelectorAll("[data-order]").forEach((form) => {
  const list = form.querySelector("ol");
  const original = Array.from(list.children);
  const output = form.querySelector("output");
  const button = (row, direction) => row.querySelector(`[data-move="${direction}"]`);
  let drag;
  function refresh() {
    Array.from(list.children).forEach((row, index) => {
      row.querySelector(".jsy-reorder__position").textContent = String(index + 1);
      button(row, "up").disabled = index === 0;
      button(row, "down").disabled = index === list.children.length - 1;
    });
  }
  function move(row, target) {
    if (!target || target === row) return;
    const rows = Array.from(list.children);
    const from = rows.indexOf(row);
    const to = rows.indexOf(target);
    const direction = from < to ? "down" : "up";
    const detail = { id: row.dataset.visit, from, to };
    if (!form.dispatchEvent(new CustomEvent("reorder", { cancelable: true, detail }))) return;
    if (direction === "up") target.before(row);
    else target.after(row);
    refresh();
    const next = button(row, direction);
    (next.disabled ? row.querySelector("button:enabled") : next).focus();
    output.textContent = `${row.querySelector("strong").textContent} moved to position ${to + 1} of ${rows.length}.`;
    form.dispatchEvent(new CustomEvent("reordered", { detail }));
  }

  function preview(event) {
    if (drag?.id !== event.pointerId) return;
    drag.target?.classList.remove("jsy-reorder__before", "jsy-reorder__after");
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-visit]");
    drag.target = target?.parentElement === list && target !== drag.row ? target : null;
    if (!drag.target) return;
    const below = drag.row.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING;
    target.classList.add(below ? "jsy-reorder__after" : "jsy-reorder__before");
  }
  function cancel() {
    if (!drag) return;
    const { handle, id, row, target } = drag;
    drag = null;
    target?.classList.remove("jsy-reorder__before", "jsy-reorder__after");
    row.classList.remove("jsy-reorder__moving");
    if (handle.hasPointerCapture(id)) handle.releasePointerCapture(id);
  }

  for (const row of original) {
    const handle = row.querySelector(".jsy-reorder__handle");
    handle.hidden = row.querySelector(".jsy-reorder__actions").hidden = original.length < 2;
    button(row, "up").addEventListener("click", () => move(row, row.previousElementSibling));
    button(row, "down").addEventListener("click", () => move(row, row.nextElementSibling));
    // Keep a fast drag from suppressing the next tap as a stop-scroll gesture.
    handle.addEventListener(
      "touchstart",
      (event) => {
        if (event.cancelable && event.touches.length === 1) event.preventDefault();
      },
      { passive: false },
    );
    handle.addEventListener("pointerdown", (event) => {
      if (!event.isPrimary || event.button !== 0 || drag) return;
      event.preventDefault();
      handle.setPointerCapture(event.pointerId);
      drag = { handle, row, id: event.pointerId };
      row.classList.add("jsy-reorder__moving");
    });
    handle.addEventListener("pointermove", preview);
    handle.addEventListener("pointerup", (event) => {
      if (drag?.id !== event.pointerId) return;
      preview(event);
      const target = drag.target;
      cancel();
      move(row, target);
    });
    handle.addEventListener("lostpointercapture", cancel);
    handle.addEventListener("pointercancel", cancel);
  }
  window.addEventListener("blur", cancel);
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") cancel();
  });
  form.addEventListener("reset", () => {
    cancel();
    list.replaceChildren(...original);
    refresh();
    output.textContent = "Original order restored.";
  });
  form.addEventListener("orderloaded", refresh);
  form.querySelector("[data-instructions]").hidden = original.length < 2;
  form.querySelector('[type="reset"]').hidden = original.length < 2;
  refresh();
});
