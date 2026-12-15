import { chart, directory, plots } from "./cards.mjs";
import { stationPrint } from "./figures.mjs";
import { stationLesson } from "./lessons.mjs";
import { stationSlug, stations } from "./stations.mjs";

const notes = {
  "North basin": {
    area: "Open coast",
    landmark: "Lighthouse",
    intro: "A striped lighthouse marks the rocky point where the basin opens to the sea.",
    detail:
      "Trace the morning climb, then look across to the second crest. The water reaches almost the same height twice. At the harbour mouth the first rise is much steeper.",
  },
  "Harbour entrance": {
    area: "Waterfront",
    landmark: "East wharf",
    intro: "A white sail passes the crane on the east wharf, just beyond the harbour wall.",
    detail:
      "Look at the first arch. The line reaches the top quickly and takes much longer to come down. Compare the slopes on either side of the first crest at North basin.",
    compare: "North basin",
  },
  "South quay": {
    area: "Waterfront",
    landmark: "Red roofs",
    intro: "From the fishing boat, a line of red roofs runs the length of the quay.",
    detail:
      "Follow the first rise to its highest point. The evening crest clears it easily. At East channel the taller of the two peaks comes first.",
  },
  "Outer pier": {
    area: "Open coast",
    landmark: "Pier hut",
    intro: "A single lamp shines at the end of the wooden pier, well out over the water.",
    detail:
      "Follow the row of posts out from the shore. Imagine the water climbing up the wood all morning. Around midday the line flattens into one long crest before it turns down.",
  },
  "Western inlet": {
    area: "Waterways",
    landmark: "Wooded banks",
    intro: "Two wooded banks frame a narrow stretch of sunlight and a lone paddler.",
    detail:
      "The long, level stretch sits at the bottom of the curve. At Outer pier the line also flattens near midday, but there the water is close to its highest point.",
    compare: "Outer pier",
  },
  "East channel": {
    area: "Waterways",
    landmark: "Suspension bridge",
    intro: "A tug approaches the central span of the suspension bridge across the channel.",
    detail:
      "The morning peak towers over the second rise. Compare the two crests at South quay and see how the order changes.",
    compare: "South quay",
  },
};

// One address per station, shared by the directory, charts and adjacent pages.
const places = stations.map(({ name, height, time }) => ({
  ...stationPrint(name),
  ...notes[name],
  slug: stationSlug(name),
  height,
  time,
  plot: plots.find((plot) => plot.name === name),
  lesson: stationLesson(name),
}));
export const profiles = Object.fromEntries(places.map((place) => [place.slug, place]));

function facts({ landmark, plot, time, height }) {
  return `<dl class="jsy-facts jsy-facts--grid">
    <div><dt>Landmark</dt><dd>${landmark}</dd></div>
    <div><dt>Tide curve</dt><dd>${plot.shape}</dd></div>
    <div><dt>Sample time</dt><dd><time dir="ltr">${time}</time></dd></div>
    <div><dt>Water level</dt><dd>${height} m</dd></div>
  </dl>`;
}

function summary(place, full, heading = full ? "h1" : "h2") {
  const { name, area, plate, path, alt, intro, slug, focus } = place;
  const action = full
    ? '<a class="jsy-link jsy-link--action" href="#tide">Study the tide ↓</a>'
    : `<a class="jsy-link jsy-link--action" href="./${slug}.html">Explore ${name} →</a>`;
  return `<div class="jsy-place">
    <div class="jsy-place__layout">
      <div class="jsy-place__media jsy-media jsy-media--crop" style="--jsy-media-position:${focus} center">
        <img src="./${path}" width="1800" height="830" alt="${alt}">
      </div>
      <div class="jsy-place__body">
        <p class="jsy-prose__meta">${area} · Station ${String(plate).padStart(2, "0")}</p>
        <${heading} class="jsy-place__title">${name}</${heading}>
        <p class="jsy-prose__lead">${intro}</p>
        ${facts(place)}
        <div class="jsy-cluster">
          ${action}
          <a class="jsy-link jsy-link--action" href="./${path}">Open full print</a>
        </div>
      </div>
    </div>
  </div>`;
}

