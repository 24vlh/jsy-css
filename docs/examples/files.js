// Display local metadata only. The native input remains the source of the selection.
(() => {
  const picker = document.getElementById("attachments");
  const form = picker.form;
  const count = form.querySelector('[role="status"]');
  const list = form.querySelector("ul");
  const clear = form.querySelector("button");
  function render() {
    const files = Array.from(picker.files);
    const empty = files.filter((file) => file.size === 0).length;
    picker.setAttribute("aria-invalid", String(empty > 0));
    picker.setAttribute("aria-describedby", "file-help selection-count");
    clear.disabled = files.length === 0;
    count.textContent =
      (files.length === 1 ? "1 file selected" : `${files.length} files selected`) +
      (empty ? ` · ${empty} empty` : "");
    list.hidden = files.length === 0;
    list.replaceChildren();
    for (const [index, file] of files.entries()) {
      const row = document.createElement("li");
      row.className = "jsy-file-list__item";
      const details = document.createElement("div");
      details.className = "jsy-file-list__details";
      const name = document.createElement("bdi");
      name.textContent = file.name;
      const size = document.createElement("span");
      size.className = "jsy-file-list__size";
      size.textContent = file.size.toLocaleString("en") + (file.size === 1 ? " byte" : " bytes");
      details.append(name, size);
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "jsy-button";
      remove.textContent = "Remove";
      remove.setAttribute("aria-label", `Remove ${file.name} (file ${index + 1})`);
      if (!file.size) {
        const error = document.createElement("span");
        error.className = "jsy-file-list__error";
        error.id = `file-error-${index}`;
        error.textContent = "Empty file. Choose a file with content.";
        details.append(error);
        remove.setAttribute("aria-describedby", error.id);
      }
      remove.addEventListener("click", () => {
        const remaining = new DataTransfer();
        files.forEach((item, i) => {
          if (i !== index) remaining.items.add(item);
        });
        picker.files = remaining.files;
        render();
        const actions = list.querySelectorAll("button");
        (actions[index] ?? actions[index - 1] ?? picker).focus();
      });
      row.append(details, remove);
      list.append(row);
    }
  }
  picker.addEventListener("change", render);
  form.addEventListener("reset", () => {
    if (document.activeElement === clear) picker.focus();
    requestAnimationFrame(render);
  });
  render();
})();
