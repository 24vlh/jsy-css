for (const group of document.querySelectorAll("[data-priorities]")) {
  const list = group.querySelector("ol");
  function numberRows() {
    for (const [index, row] of Array.from(list.children).entries()) {
      row.querySelector(".jsy-reorder__position").textContent = String(index + 1);
      row.querySelector("button").hidden = index === 0;
    }
  }
  for (const row of list.children) {
    const move = row.querySelector("button");
    move.addEventListener("click", () => {
      const previous = row.previousElementSibling;
      if (!previous) return;
      previous.before(row);
      numberRows();
      const position = row.querySelector(".jsy-reorder__position").textContent;
      group.querySelector("output").textContent =
        `${row.querySelector("strong").textContent} moved to position ${position}.`;
      (move.hidden ? previous.querySelector("button") : move).focus();
    });
  }
  numberRows();
}
