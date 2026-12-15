for (const form of document.querySelectorAll("form[data-subscription]")) {
  const letters = form.closest(".jsy-invitation").querySelectorAll("[data-edition]");
  function clearPreview() {
    for (const letter of letters) letter.hidden = true;
  }
  form.addEventListener("change", clearPreview);
  form.addEventListener("reset", clearPreview);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const edition = new FormData(form).get("edition");
    for (const letter of letters) {
      letter.hidden = letter.dataset.edition !== edition;
      if (!letter.hidden) letter.scrollIntoView({ block: "nearest" });
    }
  });
  clearPreview();
  form.hidden = false;
}
