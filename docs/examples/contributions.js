for (const form of document.querySelectorAll("form[data-contribution]")) {
  const input = form.querySelector("textarea");
  const draft = form.querySelector("[data-draft]");
  const text = draft.querySelector("p");
  function clearPreview() {
    draft.hidden = true;
    text.textContent = "";
    input.setCustomValidity("");
  }
  form.addEventListener("input", clearPreview);
  form.addEventListener("reset", clearPreview);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const note = input.value.trim();
    if (!note) {
      input.setCustomValidity("Write a field note before previewing it.");
      input.reportValidity();
      return;
    }
    text.textContent = note;
    draft.hidden = false;
    draft.scrollIntoView({ block: "nearest" });
  });
  form.closest(".jsy-invitation").querySelector("[data-prompt]").hidden = true;
  form.hidden = false;
}
