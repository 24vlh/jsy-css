(() => {
  // Optional. Keep a valid submission on this page and report the selection.
  const exportForm = document.getElementById("export-format");
  const result = exportForm.querySelector("output");
  exportForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const format = new FormData(exportForm).get("file");
    result.value = `${format.toUpperCase()} selected.`;
  });
  exportForm.addEventListener("change", () => {
    result.value = "";
  });
})();
