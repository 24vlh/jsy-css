// Show or hide what was typed. Without this script the field stays an ordinary password field.
for (const button of document.querySelectorAll("[data-show-password]")) {
  const input = button.previousElementSibling;
  const [show, hide] = button.querySelectorAll("svg");
  function set(shown) {
    input.type = shown ? "text" : "password";
    button.setAttribute("aria-pressed", String(shown));
    show.style.display = shown ? "none" : "";
    hide.style.display = shown ? "" : "none";
  }
  button.addEventListener("click", () => set(input.type === "password"));
  // Send and store the value as a password, whatever is shown at that moment.
  input.form?.addEventListener("submit", () => set(false));
  set(false);
  button.hidden = false;
}
