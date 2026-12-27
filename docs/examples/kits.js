for (const form of document.querySelectorAll("form[data-kit]")) {
  const summary = form.querySelector("[data-packing]");
  const list = summary.querySelector("dl");
  const total = summary.querySelector("output");
  function updateKit() {
    let grams = 0;
    list.replaceChildren();
    for (const input of form.querySelectorAll("input:checked")) {
      const row = document.createElement("div");
      const item = document.createElement("dt");
      const weight = document.createElement("dd");
      item.textContent = input.value;
      weight.textContent = `${input.dataset.grams} g`;
      row.append(item, weight);
      list.append(row);
      grams += Number(input.dataset.grams);
    }
    total.textContent = `Total weight · ${grams} g`;
  }
  form.addEventListener("change", updateKit);
  form.addEventListener("reset", () => requestAnimationFrame(updateKit));
  window.addEventListener("pageshow", updateKit);
  updateKit();
  summary.hidden = false;
  form.querySelector("[data-manual]").hidden = true;
}
