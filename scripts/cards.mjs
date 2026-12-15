import { scene } from "./scenes.mjs";
import { stationSlug, stations } from "./stations.mjs";

// The gallery, related reading and component examples all refer to the same six plots.
const curves = {
  "North basin": {
    shape: "Twin peaks",
    desc: "Two peaks of similar height over one day.",
    d: "M0 104Q55 104 90 53T180 12C245 24 226 112 310 112S390 5 460 10S530 110 600 104",
  },
  "Harbour entrance": {
    shape: "Twin peaks",
    desc: "A steep rise and a long fall over one day.",
    d: "M0 103C80 111 75 4 136 12S256 122 364 106S391 8 450 16S560 95 600 100",
  },
  "South quay": {
    shape: "Uneven peaks",
    desc: "A low crest followed by a higher one over one day.",
    d: "M0 92Q40 114 86 76T195 58T312 98T422 53T520 22T600 90",
  },
  "Outer pier": {
    shape: "Broad crest",
    desc: "A gradual rise to a broad crest over one day.",
    d: "M0 116Q120 97 202 47T409 20T600 104",
  },
  "Western inlet": {
    shape: "Twin peaks",
    desc: "A flat interval between two peaks over one day.",
    d: "M0 107C80 90 64 18 153 22S187 85 277 85H340C430 85 429 14 490 16S550 96 600 102",
  },
  "East channel": {
    shape: "Uneven peaks",
    desc: "A small rise after the main peak over one day.",
    d: "M0 97C80 100 66 8 155 12S272 109 335 108S443 63 480 69S539 108 600 105",
  },
};
export const plots = stations.map(({ name }, index) => ({
  name,
  id: `plot-${index + 1}`,
  ...curves[name],
}));

export function chart({ d }) {
  return `<svg viewBox="0 0 600 130" aria-hidden="true" style="display:block;width:100%;color:var(--jsy-color-action)">
          <path d="M0 37H600M0 86H600" stroke="var(--jsy-color-border)" stroke-dasharray="6 6"/>
          <path d="${d}V130H0Z" fill="currentColor" opacity=".12"/>
          <path d="${d}" fill="none" stroke="currentColor" stroke-width="3" vector-effect="non-scaling-stroke"/>
        </svg>
        <div class="jsy-cluster" style="justify-content:space-between;color:var(--jsy-color-text-muted)" aria-hidden="true"><small>00:00</small><small>12:00</small><small>24:00</small></div>`;
}

function featuredCurve(plot) {
  return `<figure>
    <div class="jsy-media">${chart(plot)}</div>
    <figcaption>
      <a class="jsy-link jsy-link--action" href="./gallery.html#${plot.id}">${plot.name} →</a>
      <p>${plot.desc}</p>
    </figcaption>
  </figure>`;
}

function plotCard(plot) {
  return `<figure class="jsy-card jsy-card--soft" id="${plot.id}" tabindex="-1">
      <div class="jsy-card__media" style="padding:var(--jsy-gap)">${chart(plot)}</div>
      <figcaption class="jsy-card__body">
        <span class="jsy-card__meta">${plot.shape}</span>
        <strong class="jsy-card__title"><a class="jsy-link" href="./${stationSlug(plot.name)}.html">${plot.name}</a></strong>
        <span data-description>${plot.desc}</span>
      </figcaption>
    </figure>`;
}

function stationCard({ name, id, desc, shape }) {
  return `<article class="jsy-card">
      <div class="jsy-card__media">${scene(name)}</div>
      <div class="jsy-card__body">
        <span class="jsy-card__meta">${shape} · 24 hours</span>
        <h3 class="jsy-card__title">${name}</h3>
        <p data-description>${desc}</p>
        <div class="jsy-card__actions">
          <a class="jsy-link jsy-link--action" href="./gallery.html#${id}" aria-label="View chart for ${name}">View chart</a>
        </div>
      </div>
    </article>`;
}

const tools = [
  [
    "Environments",
    "Manage",
    "Start or stop a sample and check its distribution and memory limit.",
    "environments",
    "M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v6H3zM14 15h7v6h-7z",
  ],
  [
    "Storage",
    "Monitor",
    "Check available space and compare disk usage across environments.",
    "storage",
    "M3 13 6 4h12l3 9v7H3zM3 13h18M7 16h1m8 0h1",
  ],
  [
    "Memory plan",
    "Manage",
    "Review a new memory limit for the build runner before applying it.",
    "memory",
    "M3 6h18v11H3zM7 9v5m5-5v5m5-5v5M6 17v3m6-3v3m6-3v3",
  ],
  [
    "Snapshots",
    "Manage",
    "Inspect saved versions and review where to copy them.",
    "snapshots",
    "M3 5h7l2 3h9v12H3zM3 10h18",
  ],
  [
    "Activity",
    "Monitor",
    "Find starts, stops and changes recorded in this session.",
    "activity",
    "M3 12a9 9 0 1 1 3 6M3 5v7h6m3-5v5l4 2",
  ],
].map(([name, shape, desc, id, path]) => ({ name, shape, desc, id, path }));

function toolCard({ name, id, shape, desc, path }) {
  return `<article class="jsy-card">
      <div class="jsy-card__body">
        <span class="jsy-card__meta"><svg class="jsy-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>${shape}</span>
        <h3 class="jsy-card__title">${name}</h3>
        <p data-description>${desc}</p>
        <div class="jsy-card__actions"><a class="jsy-link jsy-link--action" href="#${id}">Open ${name.toLowerCase()}</a></div>
      </div>
    </article>`;
}

export function directory(template, items, render, label, filter, category = (item) => item.shape) {
  const values = new Set(items.map(category));
  const options = Array.from(values, (name) => `<option>${name}</option>`).join("");
  const entries = items.map((item) => `<li data-category="${category(item)}">${render(item)}</li>`);
  return template
    .replaceAll("{{label}}", label)
    .replace("{{filter}}", filter)
    .replace("<!-- categories -->", () => options)
    .replace("<!-- entries -->", () => entries.join("\n    "));
}

export function cardExamples(layout, reel) {
  const slides = plots.map((plot) => `<li>${stationCard(plot)}</li>`).join("\n    ");
  const carousel = reel.replace("<!-- slides -->", () => slides);
  const stations = directory(layout, plots, stationCard, "stations", "Curve shape");
  const gallery = directory(layout, plots, plotCard, "charts", "Curve shape");
  const shapes = new Set(plots.map((plot) => plot.shape));
  const featured = Array.from(shapes, (shape) =>
    featuredCurve(plots.find((plot) => plot.shape === shape)),
  );
  const desktop = directory(layout, tools, toolCard, "tools", "Task");
  return (html) =>
    html
      .replace("<!-- media card -->", () => stationCard(plots[0]))
      .replace("<!-- basin curve -->", () => chart(plots[0]))
      .replace("<!-- featured curves -->", () => featured.join("\n"))
      .replace("<!-- station carousel -->", () => carousel)
      .replace("<!-- station directory -->", () => stations)
      .replace("<!-- chart directory -->", () => gallery)
      .replace("<!-- tool directory -->", () => desktop);
}
