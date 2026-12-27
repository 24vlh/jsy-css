// The button says Copied for a moment. If copying is not allowed, the value is selected instead.
for (const button of document.querySelectorAll("[data-copy-value]")) {
  const value = button.parentElement.querySelector("code, .jsy-facts__value");
  const label = button.querySelector("span");
  const result = document.createElement("output");
  result.className = "jsy-sr-only";
  button.after(result);
  let timer;
  function show(message) {
    clearTimeout(timer);
    button.classList.toggle("jsy-button--copied", message === "Copied");
    label.textContent = message;
    label.className = message ? "" : "jsy-sr-only";
    result.textContent = message;
    if (message) timer = setTimeout(show, 4000, "");
  }
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(value.textContent);
      show("Copied");
    } catch {
      getSelection().selectAllChildren(value);
      show("Press Ctrl+C");
    }
  });
  button.hidden = false;
}
