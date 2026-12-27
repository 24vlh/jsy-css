// One press empties the field and leaves the cursor in it.
for (const button of document.querySelectorAll("[data-clear-field]")) {
  const input = button.closest(".jsy-field__group").querySelector("input");
  button.addEventListener("click", () => {
    input.value = "";
    // Whoever listens to typing hears of it too.
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.focus();
  });
  button.hidden = false;
}
