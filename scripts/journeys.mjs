import { profiles } from "./places.mjs";

// A fictional trip. Its order is independent of the station directory and its filters.
const days = [
  {
    date: "2025-09-01",
    stops: [
      {
        station: "north-basin",
        point: [94, 132],
        time: "07:15",
        plan: "Start at the lighthouse and sketch the outline of the point.",
        title: "The first stripe of red",
        note: "Before the sun cleared the hills, the lighthouse looked like a dark cutout. The red band appeared first. By the time the whole tower was white and red, its reflection had broken into short strokes on the water.",
      },
      {
        station: "harbour-entrance",
        point: [233, 211],
        time: "16:40",
        plan: "Look across the wharf as the boats come in under sail.",
        title: "A sail hides the crane",
        note: "From the end of the wall I could see the hook hanging above the sheds. A sail slid across it. For a moment the crane seemed to lift the boat, then the mast cleared the hook and the two slipped apart.",
      },
    ],
  },
  {
    date: "2025-09-02",
    stops: [
      {
        station: "south-quay",
        point: [365, 131],
        time: "08:30",
        plan: "Find the fishing boat opposite the row of red roofs.",
        title: "A roof between the masts",
        note: "A little red triangle kept appearing in the gap between the masts. Each time the boat turned against its mooring, a different roof came into view. I counted three before the wind dropped.",
      },
      {
        station: "outer-pier",
        point: [546, 88],
        time: "18:20",
        plan: "Follow the posts out to the lamp at the end of the pier.",
        title: "When the lamp came on",
        note: "All afternoon I had been counting the posts from the shore. In the half-light they merged into a single dark shape. Then the lamp came on at the far end, and a thin yellow line reached halfway back across the water.",
      },
    ],
  },
  {
    date: "2025-09-03",
    stops: [
      {
        station: "western-inlet",
        point: [445, 278],
        time: "09:10",
        plan: "Watch a paddler cross the gap between the trees.",
        title: "The width of a paddle",
        note: "A paddle flashed once on the sunny side of the inlet. I tried to count the strokes to the opposite bank, but the boat disappeared into the shadow of the trees long before it reached the shore.",
      },
      {
        station: "east-channel",
        point: [622, 323],
        time: "17:45",
        plan: "Finish below the bridge as a tug passes through the channel.",
        title: "Under the last span",
        note: "At first the tug was a speck between the bridge towers. The wake gave it away. Two clean lines spread from the stern and reached our side of the channel after the boat had passed from view.",
      },
    ],
  },
];

const calendar = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });
const stops = days
  .flatMap(({ date, stops }, index) =>
    stops.map((visit) => ({
      ...visit,
      date,
      day: index + 1,
      label: calendar.format(new Date(date)),
      place: profiles[visit.station],
    })),
  )
  .map((visit, index) => ({ ...visit, number: index + 1 }));

function stop({ number, place, day, time, plan }) {
  return `<li id="stop-${place.slug}" tabindex="-1">
    <span class="jsy-itinerary__number">${number}</span>
    <div class="jsy-itinerary__body">
      <span class="jsy-itinerary__meta">Day ${day} · <time dir="ltr">${time}</time></span>
      <h3><a class="jsy-link" href="./${place.slug}.html">${place.name}</a></h3>
      <p>${plan}</p>
    </div>
  </li>`;
}

function visit({ date, label, time, title, place }) {
  return `<li>
    <a href="./logbook.html#visit-${place.slug}">
      <time datetime="${date}T${time}">${label}</time>
      <span class="jsy-visits__entry"><strong>${title}</strong><span>${place.name} · <bdi dir="ltr">${time}</bdi></span></span>
      <svg class="jsy-icon jsy-visits__direction" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>
    </a>
  </li>`;
}

