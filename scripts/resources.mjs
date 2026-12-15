import { environments } from "./environments.mjs";
import { stations } from "./stations.mjs";

// Immutable samples from the morning capture, independent of later edits to live settings.
const snapshots = ["build", "tests", "web", "docs", "data"].map((id, index) => {
  const { name, system, memory, disk } = environments.find((item) => item.id === id);
  return {
    id,
    name,
    folder: index < 2 ? "Automation" : "Workspaces",
    kind: "Environment snapshot",
    facts: { Distribution: system, "Disk in use": `${disk} GB`, "Memory limit": memory },
    earlier: { "Memory limit": memory === "4 GB" ? "2 GB" : "4 GB", Distribution: system },
    oldest: { "Memory limit": "2 GB", Distribution: null },
  };
});

const reports = stations.map(({ name, time, height, status }, index) => ({
  id: `station-${index + 1}`,
  name,
  folder: status === "online" ? "Current readings" : "Late readings",
  kind: "Station report",
  facts: { "Last reading": time, Height: `${height} m`, Review: "Published" },
  earlier: { Review: "Checked", Height: `${height} m` },
  oldest: { Review: "Draft", Height: null },
}));

const folderIcon =
  '<svg aria-hidden="true" class="jsy-icon" viewBox="0 0 24 24"><path d="M3 5h7l2 3h9v12H3zM3 10h18"/></svg>';
const fileIcon =
  '<svg aria-hidden="true" class="jsy-icon" viewBox="0 0 24 24"><path d="M5 2h10l4 4v16H5zM14 2v6h5M9 12h6m-6 4h4"/></svg>';

function branch([folder, items], index) {
  const rows = items.map(
    ({ id, name }) => `<li class="jsy-collection__row">
                <label class="jsy-collection__mark" hidden><input class="jsy-checkbox" type="checkbox" autocomplete="off" aria-label="Select ${name}"></label>
                <a class="jsy-collection__item" href="#resource-${id}">${fileIcon}<span>${name}</span><small>v3</small></a>
              </li>`,
  );
  return `<li>
          <details class="jsy-disclosure" open>
            <summary id="folder-${index}"><span class="jsy-cluster">${folderIcon}${folder} <span class="jsy-badge jsy-badge--subtle">${items.length}</span></span></summary>
            <ul class="jsy-collection jsy-collection--branch">
              ${rows.join("\n              ")}
            </ul>
          </details>
        </li>`;
}

function compare(version, previous, current) {
  const rows = Object.entries(previous).map(([field, before]) => {
    const after = current[field];
    const state = before === null ? "Unknown" : before === after ? "Unchanged" : "Changed";
    return `<div class="jsy-comparison__row">
          <div class="jsy-comparison__field">${field} <span class="jsy-badge jsy-badge--${before === null ? "warning" : "subtle"}">${state}</span></div>
          <dl class="jsy-comparison__values jsy-comparison__values--pair" aria-label="${field}">
            <div><dt>${version}</dt><dd>${before ?? "Not recorded"}</dd></div>
            <div><dt>v3</dt><dd>${after}</dd></div>
          </dl>
        </div>`;
  });
  return `<details class="jsy-disclosure"${version === "v2" ? " open" : ""}>
      <summary>Compare ${version} with v3</summary>
      <div class="jsy-disclosure__body jsy-comparison">${rows.join("\n        ")}</div>
    </details>`;
}

function inspection({ id, name, kind, facts, earlier, oldest }, path = "") {
  const changed = Object.keys(earlier).find((field) => earlier[field] !== facts[field]);
  const missing = Object.keys(oldest).find((field) => oldest[field] === null);
  const data = Object.entries(facts).map(
    ([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`,
  );
  return `<article id="resource-${id}" tabindex="-1" class="jsy-stack" aria-labelledby="heading-${id}">
    ${path}
    <header class="jsy-cluster">
      <h3 id="heading-${id}">${name}</h3>
      <span class="jsy-badge jsy-badge--subtle">${kind}</span>
    </header>
    <dl class="jsy-facts">${data.join("\n      ")}</dl>
    <h4>Version history</h4>
    <ol class="jsy-timeline">
      <li><strong>v3 · Latest</strong> · Morning archive <span>at <time>10:30</time></span></li>
      <li><strong>v2</strong> · ${changed} · ${earlier[changed]}</li>
      <li><strong>v1</strong> · ${missing} not recorded</li>
    </ol>
    <div class="jsy-accordion">
      ${compare("v2", earlier, facts)}
      ${compare("v1", oldest, facts)}
    </div>
    ${path ? '<a href="#resource-list" class="jsy-link jsy-link--action" data-return>Back to list</a>' : ""}
  </article>`;
}

function explorer(template, records) {
  const groups = Array.from(Map.groupBy(records, (item) => item.folder));
  const articles = groups.flatMap(([folder, items], index) =>
    items.map((item) =>
      inspection(
        item,
        `<nav class="jsy-breadcrumbs" aria-label="Resource location">
        <ol>
          <li><a href="#resource-list" class="jsy-link">All resources</a></li>
          <li><a href="#folder-${index}" class="jsy-link">${folder}</a></li>
          <li><span aria-current="location">${item.name}</span></li>
        </ol>
      </nav>`,
      ),
    ),
  );
  return template
    .replace("<!-- folders -->", () => groups.map(branch).join("\n        "))
    .replace("<!-- inspections -->", () => articles.join("\n  "));
}

export function resourceExamples(template) {
  const desktop = explorer(template, snapshots);
  const panel = explorer(template, reports);
  const versions = inspection(snapshots[0]);
  return (html) =>
    html
      .replace("<!-- snapshot versions -->", () => versions)
      .replace("<!-- snapshot explorer -->", () => desktop)
      .replace("<!-- report explorer -->", () => panel);
}
