// Apply the same station selection to the disclosures and comparison rows.
const filters = document.getElementById("station-filters");
const stations = filters.elements.namedItem("stations");
const result = filters.querySelector("[data-matches]");
const reports = document.querySelectorAll("[data-station]");

function filterStations() {
  const selected = new Set(Array.from(stations.selectedOptions, (option) => option.value));
  const status = filters.elements.namedItem("availability").value;
  let count = 0;
  for (const report of reports) {
    report.hidden = selected.size > 0 && !selected.has(report.dataset.station);
    if (
      report.matches("details") &&
      !report.hidden &&
      (status === "all" || report.dataset.status === status)
    )
      count++;
  }
  result.textContent = count
    ? `${count} ${count === 1 ? "station" : "stations"} shown`
    : "No stations match. Change the status or remove a station filter.";
  document.querySelector(".comparison").hidden = !count;
}

filters.addEventListener("change", filterStations);
filters.addEventListener("reset", () => requestAnimationFrame(filterStations));
filters.querySelector("[data-station-search]").hidden = false;
result.hidden = false;
filterStations();