// The guide compares just the part of the article that changes between layouts.
export function detailPanel(place, complete = false) {
  const title = complete ? '<h3 id="tide" tabindex="-1">A day at ' : "<h3>";
  const extra = place.lesson
    ? stationLesson(place.name, { nativeOnly: true })
    : `<div class="jsy-stack">
      <p>${place.detail}</p>
      <a class="jsy-link jsy-link--action" href="./article.html">How to read a tide chart</a>
      <a class="jsy-link jsy-link--action" href="./gallery.html#${place.plot.id}">Compare charts</a>
    </div>`;
  return `<div class="${complete ? "jsy-grid" : "jsy-stack"}">
    <section class="jsy-stack">
      ${title}${place.name}</h3>
      <figure class="jsy-figure">
        <div class="jsy-media" style="padding:var(--jsy-gap)">
          ${chart(place.plot)}
        </div>
        <figcaption class="jsy-figure__caption">${place.plot.desc}</figcaption>
      </figure>
    </section>
    ${extra}
  </div>`;
}

export function detailLinks(video) {
  return places
    .filter((place) => Boolean(place.lesson) === video)
    .map(({ slug, name }) => `<a href="./${slug}.html">${name}</a>`)
    .join("\n");
}

function card({ name, area, path, intro, slug, plate }) {
  return `<article class="jsy-card">
    <div class="jsy-card__media"><img src="./${path}" alt="" width="1800" height="830"></div>
    <div class="jsy-card__body">
      <span class="jsy-card__meta">${area} · Station ${String(plate).padStart(2, "0")}</span>
      <h2 class="jsy-card__title"><a class="jsy-link" href="./${slug}.html">${name}</a></h2>
      <p data-description>${intro}</p>
    </div>
  </article>`;
}

function overview(current) {
  return places
    .map(({ name, slug, path, landmark }) => {
      const here = current === slug;
      const label = `<img class="jsy-overview__image" src="./${path}" alt="" width="1800" height="830">
        <span class="jsy-overview__label">${name}<small>${here ? "Current station" : landmark}</small></span>`;
      return here
        ? `<li><span aria-current="page">${label}</span></li>`
        : `<li><a href="./${slug}.html">${label}</a></li>`;
    })
    .join("\n      ");
}

function neighbour(place, previous) {
  if (!place) return "";
  return `<a rel="${previous ? "prev" : "next"}" href="./${place.slug}.html">
    <span class="jsy-sequence__direction">${previous ? "Previous station" : "Next station"}</span>${place.name}
  </a>`;
}

function furtherStudy({ lesson, compare }) {
  if (lesson)
    return `<section class="jsy-stack">
    <h2>Watch the tide change</h2>
    ${lesson}
  </section>`;
  return `<section class="jsy-stack">
    <h2>Compare the two views</h2>
    <p>Look at the scale of the boat in the print, then follow the tide at a second station.</p>
    <a class="jsy-link" href="./essay.html">Read “How big is the bay?”</a>
    <a class="jsy-link" href="./gallery.html#film-${stationSlug(compare)}">Watch the tide at ${compare}</a>
  </section>`;
}

export function placeExamples(layout) {
  const collection = directory(layout, places, card, "places", "Area", (place) => place.area);
  return (html, place) => {
    if (!place) {
      return html
        .replace("<!-- detail header -->", () => summary(profiles["south-quay"], true, "h2"))
        .replace("<!-- detail body -->", () => detailPanel(profiles["south-quay"], true))
        .replace("<!-- place directory -->", () => collection)
        .replace("<!-- place summary -->", () => summary(places[0], false))
        .replace("<!-- station overview -->", () => overview());
    }
    const { name, slug, plot, detail, plate } = place;
    return html
      .replaceAll("{{station}}", name)
      .replace("<!-- place summary -->", () => summary(place, true))
      .replace("<!-- station chart -->", () => chart(plot))
      .replace("{{curve}}", plot.desc)
      .replace("{{detail}}", detail)
      .replace("{{chart}}", plot.id)
      .replace("<!-- further study -->", () => furtherStudy(place))
      .replace("<!-- station overview -->", () => overview(slug))
      .replace("<!-- previous station -->", () => neighbour(places[plate - 2], true))
      .replace("<!-- next station -->", () => neighbour(places[plate], false));
  };
}
