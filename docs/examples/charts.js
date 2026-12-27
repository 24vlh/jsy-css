// The numbers stand in the table. Moving over a picture or pressing an arrow key reads one row of it.
(() => {
  for (const figure of document.querySelectorAll("[data-read-chart]")) {
    const plot = figure.querySelector(".jsy-chart__plot");
    const reader = plot.querySelector("input");
    const columns = [...plot.querySelectorAll(".jsy-chart__columns > *")];
    const points = plot.querySelectorAll(".jsy-chart__point");
    const heading = plot.querySelector(".jsy-chart__reading > strong");
    const values = plot.querySelectorAll(".jsy-legend__value");
    const rows = [...figure.querySelectorAll("tbody tr")];
    const names = [...figure.querySelectorAll("thead th")].slice(1);

    function read(index) {
      const [period, ...cells] = [...rows[index].cells].map((cell) => cell.textContent.trim());
      const steps = columns.length ? (index + 0.5) / rows.length : index / (rows.length - 1);
      plot.style.setProperty("--jsy-chart-at", 100 * steps);
      reader.valueAsNumber = index;
      reader.setAttribute(
        "aria-valuetext",
        `${period}. ${cells.map((value, i) => `${names[i].textContent} ${value}`).join(", ")}`,
      );
      heading.textContent = period;
      cells.forEach((value, i) => {
        values[i].textContent = value;
        if (!points[i]) return;
        points[i].hidden = Number.isNaN(Number(value));
        points[i].style.setProperty("--jsy-value", Number(value) || 0);
      });
      columns.forEach((column, i) => {
        column.toggleAttribute("data-jsy-current", i === index && "jsyActive" in plot.dataset);
      });
    }
    function show(active) {
      plot.toggleAttribute("data-jsy-active", active);
      read(reader.valueAsNumber);
    }
    function point(event) {
      const area = reader.getBoundingClientRect();
      const place = Math.min(0.999, Math.max(0, (event.clientX - area.left) / area.width));
      const last = rows.length - 1;
      plot.toggleAttribute("data-jsy-active", true);
      read(columns.length ? Math.floor(place * rows.length) : Math.round(place * last));
    }
    plot.addEventListener("pointermove", point);
    plot.addEventListener("pointerdown", point);
    plot.addEventListener("pointerleave", (event) => {
      // A finger is gone as soon as it lifts. Its reading stays.
      if (event.pointerType !== "touch" && reader !== document.activeElement) show(false);
    });
    reader.addEventListener("input", () => show(true));
    reader.addEventListener("focus", () => show(true));
    reader.addEventListener("blur", () => show(false));
    reader.addEventListener("keydown", (event) => {
      if (event.key === "Escape") show(false);
    });
    reader.hidden = false;
    show(false);
  }
})();
