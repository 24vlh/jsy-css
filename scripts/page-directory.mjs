import { catalogue } from "./catalogue.mjs";
import { profiles } from "./places.mjs";

const guideGroups = [
  {
    title: "Website navigation",
    description: "Help readers find a page and see where it fits.",
    entries: [
      ["masthead", "Start with the name of the site, its sections and a few tools."],
      ["breadcrumbs", "Trace a path back to a parent page."],
      ["page-directory", "Group destinations and describe what readers will find."],
      ["footer", "Keep useful links within reach at the end of a page."],
    ],
  },
  {
    title: "Within a page",
    entries: [
      ["document", "Jump between sections of a long article."],
      ["tabs", "Switch between related panels with the keyboard."],
    ],
  },
];

const siteGroups = [
  {
    title: "Start here",
    entries: [
      ["site", "Meet the six stations and compare three shapes of tide.", "Home"],
      ["member", "See what waits for someone who has signed in.", "Members"],
      ["contents", "Browse every page in Coastal field notes.", "Index"],
    ],
  },
  {
    title: "Read a tide chart",
    entries: [
      [
        "article",
        "Find the peaks and measure the time between them.",
        "First lesson",
        "How to read a tide chart",
      ],
      [
        "technical",
        "Distinguish a missing reading from a measured zero.",
        "Working with data",
        "Show a gap in a chart",
      ],
      [
        "gallery",
        "Watch three tide films and compare all six curves.",
        "Films and prints",
        "Station gallery",
      ],
      ["series", "Stay at Outer pier for a whole day, in four films.", "Series of films"],
      ["film", "Watch the evening wave overtake the morning one.", "Film"],
      ["practice", "Check your understanding with questions and review cards.", "Exercises"],
    ],
  },
  {
    title: "Along the coast",
    entries: [
      ["coast", "Locate the stations on the map and compare landmarks."],
      ["route", "Follow the numbered stops in order."],
      ["logbook", "Look back through the visits to each station."],
      ["equipment", "Compare recorders and check the weight of a kit."],
    ],
  },
  {
    title: "From the journal",
    entries: [
      ["journal", "Choose a feature or browse the latest field notes."],
      ["essay", "Explore the bay through illustrations and notes."],
      ["reading-room", "Watch a short film or draft a field note."],
    ],
  },
  {
    title: "Station profiles",
    description: "Jump to a station for its chart, landmark and water level.",
    entries: Object.values(profiles).map(({ slug, intro, area }) => [slug, intro, area]),
  },
];

/** Every page that carries the header of the example site. */
export const sitePages = siteGroups.flatMap(({ entries }) => entries.map(([id]) => id));

function directory(groups, titles, current) {
  function entry([id, summary, context, title = titles[id]]) {
    if (!titles[id]) throw new Error(`Missing directory destination: ${id}`);
    const key = `destination-${id}`;
    const active = id === current;
    const description = [context && `${key}-context`, summary && `${key}-summary`]
      .filter(Boolean)
      .join(" ");
    return `<li>
        <a class="jsy-page-directory__link" href="./${id}.html"${active ? ' aria-current="page"' : ""} aria-labelledby="${key}"${description ? ` aria-describedby="${description}"` : ""}>
          <span>
            ${context ? `<span class="jsy-page-directory__context" id="${key}-context">${context}</span>` : ""}
            <span class="jsy-page-directory__title" id="${key}">${title}</span>
            ${summary ? `<span class="jsy-page-directory__summary" id="${key}-summary">${summary}</span>` : ""}
            ${active ? '<span class="jsy-page-directory__current">Current page</span>' : ""}
          </span>
          <span class="jsy-page-directory__arrow" aria-hidden="true">→</span>
        </a>
      </li>`;
  }
  return groups
    .map(
      ({ title, description, entries, anchor }) => `<section class="jsy-page-directory__group">
      ${anchor ? `<h3 class="jsy-page-directory__heading" id="${anchor}" tabindex="-1">${title}</h3>` : `<h2 class="jsy-page-directory__heading">${title}</h2>`}
      ${description ? `<p class="jsy-page-directory__description">${description}</p>` : ""}
      <ul class="jsy-page-directory__list" role="list">
        ${entries.map(entry).join("\n        ")}
      </ul>
    </section>`,
    )
    .join("\n    ");
}

export function guideDirectory() {
  const groups = catalogue.map(({ name, anchor, entries }) => ({
    title: name,
    anchor,
    entries: entries.map(({ id, title, label }) => [id, label === title ? "" : title]),
  }));
  const labels = Object.fromEntries(
    catalogue.flatMap(({ entries }) => entries.map(({ id, label }) => [id, label])),
  );
  return `<nav class="jsy-page-directory guide-directory" aria-labelledby="catalogue">
    <h2 id="catalogue" tabindex="-1">All pages</h2>
    ${directory(groups, labels, "index")}
  </nav>`;
}

export function pageDirectories(pages, compositions) {
  const guide = directory(guideGroups, pages, "page-directory");
  const site = directory(siteGroups, compositions, "contents");
  return (html) =>
    html
      .replace("<!-- guide directory -->", () => guide)
      .replace("<!-- site directory -->", () => site);
}
