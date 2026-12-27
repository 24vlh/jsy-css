// Count the changes until somebody saves them. The preview saves nothing.
for (const form of document.querySelectorAll("[data-choices]")) {
  const boxes = [...form.querySelectorAll("input")];
  const status = form.querySelector("output");
  const [save, undo] = form.querySelectorAll("button");
  function count() {
    const changed = boxes.filter((box) => box.checked !== box.defaultChecked).length;
    status.textContent = changed === 1 ? "1 change" : changed ? `${changed} changes` : "";
    undo.disabled = changed === 0;
    return changed;
  }
  form.addEventListener("change", count);
  // The boxes change back after the event.
  form.addEventListener("reset", () => requestAnimationFrame(count));
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (save.ariaBusy === "true") return;
    save.ariaBusy = "true";
    setTimeout(() => {
      save.removeAttribute("aria-busy");
      for (const box of boxes) box.defaultChecked = box.checked;
      count();
      status.textContent = "Saved. The rights work from now on.";
    }, 700);
  });
  count();
}
