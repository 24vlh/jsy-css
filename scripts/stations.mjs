// One fictional 10:30 snapshot for the guide, the standalone examples and the panel.
const stations = [
  ["North basin", "10:30", 1.6],
  ["Harbour entrance", "09:50", 1.2],
  ["South quay", "10:29", 2.1],
  ["Outer pier", "10:30", 2.9],
  ["Western inlet", "10:28", 1.7],
  ["East channel", "09:45", 1.4],
].map(([name, time, height], index) => {
  const [hours, minutes] = time.split(":").map(Number);
  const age = 630 - (hours * 60 + minutes);
  const late = age > 15;
  const status = late ? "delayed" : "online";
  const indicator = `<span class="jsy-status jsy-status--${late ? "warning" : "positive"}">${late ? "Delayed" : "Online"}</span>`;
  const link = `<a class="jsy-link jsy-link--action" href="./gallery.html#plot-${index + 1}" aria-label="View curve for ${name}">View curve</a>`;
  return { name, time, height, age, status, indicator, link };
});

function details({ name, time, height, status, indicator, link }) {
  return `<details class="jsy-disclosure" data-status="${status}">
          <summary><span class="jsy-cluster"><span>${name}</span>${indicator}</span></summary>
          <div class="jsy-disclosure__body jsy-cluster">
            <span>Last report ${time}</span>
            <span>Height ${height} m</span>
            ${link}
          </div>
        </details>`;
}

function row({ name, time, height, age, status, indicator, link }, compare) {
  const label = compare
    ? name
    : `<label><input hidden type="checkbox" class="jsy-checkbox jsy-table__select" aria-label="Select ${name}"><strong>${name}</strong></label>`;
  return `<tr data-status="${status}">
          <th scope="row">${label}</th>
          <td>${indicator}</td>
          <td class="jsy-table__number">${time}</td>
          <td class="jsy-table__number">${height.toFixed(1)}</td>${
            compare
              ? `
          <td class="jsy-table__number">${age}</td>`
              : ""
          }
          <td>${link}</td>
        </tr>`;
}

function comparison() {
  return `<table class="jsy-table jsy-table--pinned" style="--jsy-table-min:62em" aria-label="Station comparison at 10:30">
      <thead>
        <tr>
          <th scope="col">Station</th>
          <th scope="col">Status</th>
          <th scope="col" class="jsy-table__number">Last report</th>
          <th scope="col" class="jsy-table__number">Height (m)</th>
          <th scope="col" class="jsy-table__number">Age (min)</th>
          <th scope="col">24-hour chart</th>
        </tr>
      </thead>
      <tbody>
        ${stations.map((s) => row(s, true)).join("\n        ")}
      </tbody>
    </table>`;
}

export function stationExamples(html) {
  return html
    .replace("<!-- station details -->", () => stations.map(details).join("\n        "))
    .replace("<!-- station comparison -->", comparison)
    .replace("<!-- station rows -->", () => stations.map((s) => row(s, false)).join("\n        "));
}
