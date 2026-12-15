for (const section of document.querySelectorAll("[data-models]")) {
  const filter = section.querySelector("input");
  const rows = section.querySelectorAll(".jsy-comparison__row");
  const count = section.querySelector("output");
  function updateRows() {
    let visible = 0;
    for (const row of rows) {
      row.hidden = filter.checked && row.hasAttribute("data-shared");
      if (!row.hidden) visible++;
    }
    count.textContent = `${visible} of ${rows.length} specifications`;
  }
  filter.addEventListener("change", updateRows);
  filter.form.addEventListener("reset", () => requestAnimationFrame(updateRows));
  window.addEventListener("pageshow", updateRows);
  updateRows();
  filter.form.hidden = false;
}
