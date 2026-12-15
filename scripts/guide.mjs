import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { stylesheets } from "./build.mjs";
import { cardExamples } from "./cards.mjs";
import { buildRunner, environmentExamples } from "./environments.mjs";
import { equipmentExamples } from "./equipment.mjs";
import { figureExamples, printFiles } from "./figures.mjs";
import films from "./films.json" with { type: "json" };
import fonts from "./fonts.json" with { type: "json" };
import { journeyExamples } from "./journeys.mjs";
import { filmInvitation, videoExamples } from "./lessons.mjs";
import { pageDirectories } from "./page-directory.mjs";
import { placeExamples, profiles } from "./places.mjs";
import { practiceExamples } from "./practice.mjs";
import { assertPublicFile } from "./privacy.mjs";
import { publicationExamples } from "./publications.mjs";
import { resourceExamples } from "./resources.mjs";
import { stationExamples, stationPicker } from "./stations.mjs";

export const pages = {
  index: "Foundations",
  start: "Getting started",
  colour: "Colour",
  typography: "Typography",
  spacing: "Spacing",
  layout: "Layout",
  accessibility: "Accessibility",
  buttons: "Buttons",
  links: "Links",
  icons: "Icons",
  fields: "Fields",
  choices: "Choices",
  "searchable-selection": "Searchable selection",
  segmented: "Segmented selection",
  chips: "Removable chips",
  "date-time": "Date and time",
  reorder: "Reorder items",
  "guided-forms": "Guided forms",
  switches: "Switches",
  quantities: "Quantities",
  files: "Files",
  status: "Status and badges",
  progress: "Progress and loading",
  notices: "Notices",
  notifications: "Notifications",
  disclosures: "Disclosures",
  tabs: "Tabs",
  dialogs: "Dialogs",
  drawers: "Drawers",
  tooltips: "Tooltips",
  popovers: "Popovers",
  menus: "Command menus",
  metrics: "Metrics and details",
  tables: "Tables",
  records: "Sorting and paging",
  filters: "Collection filters",
  "data-states": "Data states",
  shells: "Application shells",
  navigation: "Navigation and tools",
  workspace: "Split workspace",
  health: "Health and connection",
  capacity: "Capacity",
  trends: "Trends and sparklines",
  history: "Activity and logs",
  "live-logs": "Live logs",
  changes: "Change comparison",
  dependencies: "Dependencies",
  plan: "Guided operations",
  collection: "Collections",
  versions: "Version history",
  explorer: "Resource explorer",
  transfers: "Transfer recovery",
  cards: "Cards",
  directory: "Searchable directory",
  carousel: "Card carousel",
  figures: "Media figures",
  images: "Image galleries",
  video: "Video player",
  playlist: "Video playlist",
  reading: "Long-form reading",
  document: "Document navigation",
  code: "Code excerpts",
  masthead: "Site headers",
  "site-menu": "Full-screen navigation",
  breadcrumbs: "Breadcrumbs",
  "page-directory": "Page directories",
  footer: "Site footers",
  cover: "Publication covers",
  featured: "Featured content",
  articles: "Article lists",
  related: "Related reading",
  place: "Place summaries",
  overview: "At a glance",
  "place-collections": "Place collections",
  "route-cards": "Route cards",
  itinerary: "Numbered stops",
  visits: "Visit history",
  actions: "Calls to action",
  sharing: "Sharing and channels",
  invitations: "Film invitations",
  subscriptions: "Subscriptions and membership",
  contributions: "Contributions",
  products: "Product summaries",
  specifications: "Specifications",
  comparisons: "Model comparison",
  kits: "Kit builder",
  "single-choice": "Single choice",
  "multiple-choice": "Multiple choice",
  "answer-cards": "Answer cards",
};
export const compositions = {
  desktop: "Desktop manager",
  site: "Coastal field notes",
  contents: "Field guide directory",
  journal: "Coastal journal",
  essay: "How big is the bay?",
  article: "Article",
  technical: "Technical guide",
  gallery: "Gallery",
  coast: "Six stations along the coast",
  route: "From lighthouse to bridge",
  logbook: "Coastal logbook",
  "reading-room": "The reading room",
  equipment: "Field recording kit",
  practice: "Tide chart practice",
  ...Object.fromEntries(Object.values(profiles).map(({ slug, name }) => [slug, name])),
  panel: "Control panel",
  rounds: "Station rounds",
  desk: "Report desk",
};

