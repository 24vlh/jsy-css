import { trend } from "./trends.mjs";

export const stationSlug = (name) => name.toLowerCase().replaceAll(" ", "-");

// One fictional 10:30 snapshot for the guide, the standalone examples and the panel.
export const stations = [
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
  return `<details class="jsy-disclosure" data-station="${stationSlug(name)}" data-status="${status}">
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
    : `<label><input hidden type="checkbox" class="jsy-checkbox" aria-label="Select ${name}"><strong>${name}</strong></label>`;
  return `<tr data-status="${status}"${compare ? ` data-station="${stationSlug(name)}"` : ""}>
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
  return `<table class="jsy-table jsy-table--pinned" style="--jsy-table-min:60em" aria-label="Station comparison at 10:30">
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

const delayed = stations.filter((s) => s.status === "delayed");

function delayedFacts() {
  return delayed
    .map(
      ({ name, height, time, age }) =>
        `<div><dt>${name}</dt><dd>${height} m at <time>${time}</time> · ${age} minutes old</dd></div>`,
    )
    .join("\n          ");
}

function delayedTimeline() {
  return delayed
    .toSorted((a, b) => b.age - a.age)
    .map(
      ({ name, height, time }) =>
        `<li><time>${time}</time><strong>${name} reported</strong><div>Last recorded height of ${height} m.</div></li>`,
    )
    .join("\n      ");
}

const basin = stations.find((station) => station.name === "North basin");
const heights = [0.7, 0.9, 1.3, 1.2, 1.5, null, 1.8, 2.1, 2.5, 2.2, 1.4, 1.5, basin.height];

function stationTrend() {
  return trend({
    name: `${basin.name} · water height (m)`,
    unit: "m",
    scale: 3,
    values: heights,
  });
}

function stationLog() {
  const messages = stations.map(({ name, time, height, age }) => ({
    time,
    age,
    source: "Gauge",
    text: `${name} · ${height} m`,
  }));
  messages.push(
    { time: "10:00", age: 30, source: "Gateway", text: "Station link check completed" },
    { time: "10:15", age: 15, source: "Report", text: "Waiting for two stations" },
    { time: "10:30", age: 0, source: "Gateway", text: "Connection confirmed" },
  );
  for (const station of delayed) {
    messages.push({
      time: "10:30",
      age: 0,
      source: "Report",
      text: `${station.name} · stale reading from ${station.time}`,
    });
  }
  messages.push({ time: "10:30", age: 0, source: "Report", text: "Morning report published" });
  return messages
    .sort((a, b) => b.age - a.age)
    .map(
      ({ time, age, source, text }) =>
        `<div class="jsy-log__entry" data-source="${source}" data-age="${age}">
        <time>${time}</time> <strong>${source}</strong> <span>${text}</span>
      </div>`,
    )
    .join("\n      ");
}

export function stationPicker(template, page) {
  const multiple = page !== "searchable-selection";
  const initial = page === "chips" ? ["north-basin", "harbour-entrance", "east-channel"] : [];
  const options = stations.map(({ name, time, height }) => {
    const id = stationSlug(name);
    const more = multiple
      ? ""
      : ` data-src="./images/${id}.svg" data-detail="${height} m at ${time}"`;
    return `<option value="${id}"${more}${initial.includes(id) ? " selected" : ""}>${name}</option>`;
  });
  // A long list is easier to read in groups.
  if (!multiple) {
    options.splice(3, 0, "</optgroup>", '<optgroup label="On the open coast">');
    options.unshift('<optgroup label="Inside the harbour">');
    options.push("</optgroup>");
  }
  return template
    .replace(
      "{{station label}}",
      page === "panel" ? "Filter by station" : multiple ? "Add stations" : "Report station",
    )
    .replace(" multiple>", multiple ? " multiple>" : ">")
    .replace("<!-- station options -->", options.join("\n    "));
}

function visitRow({ name, time }, index) {
  const action = (
    direction,
  ) => `<button type="button" class="jsy-button jsy-button--icon" data-move="${direction}" aria-label="Move ${name} ${direction}" title="Move ${direction}">
          <!-- glyph Arrow ${direction} -->
        </button>`;
  return `<li data-visit="${stationSlug(name)}">
      <span class="jsy-reorder__handle" aria-hidden="true" hidden>
        <!-- glyph Drag handle -->
      </span>
      <span class="jsy-reorder__position" aria-hidden="true">${index + 1}</span>
      <div class="jsy-reorder__label"><strong>${name}</strong><br><small>Last report ${time}</small></div>
      <div class="jsy-reorder__actions" hidden>
        ${action("up")}
        ${action("down")}
      </div>
    </li>`;
}

function selectionRows(id) {
  const count = id === "guided-forms" ? 2 : id === "menus" ? 3 : stations.length;
  return stations
    .slice(0, count)
    .map(
      ({ name, status, time, height, indicator }) =>
        `<label class="jsy-choice jsy-choice--card" data-station="${name}" data-status="${status}" data-height="${height}" data-time="${time}">
      <input type="checkbox" class="jsy-checkbox" value="${stationSlug(name)}"${id === "guided-forms" ? " checked" : ""}>
      <span class="jsy-cluster jsy-cluster--between jsy-grow">
        <span><strong>${name}</strong><small>${height} m · ${time}</small></span>
        ${indicator}
      </span>
    </label>`,
    )
    .join("\n    ");
}

export function stationExamples(html, id) {
  return html
    .replace("<!-- selection rows -->", () => selectionRows(id))
    .replace("<!-- visit rows -->", () => stations.map(visitRow).join("\n    "))
    .replace("<!-- delayed facts -->", delayedFacts)
    .replace("<!-- delayed timeline -->", delayedTimeline)
    .replace("<!-- station trend -->", stationTrend)
    .replaceAll("<!-- heights -->", () => JSON.stringify(heights).replaceAll(",", ", "))
    .replace("<!-- station log -->", stationLog)
    .replace("<!-- station details -->", () => stations.map(details).join("\n        "))
    .replace("<!-- station comparison -->", comparison)
    .replace("<!-- station rows -->", () => stations.map((s) => row(s, false)).join("\n        "));
}
