import { stationPrint } from "./figures.mjs";

// A fictional issue. Positions and selections are editorial choices in the guide.
const stories = {
  essay: {
    title: "How big is the bay?",
    kind: "Illustrated essay",
    href: "./essay.html",
    station: "Western inlet",
    summary: "A paddler, a sailboat and a tug give three different measures of open water.",
    date: "2025-09-18",
    extent: "3 illustrations",
  },
  article: {
    title: "How to read a tide chart",
    kind: "Field guide",
    href: "./article.html",
    station: "North basin",
    summary:
      "Trace the curve at North basin from midnight to midnight and measure the time between peaks.",
    date: "2025-09-15",
    extent: "2 min read",
  },
  technical: {
    title: "Show a gap in a chart",
    kind: "Technical guide",
    href: "./technical.html",
    station: "Harbour entrance",
    summary:
      "A measurement goes missing at 09:20. Inspect the readings and keep the gap visible with a few lines of code.",
    date: "2025-09-12",
    extent: "2 code examples",
  },
  lessons: {
    title: "Watch the tide change",
    kind: "Video lessons",
    href: "./gallery.html#lessons",
    station: "South quay",
    summary: "Follow a moving marker across three curves. A chime marks each crest.",
    date: "2025-09-09",
    extent: "3 short films",
  },
  prints: {
    title: "Coastal studies",
    kind: "Print collection",
    href: "./gallery.html#prints",
    station: "East channel",
    summary:
      "Look closely at the six stations, from the lighthouse at North basin to the bridge at East channel.",
    date: "2025-09-04",
    extent: "6 prints",
  },
};
const published = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });

function metadata({ date, extent }) {
  return `<ul class="jsy-story__meta">
        <li><time datetime="${date}">${published.format(new Date(date))}</time></li>
        <li>${extent}</li>
      </ul>`;
}

function summary(key, layout) {
  const item = stories[key];
  const { path, focus } = stationPrint(item.station);
  const modifier = layout === "lead" || layout === "row" ? ` jsy-story--${layout}` : "";
  const media =
    layout === "text"
      ? ""
      : `<div class="jsy-story__media jsy-media jsy-media--crop" style="--jsy-media-position:${focus} center;--jsy-media-ratio:${layout === "row" ? "16 / 9" : "2 / 1"}">
      <img src="./${path}" width="1800" height="830" loading="lazy" alt="">
    </div>`;
  return `<article class="jsy-story${modifier}">
    ${media}
    <div class="jsy-story__copy">
      <p class="jsy-prose__meta">${item.kind}</p>
      <h3 class="jsy-story__title"><a href="${item.href}">${item.title}</a></h3>
      <p>${item.summary}</p>
      ${metadata(item)}
    </div>
  </article>`;
}

function entries(keys, layout) {
  return keys.map((key) => `<li>${summary(key, layout)}</li>`).join("\n");
}

export function publicationExamples(html) {
  return html
    .replace("<!-- featured story -->", () => summary("essay", "lead"))
    .replace("<!-- supporting stories -->", () => entries(["technical", "lessons"], "text"))
    .replace("<!-- issue stories -->", () => entries(Object.keys(stories), "row"))
    .replace("<!-- sample stories -->", () => entries(["essay", "article", "lessons"], "row"))
    .replace("<!-- related to essay -->", () => entries(["prints", "article"], "grid"))
    .replace("<!-- related to chart -->", () => entries(["lessons", "essay"], "grid"))
    .replace("<!-- essay metadata -->", () => metadata(stories.essay));
}