const read = (file) => readFile(join("docs", file), "utf8");
const escapeHtml = (text) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const workspace = ["field", "data", "link", "status"];
const trends = ["trend", "field", "button", "table", "disclosure", "status"];
const history = ["timeline", "log", "field", "button"];
const liveLogs = ["log", "field", "button", "status"];
const plan = [
  "comparison",
  "dependencies",
  "steps",
  "dialog",
  "data",
  "field",
  "choice",
  "button",
  "status",
  "notice",
  "disclosure",
];
const collection = ["collection", "choice", "disclosure"];
const versions = ["data", "timeline", "comparison", "status", "disclosure"];
const explorer = [
  "progress",
  "outcomes",
  ...collection,
  ...versions,
  "icon",
  "link",
  "navigation",
  "toolbar",
  "field",
  "button",
  "dialog",
  "notice",
];
const cards = ["card", "link", "button"];
const directory = [...cards, "icon", "field"];
const carousel = [...cards, "icon"];
const images = ["figure", "button", "icon", "dialog"];
const video = ["figure", "video", "disclosure", "notice", "button"];
const reading = ["prose", "link"];
const navigation = [...reading, "contents", "disclosure", "icon", "choice", "field", "button"];
const code = ["code", "button", "field", "dialog"];
const identity = ["identity", "link-groups"];
const masthead = [...identity, "button", "icon"];
const website = [...masthead, "navigation", "link", "prose"];
const siteLayout = ["masthead", "footer"];
const stories = [...reading, "figure", "story", "article-list"];
const place = [...reading, "figure", "data"];
const profileComponents = [...website, ...place, "contents", "overview"];
const actions = ["actions", "button", "link"];
const sharing = [...actions, "icon", "field"];
const invitations = [...actions, "icon", "figure", "disclosure", "prose"];
const products = [...actions, "data", "prose"];
const specifications = ["features", "data", "disclosure"];
const comparisons = ["choice", "comparison", "link"];
const kits = [...actions, "choice", "data"];
const questions = [...actions, "choice", "disclosure", "figure", "notice", "prose"];
const pickerStyles = ["field", "combobox", "button", "icon"];
const segmented = ["choice", "segmented", "button"];
const dates = ["date-time", "field", "button"];
const reorder = ["reorder", "button", "icon"];
const notifications = ["toast", "notice", "button", "link"];
const menus = ["button", "icon", "popover", "menu", "choice", "status"];
const guided = ["steps", "choice", "field", "button", "status"];
const filters = ["field", "chip", "choice", "button", "pagination", "status", "disclosure"];
const components = {
  start: ["button"],
  buttons: ["button", "icon", "popover"],
  links: ["link", "button", "icon"],
  icons: ["icon"],
  fields: ["field", "button"],
  choices: ["choice", "field", "button"],
  "searchable-selection": pickerStyles,
  segmented,
  chips: [...pickerStyles, "chip"],
  "date-time": dates,
  reorder,
  notifications: [...notifications, "choice"],
  rounds: [...dates, ...reorder, ...notifications, "status"],
  menus,
  "guided-forms": guided,
  filters,
  desk: [...filters, ...menus, ...guided, "link"],
  switches: ["switch", "button"],
  quantities: ["quantity", "field", "button"],
  files: ["file", "field", "button"],
  status: ["status", "link"],
  progress: ["progress", "button"],
  notices: ["notice", "icon", "button", "link"],
  disclosures: ["disclosure", "link"],
  tabs: ["tabs", "status", "link"],
  dialogs: ["dialog", "button", "status"],
  drawers: ["dialog", "button", "link", "status"],
  tooltips: ["tooltip", "button", "icon"],
  popovers: ["popover", "button", "link"],
  metrics: ["data", "link", "status"],
  tables: ["table", "link", "status"],
  records: ["table", "pagination", "field", "choice", "button", "status", "link"],
  "data-states": ["table", "field", "progress", "notice", "button"],
  shells: ["navigation", "button", "icon", "link", "status"],
  navigation: ["navigation", "toolbar", "button", "link", "popover", "icon"],
  workspace,
  health: ["status", "notice", "data", "disclosure", "link"],
  capacity: ["data", "meter", "status"],
  trends,
  history,
  "live-logs": liveLogs,
  changes: ["comparison", "status", "notice"],
  dependencies: ["dependencies", "status", "disclosure", "link"],
  plan,
  collection,
  versions,
  explorer,
  transfers: explorer,
  cards: [...cards, "popover"],
  directory,
  carousel,
  figures: images,
  images,
  video,
  playlist: video,
  reading,
  document: navigation,
  code,
  masthead,
  "site-menu": [...masthead, "link", "dialog"],
  breadcrumbs: [...reading, "navigation"],
  footer: [...identity, "link"],
  "page-directory": ["page-directory"],
  contents: [...website, "page-directory"],
  cover: ["prose", "figure", "button"],
  featured: stories,
  articles: stories,
  related: stories,
  place,
  overview: ["overview"],
  "place-collections": directory,
  "route-cards": ["card", "link", "data"],
  itinerary: ["link"],
  visits: ["visits", "icon"],
  actions,
  sharing,
  invitations,
  subscriptions: [...actions, "choice", "disclosure", "prose"],
  contributions: [...actions, "field", "figure", "prose"],
  "reading-room": [...website, ...invitations, "choice", "field"],
  products,
  specifications,
  comparisons,
  kits,
  equipment: [...website, ...products, ...specifications, ...comparisons, ...kits],
  "single-choice": questions,
  "multiple-choice": questions,
  "answer-cards": ["answer-card", "choice", "button", "disclosure"],
  practice: [...website, ...questions, "answer-card", "progress"],
  coast: [...website, ...directory, "data"],
  route: [...website, "figure", "visits"],
  logbook: [...website, "figure"],
  profile: profileComponents,
  "video-profile": [...profileComponents, ...video],
  desktop: [
    ...liveLogs,
    ...directory,
    ...explorer,
    ...plan,
    ...workspace,
    ...trends,
    "icon",
    "toolbar",
    "navigation",
    "popover",
    "meter",
    "timeline",
  ],
  spacing: ["field", "choice"],
  accessibility: ["choice"],
  site: [...website, ...stories, "actions"],
  journal: [...website, ...stories, "actions"],
  essay: [...website, ...stories],
  article: [...website, ...navigation, ...carousel, ...images, ...video, ...sharing],
  technical: [...website, ...navigation, ...code, ...trends, ...stories],
  gallery: [...website, ...directory, ...images, ...video, "contents"],
  panel: [
    ...liveLogs,
    ...pickerStyles,
    ...segmented,
    "chip",
    ...explorer,
    ...plan,
    ...trends,
    ...history,
    "icon",
    "navigation",
    "toolbar",
    "choice",
    "link",
    "progress",
    "notice",
    "dialog",
    "popover",
    "data",
  ],
};
const patterns = {
  shells: ["shell"],
  workspace: ["workspace"],
  plan: ["plan"],
  explorer: ["workspace"],
  transfers: ["workspace"],
  directory: ["directory"],
  carousel: ["carousel"],
  images: ["gallery"],
  figures: ["gallery"],
  playlist: ["playlist"],
  document: ["document"],
  masthead: ["masthead"],
  footer: ["footer"],
  contents: siteLayout,
  cover: ["cover"],
  featured: ["featured"],
  place: ["place"],
  "place-collections": ["directory"],
  coast: [...siteLayout, "directory"],
  itinerary: ["itinerary"],
  actions: ["invitation"],
  invitations: ["invitation"],
  subscriptions: ["invitation"],
  contributions: ["invitation"],
  "reading-room": [...siteLayout, "invitation"],
  products: ["cover"],
  specifications: ["setup"],
  kits: ["setup"],
  equipment: [...siteLayout, "cover", "setup", "invitation"],
  "single-choice": ["question"],
  "multiple-choice": ["question"],
  "answer-cards": ["question"],
  practice: [...siteLayout, "question"],
  route: [...siteLayout, "cover", "itinerary"],
  logbook: siteLayout,
  profile: [...siteLayout, "place"],
  "video-profile": [...siteLayout, "place"],
  site: [...siteLayout, "cover", "featured", "invitation"],
  journal: [...siteLayout, "cover", "invitation"],
  essay: [...siteLayout, "cover"],
  article: [...siteLayout, "document", "carousel", "gallery"],
  technical: [...siteLayout, "document"],
  gallery: [...siteLayout, "directory", "gallery", "playlist"],
  panel: ["shell", "plan", "workspace"],
  desktop: ["shell", "workspace", "plan", "directory"],
};
const interactive = new Set([
  "menus",
  "filters",
  "guided-forms",
  "notifications",
  "date-time",
  "reorder",
  "selection",
  "quantities",
  "files",
  "progress",
  "notices",
  "tabs",
  "dialogs",
  "tooltips",
  "records",
  "data-states",
  "navigation",
  "shells",
  "workspace",
  "trends",
  "history",
  "live-logs",
  "plan",
  "explorer",
  "directory",
  "carousel",
  "images",
  "video",
  "document",
  "code",
  "masthead",
  "site-menu",
  "sharing",
  "subscriptions",
  "contributions",
  "comparisons",
  "kits",
  "questions",
  "answer-cards",
]);

