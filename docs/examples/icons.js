// The unenhanced catalogue is a labelled set of inline drawings.
(() => {
  const root = document.getElementById("sample");
  const dialog = root.querySelector("dialog");
  const title = dialog.querySelector("h3");
  const preview = dialog.querySelector("[data-preview]");
  const size = dialog.querySelector("select");
  const code = dialog.querySelector("code");
  const status = dialog.querySelector("output");
  function render() {
    const svg = preview.firstElementChild;
    for (const value of ["compact", "large"]) {
      svg.classList.toggle(`jsy-icon--${value}`, value === size.value);
    }
    code.textContent = svg.outerHTML;
    status.textContent = "";
  }
  for (const cell of root.querySelectorAll("[data-glyph]")) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "jsy-button jsy-button--quiet";
    button.style.justifyContent = "start";
    button.setAttribute("aria-haspopup", "dialog");
    button.append(...cell.childNodes);
    cell.replaceWith(button);
    button.addEventListener("click", () => {
      title.textContent = button.textContent.trim();
      preview.replaceChildren(button.firstElementChild.cloneNode(true));
      render();
      dialog.showModal();
    });
  }
  size.addEventListener("change", render);
  dialog.querySelector("button").addEventListener("click", () => dialog.close());
  dialog.querySelector(".jsy-button--primary").addEventListener("click", async () => {
    const source = code.textContent;
    try {
      await navigator.clipboard.writeText(source);
      if (code.textContent === source) status.textContent = "SVG copied";
    } catch {
      if (!dialog.open || code.textContent !== source) return;
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = "SVG selected. Use your device’s copy command.";
    }
  });
})();