function entry({ date, label, time, title, note, number, place }) {
  const { name, slug, path, alt, lesson } = place;
  const related = lesson
    ? `<a class="jsy-link" href="./${slug}.html#film-${slug}">Watch the tide at ${name}</a>`
    : '<a class="jsy-link" href="./essay.html">Read “How big is the bay?”</a>';
  return `<article id="visit-${slug}" aria-labelledby="title-${slug}" tabindex="-1" class="jsy-grid jsy-section" style="--jsy-column-min:26em;gap:var(--jsy-inset);align-items:center;scroll-margin-block-start:var(--jsy-gap);border-block-start:1px solid var(--jsy-color-border)">
    <div class="jsy-stack">
      <p class="jsy-prose__meta"><time datetime="${date}T${time}">${label} · <bdi dir="ltr">${time}</bdi></time></p>
      <h2 id="title-${slug}">${title}</h2>
      <p class="jsy-reading">${note}</p>
      <div class="jsy-cluster">
        <a class="jsy-link jsy-link--action" href="./route.html#stop-${slug}">Stop ${number} on the route</a>
        ${related}
      </div>
    </div>
    <figure class="jsy-figure">
      <div class="jsy-media"><img src="./${path}" width="1800" height="830" alt="${alt}"></div>
      <figcaption class="jsy-cluster" style="justify-content:space-between">
        <a class="jsy-link" href="./${slug}.html">${name}</a>
        <a class="jsy-link" href="./${path}">Open full print</a>
      </figcaption>
    </figure>
  </article>`;
}

// The illustration uses a fixed coordinate system. Both sets of markers share the same points.
function diagram(template) {
  const line = stops.map(({ point }) => point.join(",")).join(" ");
  const numbers = stops.map(
    ({ point: [x, y], number }) =>
      `<g transform="translate(${x} ${y})"><circle r="23" fill="#153f49" stroke="white" stroke-width="3"/><text y="9" text-anchor="middle" fill="white" font-size="26" font-weight="700">${number}</text></g>`,
  );
  const links = stops.map(
    ({ point: [x, y], number, place }) =>
      `<a style="left:${(x / 720) * 100}%;top:${(y / 420) * 100}%" href="#stop-${place.slug}" aria-label="Stop ${number}, ${place.name}">${number}</a>`,
  );
  return template
    .replace(
      "<!-- route line -->",
      () =>
        `<polyline points="${line}" stroke="#fff9de" stroke-width="8" stroke-linejoin="round"/>
      <polyline points="${line}" stroke="#174857" stroke-width="4" stroke-dasharray="9 7"/>
      <g class="coast-numbers">${numbers.join("\n")}</g>`,
    )
    .replace("<!-- map links -->", () => links.join("\n    "));
}

function stationLinks(profile) {
  const item = stops.find(({ place }) => place === profile);
  if (!item) return "";
  return `<div class="jsy-cluster">
    <a class="jsy-link jsy-link--action" href="./route.html#stop-${profile.slug}">Stop ${item.number} on the route</a>
    <a class="jsy-link jsy-link--action" href="./logbook.html#visit-${profile.slug}">Read the visit from ${item.label}</a>
  </div>`;
}

export function journeyExamples(map, card) {
  const drawing = diagram(map);
  const itinerary = stops.map(stop).join("\n");
  const history = stops.map(visit).join("\n");
  const entries = stops.map(entry).join("\n");
  return (html, profile) =>
    html
      .replace("<!-- route card -->", () => card)
      .replace("<!-- route map -->", () => drawing)
      .replace("<!-- itinerary -->", () => itinerary)
      .replace("<!-- visit history -->", () => history)
      .replace("<!-- logbook entries -->", () => entries)
      .replace("<!-- station journey -->", () => stationLinks(profile))
      .replaceAll("{{first}}", stops[0].place.name)
      .replaceAll("{{last}}", stops.at(-1).place.name)
      .replaceAll("{{days}}", String(days.length))
      .replaceAll("{{stops}}", String(stops.length));
}