// Only these fictional settings are editable. Generate the same plan in every view.
function operation(template, { target, setting, current, choices, provider, effect }) {
  const values = {
    target,
    setting,
    current,
    provider,
    effect,
    proposed: choices[0],
    choices: choices.map((value) => `<option>${value}</option>`).join(""),
  };
  return template.replaceAll(/{{(\w+)}}/g, (_, key) => {
    if (!Object.hasOwn(values, key)) throw new Error(`Unknown plan field: ${key}`);
    return values[key];
  });
}

function importsFor(id) {
  const entries = Array.from(new Set(components[id] ?? []), (name) => `components/${name}.css`);
  for (const name of patterns[id] ?? []) entries.push(`patterns/${name}.css`);
  return ["foundation.css", ...entries, "fonts.css"]
    .map((name) => {
      if (!stylesheets.includes(name)) throw new Error(`Unknown stylesheet: ${name}`);
      return `<link rel="stylesheet" href="./${name}">`;
    })
    .join("\n");
}

function documentPage(id, title, head, body) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} · JSY CSS</title>
  <link rel="icon" href="data:,">
  ${importsFor(id)}
  <script defer src="./preview.js"></script>
  ${head}
</head>
${body}
</html>\n`;
}

// Index the authored guide content and class names. Keep the shared shell and
// copied source out of the index so common navigation never counts as a hit.
function searchEntry(title, html, sample, example = false) {
  const classes = new Set();
  for (const [, value] of sample.matchAll(/\bclass="([^"]+)"/g)) {
    for (const name of value.split(/\s+/)) {
      if (name.startsWith("jsy-")) classes.add(name);
    }
  }
  const text = html
    .replaceAll(/<(svg|pre)\b[^>]*>.*?<\/\1>/gs, " ")
    .replaceAll(/<[^>]+>/g, " ")
    .toLowerCase();
  const terms = new Set(text.match(/[\p{Letter}\p{Number}\p{Mark}]+/gu));
  return { title, example, terms: [...terms].join(" "), classes: [...classes] };
}

// Build from either the local output or a clean consumer's installed package.
export async function guideFiles(packageDir) {
  const files = new Map();
  function add(name, content) {
    const bytes = Buffer.from(content);
    assertPublicFile(name, bytes);
    files.set(name, bytes);
  }
  for (const name of [...stylesheets, ...Object.keys(fonts)]) {
    add(name, await readFile(join(packageDir, name)));
  }
  for (const name of ["guide.css", "guide.js", "guide-header.js", "preview.js"])
    add(name, await read(name));
  const guideHeader = (await read("guide-header.html")).trim();
  const tools = `<link rel="stylesheet" href="./guide.css">
      <script defer src="./guide-header.js"></script>
      <script defer src="./guide-search.js"></script>`;
  // Keep the skip link first and the copyable example independent of the guide.
  function withHeader(body) {
    const skip = body.match(/^<body\b[^>]*>\s*<a\b[^>]*jsy-sr-only[^>]*>[^<]+<\/a>/);
    if (!skip) throw new Error("Missing skip link before the guide header");
    return body.replace(skip[0], () => `${skip[0]}\n  ${guideHeader}`);
  }
  const profileLinks = Object.values(profiles)
    .map(
      ({ slug, name }) =>
        `<a href="./${slug}.html" target="_blank" rel="noopener"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M7 21 9 9h6l2 12M4 21h16M8 9V5l4-3 4 3v4M2 5h3m14 0h3"/></svg>${name}<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"/></svg></a>`,
    )
    .join("\n        ");
  const shell = (await read("guide.html")).replace("<!-- station links -->", () => profileLinks);
  const index = {};
  for (const [name, print] of printFiles()) add(name, print);
  for (const path of Object.keys(films)) add(path, await readFile(join("docs", path)));
  const lessons = videoExamples((await read("examples/tide-playlist.html")).trim());
  const figures = figureExamples((await read("examples/viewer.html")).trim());
  const layout = (await read("examples/directory-layout.html")).trim();
  const content = cardExamples(layout, (await read("examples/station-carousel.html")).trim());
  const destinations = placeExamples(layout);
  const directories = pageDirectories(pages, compositions);
  const journeys = journeyExamples(
    (await read("examples/coast-map.html")).trim(),
    (await read("examples/route-card.html")).trim(),
  );
  const resources = resourceExamples((await read("examples/resources.html")).trim());
  const reportHistory = (await read("examples/report-history.html")).trim();
  const activity = (await read("examples/activity.html")).trim();
  const liveFeed = (await read("examples/live-feed.html")).trim();
  const context = (await read("examples/review-context.html")).trim();
  const contextCheck = (await read("examples/context-check.html")).trim();
  add("example-review-context.js", await read("examples/review-context.js"));
  const picker = (await read("examples/station-picker.html")).trim();
  const reportStatus = (await read("examples/report-status.html")).trim();
  const selectionActions = (await read("examples/selection-actions.html")).trim();
  const stationFilters = (await read("examples/station-filters.html")).trim();
  const reportForm = (await read("examples/report-form.html")).trim();
  const departure = (await read("examples/departure.html")).trim();
  const visitOrder = (await read("examples/visit-order.html")).trim();
  const settings = (await read("examples/reading-settings.html")).trim();
  const mark = (await read("examples/site-identity.html")).trim();
  const galleryMenu = (await read("examples/gallery-menu.html"))
    .trim()
    .replace("<!-- site identity -->", () => mark);
  const shareArticle = (await read("examples/share-article.html")).trim();
  const pairedCode = (await read("examples/paired-code.html")).trim();
  const selection = (await read("examples/journal-selection.html")).trim();
  const invitation = (await read("examples/reading-room-invitation.html")).trim();
  const film = filmInvitation((await read("examples/film-invitation.html")).trim());
  const readerOptions = (await read("examples/reader-options.html")).trim();
  const exercise = (await read("examples/note-exercise.html")).trim();
  const practice = practiceExamples(
    (await read("examples/practice-question.html")).trim(),
    (await read("examples/quick-choice.html")).trim(),
  );
  const review = (await read("examples/review-cards.html")).trim();
  const quickCards = (await read("examples/quick-cards.html")).trim();
  const equipment = equipmentExamples({
    cover: (await read("examples/recorder-cover.html")).trim(),
    illustration: (await read("examples/recorder.html")).trim(),
    specifications: (await read("examples/recorder-specs.html")).trim(),
    comparison: (await read("examples/recorder-comparison.html")).trim(),
    kit: (await read("examples/recorder-kit.html")).trim(),
  });
  const header = (await read("examples/site-header.html"))
    .trim()
    .replace("<!-- site identity -->", () => mark);
  const footer = (await read("examples/site-footer.html"))
    .trim()
    .replace("<!-- site identity -->", () => mark);
  const template = (await read("examples/operation.html")).trim();
  const memory = operation(template, {
    target: buildRunner.name,
    setting: "Memory limit",
    current: buildRunner.memory,
    choices: ["8 GB", "4 GB", buildRunner.memory, "12 GB"],
    provider: "Build runner stopped",
    effect:
      "The new limit applies the next time the sample starts. All other environments keep their limits.",
  });
  const schedule = operation(template, {
    target: "North basin",
    setting: "Reporting interval",
    current: "10 min",
    choices: ["5 min", "10 min", "15 min", "30 min"],
    provider: "Gateway connected",
    effect:
      "Only future reports from North basin use the new interval. The morning report and its readings stay unchanged.",
  });
  const example = async (id) => {
    const profile = profiles[id];
    const active = `href="./${id}.html"`;
    const currentPage = (fragment) => fragment.replace(active, `${active} aria-current="page"`);
    const section =
      profile || id === "route" || id === "logbook"
        ? "coast"
        : id === "essay" || id === "reading-room" || id === "equipment"
          ? "journal"
          : id === "practice"
            ? "article"
            : "";
    const sectionLink = `href="./${section}.html"`;
    const html = (await read(`examples/${profile ? "profile" : id}.html`))
      .trim()
      .replace("<!-- site header -->", () =>
        section
          ? header.replace(sectionLink, `${sectionLink} aria-current="true"`)
          : currentPage(header),
      )
      .replace("<!-- site footer -->", () => currentPage(footer))
      .replace("<!-- journal selection -->", () => selection)
      .replace("<!-- reading room invitation -->", () => invitation)
      .replace("<!-- film invitation -->", () => film)
      .replace("<!-- reader options -->", () => readerOptions)
      .replace("<!-- note exercise -->", () => exercise)
      .replace("<!-- review cards -->", () => review)
      .replace("<!-- quick cards -->", () => quickCards)
      .replace("<!-- memory plan -->", () => memory)
      .replace("<!-- station picker -->", () => stationPicker(picker, id))
      .replace("<!-- report status -->", () => reportStatus)
      .replace("<!-- station filters -->", () => stationFilters)
      .replace("<!-- collection actions -->", () => (id === "desk" ? selectionActions : ""))
      .replace("<!-- selection actions -->", () => selectionActions)
      .replace("<!-- report form -->", () => reportForm)
      .replace("<!-- departure -->", () =>
        departure.replace("{{check}}", id === "rounds" ? "Preview round" : "Check departure"),
      )
      .replace("<!-- visit order -->", () => visitOrder)
      .replaceAll(
        "<!-- dismiss -->",
        '<div class="jsy-notice__actions"><button type="button" class="jsy-button" data-dismiss hidden>Dismiss</button></div>',
      )
      .replace("<!-- schedule plan -->", () => schedule)
      .replace("<!-- live feed -->", () =>
        liveFeed.replaceAll("{{machine}}", id === "desktop" ? "Workstation" : "Gateway"),
      )
      .replace("<!-- session activity -->", () =>
        activity.replace(
          "<!-- activity actions -->",
          id === "desktop"
            ? "<option>Started</option><option>Stopped</option><option>Memory</option>"
            : "<option>Schedule</option>",
        ),
      )
      .replace("<!-- reading settings -->", () => settings)
      .replace("<!-- gallery menu -->", () => galleryMenu)
      .replace("<!-- share article -->", () => shareArticle)
      .replace("<!-- paired code -->", () => pairedCode)
      .replace("<!-- report history -->", () => reportHistory);
    const guide = equipment(practice(directories(html)), id === "equipment");
    const publication = publicationExamples(destinations(journeys(guide, profile), profile));
    const expanded = resources(environmentExamples(stationExamples(publication, id)))
      .replaceAll("<!-- review context -->", () => context)
      .replaceAll("<!-- context check -->", () => contextCheck);
    return lessons(figures(content(expanded)));
  };
  for (const [id, title] of Object.entries(pages)) {
    const sample = await example(id);
    const style = id === "index" ? `<style>\n${await read("examples/overview.css")}</style>` : "";
    const behaviourId =
      {
        playlist: "video",
        figures: "images",
        "place-collections": "directory",
        "single-choice": "questions",
        "multiple-choice": "questions",
        "searchable-selection": "selection",
        chips: "selection",
        transfers: "explorer",
      }[id] ?? id;
    const script = interactive.has(behaviourId) ? `example-${behaviourId}.js` : "";
    if (script && !files.has(script)) add(script, await read(`examples/${behaviourId}.js`));
    const scripts = ["explorer", "plan"].includes(behaviourId)
      ? ["example-review-context.js", script]
      : [script];
    const behaviour = scripts
      .filter(Boolean)
      .map((name) => `<script defer data-example src="./${name}"></script>`)
      .join("\n");
    const source = [importsFor(id), style, behaviour].filter(Boolean).join("\n");
    const standalone = `example-${id}.html`;
    add(standalone, documentPage(id, title, style + behaviour, `<body>\n${sample}\n</body>`));
    const guide = (await read(`pages/${id}.html`)).split("<!-- example -->");
    if (guide.length !== 2) throw new Error(`Expected one example in ${id}`);
    index[`${id}.html`] = searchEntry(title, guide.join(" "), sample);
    const body = shell
      .replace(`<a href="./${id}.html"`, `<a href="./${id}.html" aria-current="page"`)
      .replace("{{title}}", title)
      .replace("{{intro}}", guide[0])
      .replace("{{notes}}", guide[1])
      .replace("{{example}}", standalone)
      .replace("{{source}}", () => `${escapeHtml(source)}\n<span>${escapeHtml(sample)}</span>`)
      .replace("{{sample}}", () => sample);
    add(
      `${id}.html`,
      documentPage(
        id,
        title,
        `${style}
      ${tools}
      <script defer src="./guide.js"></script>
      ${behaviour}`,
        withHeader(body),
      ),
    );
  }
  add("example-activity.js", await read("examples/activity.js"));
  add("example-panel.js", await read("examples/panel.js"));
  add("example-rounds.js", await read("examples/rounds.js"));
  for (const [id, title] of Object.entries(compositions)) {
    let head = ["panel", "site", "route"].includes(id)
      ? `<style>\n${await read(`examples/${id}.css`)}</style>`
      : "";
    if (id === "desktop") add("example-desktop.js", await read("examples/desktop.js"));
    const scripts = {
      rounds: ["date-time", "reorder", "notifications", "rounds"],
      desk: ["filters", "menus", "guided-forms"],
      desktop: [
        "review-context",
        "shells",
        "desktop",
        "workspace",
        "trends",
        "history",
        "activity",
        "live-logs",
        "plan",
        "explorer",
        "directory",
      ],
      site: ["masthead"],
      contents: ["masthead"],
      journal: ["masthead"],
      coast: ["masthead", "directory"],
      route: ["masthead"],
      logbook: ["masthead"],
      "reading-room": ["masthead", "subscriptions", "contributions"],
      equipment: ["masthead", "comparisons", "kits"],
      practice: ["masthead", "questions", "answer-cards"],
      profile: ["masthead"],
      "video-profile": ["masthead", "video"],
      essay: ["masthead"],
      article: ["masthead", "carousel", "images", "video", "document", "sharing"],
      technical: ["masthead", "trends", "document", "code"],
      gallery: ["masthead", "directory", "images", "video", "site-menu"],
      panel: [
        "selection",
        "panel",
        "trends",
        "history",
        "activity",
        "live-logs",
        "review-context",
        "plan",
        "explorer",
      ],
    };
    const entry = profiles[id] ? (profiles[id].lesson ? "video-profile" : "profile") : id;
    for (const name of scripts[entry] ?? [])
      head += `<script defer src="./example-${name}.js"></script>`;
    const body = await example(id);
    const main = body.match(/<main\b[^>]*>(.*?)<\/main>/s)?.[1] ?? "";
    index[`${id}.html`] = searchEntry(title, main, main, true);
    add(`${id}.html`, documentPage(entry, title, tools + head, withHeader(body)));
  }
  // A classic, relative script also works when opening the export from disk.
  add(
    "guide-search.js",
    `const guideIndex = ${JSON.stringify(index)};\n${await read("guide-search.js")}`,
  );
  return files;
}

if (import.meta.main) {
  for (const [name, bytes] of await guideFiles("dist/jsy-css")) {
    const path = join("dist/docs", name);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, bytes);
  }
  console.log("Built the static guide in dist/docs");
}
