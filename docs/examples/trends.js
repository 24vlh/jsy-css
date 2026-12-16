// The table is readable on its own. Inspect those same rows without recalculating the plot.
for (const figure of document.querySelectorAll("[data-inspect-trend]")) {
  const form = figure.querySelector("form");
  const slider = form.querySelector("input");
  const peak = form.querySelector("button");
  const output = form.querySelector("output");
  const rows = Array.from(figure.querySelectorAll("tbody tr"));
  const cursor = figure.querySelector("[data-cursor]");
  const line = cursor.querySelector("line");
  const dot = cursor.querySelector("circle");
  const chart = figure.querySelector(".jsy-trend__chart");
  function inspect(index) {
    slider.valueAsNumber = index;
    const row = rows[index];
    const { x, y } = row.dataset;
    const detail = `${row.cells[0].textContent} · ${row.cells[1].textContent}`;
    output.textContent = detail;
    slider.setAttribute("aria-valuetext", detail);
    line.setAttribute("x1", `${x}%`);
    line.setAttribute("x2", `${x}%`);
    dot.setAttribute("cx", `${x}%`);
    dot.setAttribute("cy", `${y || 0}%`);
    dot.setAttribute("visibility", y === "" ? "hidden" : "visible");
    cursor.setAttribute("visibility", "visible");
    figure.querySelector("tr[aria-current]")?.removeAttribute("aria-current");
    row.setAttribute("aria-current", "true");
  }
  chart.addEventListener("click", (event) => {
    const rect = chart.getBoundingClientRect();
    const fraction = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    inspect(Math.round(fraction * (rows.length - 1)));
  });
  slider.addEventListener("input", () => inspect(slider.valueAsNumber));
  peak.addEventListener("click", () => inspect(Number(peak.dataset.peak)));
  // Reset fires before the browser restores the range. Update all four views together.
  form.addEventListener("reset", () => inspect(Number(slider.defaultValue)));
  inspect(slider.valueAsNumber);
  form.hidden = false;
}
