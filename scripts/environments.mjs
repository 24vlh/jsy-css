import { trend } from "./trends.mjs";

// The guide and desktop composition render one set of fictional local environments.
export const environments = [
  [
    "web",
    "Web development",
    "Running",
    "Ubuntu",
    "4 GB",
    "18.4",
    "Local web services and build tools.",
  ],
  [
    "build",
    "Build runner",
    "Stopped",
    "Debian",
    "6 GB",
    "11.6",
    "Build packages and check the resulting archives.",
  ],
  [
    "docs",
    "Documentation",
    "Running",
    "Alpine",
    "2 GB",
    "3.8",
    "Serve the documentation for an offline review.",
  ],
  [
    "data",
    "Data tools",
    "Stopped",
    "Fedora",
    "8 GB",
    "8.2",
    "Explore the sample datasets in isolation.",
  ],
  [
    "tests",
    "Integration tests",
    "Stopped",
    "Debian",
    "4 GB",
    "6.0",
    "Run integration checks with disposable test data.",
  ],
].map(([id, name, state, system, memory, disk, description]) => ({
  id,
  name,
  state,
  system,
  memory,
  disk,
  description,
}));

export const buildRunner = environments.find((item) => item.id === "build");

function status(state) {
  return `<span class="jsy-status${state === "Running" ? " jsy-status--positive" : ""}">${state}</span>`;
}

function item({ id, name, state }) {
  return `<li class="jsy-collection__row">
              <a class="jsy-collection__item" href="#env-${id}"><span>${name}</span>${status(state)}</a>
            </li>`;
}

function properties({ id, name, state, system, memory, disk, description }, desktop) {
  const editable = desktop && id === buildRunner.id;
  const button = desktop
    ? `<button hidden type="button" class="jsy-button jsy-button--primary" data-power>${state === "Running" ? "Stop" : "Start"} sample</button>`
    : "";
  return `<article id="env-${id}" tabindex="-1" class="jsy-stack" aria-labelledby="name-${id}">
            <header class="jsy-cluster jsy-cluster--between">
              <h3 id="name-${id}">${name}</h3>
              ${status(state)}
            </header>
            <p>${description}</p>
            <dl class="jsy-facts">
              <div><dt>Distribution</dt><dd>${system}</dd></div>
              <div><dt>Memory limit</dt><dd>${editable ? `<span data-plan-value>${memory}</span><small data-plan-pending hidden></small>` : memory}</dd></div>
              <div><dt>Disk in use</dt><dd>${disk} GB</dd></div>
              <div><dt>Storage format</dt><dd>Virtual disk</dd></div>
            </dl>
            <div class="jsy-cluster">
              ${button}
              ${editable ? '<a class="jsy-button" href="#memory">Change memory</a>' : ""}
              <a class="jsy-link jsy-link--action" href="#environment-list">Back to list</a>
            </div>
          </article>`;
}

function split(desktop) {
  return `<div class="jsy-panel-layout jsy-panel-layout--split">
      <div class="jsy-panel-layout__panes">
        <section class="jsy-panel-layout__list jsy-stack" aria-label="Environments" id="environment-list" tabindex="-1">
          <form class="jsy-field" hidden>
            <label class="jsy-field__label" for="environment-search">Find an environment</label>
            <input id="environment-search" type="search" class="jsy-text-input" autocomplete="off" placeholder="Environment name">
          </form>
          <ul class="jsy-collection">
            ${environments.map(item).join("\n            ")}
          </ul>
          <p hidden>No environments match. Clear the search to see them all.</p>
          <output class="jsy-sr-only"></output>
        </section>
        <div class="jsy-panel-layout__divider" role="separator" tabindex="0" aria-label="Width of the list" aria-orientation="vertical" aria-controls="environment-list" aria-valuemin="28" aria-valuemax="60" aria-valuenow="36" hidden></div>
        <section class="jsy-panel-layout__detail jsy-stack" aria-label="Properties">
          ${environments.map((env) => properties(env, desktop)).join("\n          ")}
        </section>
      </div>
    </div>`;
}

const used = environments.reduce((total, env) => total + Number(env.disk), 0);
const capacity = 64;
const reserve = 4;

function usage() {
  const percentage = (100 * used) / capacity;
  return `<dl class="jsy-metric">
      <dt>Virtual disks</dt>
      <dd>${used} of ${capacity} GB</dd>
      <dd><meter class="jsy-meter" min="0" max="${capacity}" value="${used}" aria-label="Virtual disk usage" aria-valuetext="${used} of ${capacity} GB">${percentage}%</meter></dd>
      <dd>${percentage}% used · ${reserve} GB reserved · ${capacity - used - reserve} GB available</dd>
    </dl>`;
}

function diskTrend() {
  return trend({
    name: "Virtual disk usage (GB)",
    unit: "GB",
    scale: 64,
    values: [33, 35, 34, 41, 46, 45, 51, 54, 49, 47, 45, 46, used],
  });
}

export function environmentExamples(html) {
  return html
    .replace("<!-- disk usage -->", usage)
    .replace("<!-- disk trend -->", diskTrend)
    .replace("<!-- list with details -->", () => split(false))
    .replace("<!-- desktop list with details -->", () => split(true))
    .replace("<!-- storage rows -->", () =>
      environments
        .map(
          ({ name, disk }) =>
            `<tr><th scope="row">${name}</th><td class="jsy-table__number">${disk}</td></tr>`,
        )
        .join("\n"),
    );
}
