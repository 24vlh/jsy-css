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

// Keep the station workspace and its pending transfers out of the observer view.
const gateway = document.getElementById("gateway");
const consoleArea = document.getElementById("station-console");
const rail = document.querySelector(".jsy-shell__sidebar");
const panelBody = rail.parentElement;
const connection = document.getElementById("station-connection");
const menu = document.querySelector(".jsy-shell__menu");
// These links stay on the page, so the menu closes as soon as one is chosen.
rail.addEventListener("click", ({ target }) => {
  if (target.closest("a") && rail.matches(":popover-open")) rail.hidePopover();
});
gateway.addEventListener("gatewayrole", ({ detail }) => {
  menu.hidden = detail !== "admin";
  if (detail === "admin") {
    if (!rail.isConnected) panelBody.prepend(rail);
    if (!consoleArea.isConnected) gateway.after(consoleArea);
  } else {
    rail.remove();
    consoleArea.remove();
  }
});
const target = document.querySelector("[data-simulation] [data-context]");
target.addEventListener("contextchange", () => {
  const allowed = target.dataset.allowed === "true";
  connection.textContent = allowed
    ? "Gateway connected"
    : "Gateway unverified · Last reported values";
  gateway.dispatchEvent(new CustomEvent("gatewaycontext", { detail: allowed }));
});

// One session timeline entry per attempt, updated as new evidence arrives.
const events = document.getElementById("events");
gateway.addEventListener("gatewayreceipt", ({ detail }) => {
  let li = events.querySelector(`[data-device-id="${detail.id}"]`);
  if (!li) {
    li = document.createElement("li");
    li.dataset.deviceId = detail.id;
    li.dataset.source = detail.category;
    const time = document.createElement("time");
    time.dateTime = new Date().toISOString();
    time.textContent = new Date(time.dateTime).toLocaleTimeString();
    const inspect = document.createElement("button");
    inspect.className = "jsy-button jsy-button--quiet";
    inspect.type = "button";
    inspect.onclick = () =>
      gateway.dispatchEvent(new CustomEvent("gatewayopen", { detail: detail.id }));
    li.append(time, inspect);
    events.prepend(li);
  }
  li.querySelector("button").textContent = detail.text;
});
