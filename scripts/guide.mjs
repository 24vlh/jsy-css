import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { stylesheets } from "./build.mjs";
import { cardExamples } from "./cards.mjs";
import { compositions, navigation as guideNavigation, locationBar, pages } from "./catalogue.mjs";
import { buildRunner, environmentExamples } from "./environments.mjs";
import { equipmentExamples } from "./equipment.mjs";
import { figureExamples, printFiles } from "./figures.mjs";
import films from "./films.json" with { type: "json" };
import fonts from "./fonts.json" with { type: "json" };
import { exampleFiles } from "./guide-files.mjs";
import { iconExamples } from "./icons.mjs";
import { journeyExamples } from "./journeys.mjs";
import { filmInvitation, stationLesson, videoExamples } from "./lessons.mjs";
import { guideDirectory, pageDirectories } from "./page-directory.mjs";
import { detailLinks, detailPanel, placeExamples, profiles } from "./places.mjs";
import { practiceExamples } from "./practice.mjs";
import { assertPublicFile } from "./privacy.mjs";
import { publicationExamples } from "./publications.mjs";
import { resourceExamples } from "./resources.mjs";
import { stationExamples, stationPicker } from "./stations.mjs";
import { walkthrough } from "./walkthrough.mjs";

export { compositions, pages };

async function read(file) {
  const text = await readFile(join("docs", file), "utf8");
  // Lint directives describe the source files, not a consumer's HTML.
  return file.endsWith(".html") ? text.replaceAll(/^[ \t]*<!-- biome-ignore.*?-->\n/gm, "") : text;
}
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
const developer = [...code, "icon", "status", "link", "navigation", "table", "disclosure"];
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
const readingStatus = ["status", "disclosure"];
const manager = ["icon", "button", "field", "status", "comparison"];
const components = {
  "device-operations": [
    "icon",
    "button",
    "field",
    "choice",
    "data",
    "status",
    "notice",
    "dialog",
    "disclosure",
    "outcomes",
    "timeline",
    "progress",
    "comparison",
  ],
  "service-scope": ["status", "data"],
  "recovery-evidence": ["outcomes", "status"],
  administration: [
    "icon",
    "button",
    "field",
    "choice",
    "table",
    "pagination",
    "dialog",
    "data",
    "status",
    "outcomes",
    "timeline",
    "disclosure",
  ],
  "schedule-table": ["table", "status"],
  "review-scope": ["status", "data"],
  "activity-reports": ["button", "field", "log", "choice", "status", "code"],
  "event-pair": ["log"],
  "report-excerpt": ["code", "status"],
  launcher: ["icon", "button", "field", "dialog", "reorder"],
  "launcher-list": ["icon"],
  "routine-results": ["status"],
  "record-inspector": [...manager, "choice", "dialog"],
  "record-pair": ["comparison"],
  "recovery-receipt": ["status"],
  "setup-manager": [...manager, "steps"],
  "setup-checks": ["status"],
  "setup-target": ["comparison"],
  "project-disks": [...manager, "choice", "dialog"],
  "disk-capacity": ["comparison"],
  "disk-selection": ["choice", "status"],
  layout: [...readingStatus, "icon", "table"],
  project: developer,
  "project-header": ["icon", "status", "link", "navigation"],
  "project-diff": ["code"],
  installation: [...developer, "choice"],
  "manual-requirements": ["status", "disclosure"],
  "manual-command": ["code"],
  "tool-reference": developer,
  "tool-parameters": ["table"],
  "tool-fragment": ["code"],
  "layout-reading": readingStatus,
  "layout-media": [...readingStatus, "figure", "video"],
  "layout-manual": [...readingStatus, "code"],
  "layout-panel": [...readingStatus, "data"],
  "layout-admin": [...readingStatus, "table"],
  start: ["button"],
  buttons: ["button", "icon", "popover"],
  links: ["link", "button", "icon"],
  icons: ["icon", "button", "dialog", "field"],
  "icon-sizes": ["icon", "status"],
  "icon-tools": ["icon", "button"],
  fields: ["field", "button"],
  choices: ["choice", "field", "button"],
  "choice-single": ["choice"],
  "choice-multiple": ["choice"],
  "choice-cards": ["choice"],
  "choice-disabled": ["choice", "field"],
  "choice-validation": ["choice", "field", "button"],
  "detail-reading": ["figure", "link"],
  "detail-film": ["figure", "video", "disclosure"],
  "detail-pages": [...place, "video", "disclosure"],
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
  "file-input": ["file", "field"],
  "file-states": ["file", "icon", "status"],
  inspection: [
    "file",
    "icon",
    "field",
    "button",
    "progress",
    "status",
    "data",
    "dialog",
    "disclosure",
  ],
  "inspection-summary": ["icon", "status"],
  "inspection-evidence": ["disclosure", "data"],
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
  theatre: [...video, "icon", "link", "field", "choice", "dialog", "status"],
  "film-feature": ["video", "icon", "link"],
  "film-moment": ["video", "figure", "link", "icon"],
  reading,
  document: navigation,
  "reading-journey": [...navigation, ...images, ...video, ...invitations, "answer-card"],
  "passage-pair": reading,
  "optional-invitation": invitations,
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
  "device-operations": ["plan"],
  "service-scope": ["plan"],
  administration: ["plan"],
  "review-scope": ["plan"],
  project: ["project"],
  launcher: ["launcher"],
  "launcher-list": ["launcher"],
  "record-inspector": ["workspace"],
  "project-header": ["project"],
  "project-diff": ["project"],
  installation: ["project"],
  "tool-reference": ["project"],
  inspection: ["workspace"],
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
  theatre: ["playlist", "carousel"],
  document: ["document"],
  "reading-journey": ["cover", "document", "gallery", "question", "invitation"],
  "optional-invitation": ["invitation"],
  masthead: ["masthead"],
  footer: ["footer"],
  contents: siteLayout,
  cover: ["cover"],
  featured: ["featured"],
  place: ["place"],
  "detail-pages": ["place"],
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
  "reading-journey",
  "theatre",
  "device-operations",
  "administration",
  "activity-reports",
  "launcher",
  "record-inspector",
  "setup-manager",
  "project-disks",
  "project",
  "installation",
  "tool-reference",
  "icons",
  "inspection",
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

function importsFor(ids) {
  // The guide needs every visible example. A copied document only needs its own imports.
  const entries = new Set();
  for (const id of [ids].flat()) {
    if (typeof id !== "string") {
      for (const name of id.files) entries.add(`${name}.css`);
      continue;
    }
    for (const name of components[id] ?? []) entries.add(`components/${name}.css`);
    for (const name of patterns[id] ?? []) entries.add(`patterns/${name}.css`);
  }
  return ["foundation.css", ...entries, "fonts.css"]
    .map((name) => {
      if (!stylesheets.includes(name)) throw new Error(`Unknown stylesheet: ${name}`);
      return `<link rel="stylesheet" href="./${name}">`;
    })
    .join("\n");
}

function documentPage(id, title, head, body, preview = true) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} · JSY CSS</title>
  <link rel="icon" href="data:,">
  ${[importsFor(id).replaceAll("\n", "\n  "), preview && '<script defer src="./preview.js"></script>', head].filter(Boolean).join("\n  ")}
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
    .replaceAll(/<details class="guide-files">.*?<\/details>\s*<\/details>/gs, " ")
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
  for (const name of [
    "guide.css",
    "guide.js",
    "guide-header.js",
    "guide-navigation.js",
    "preview.js",
  ])
    add(name, await read(name));
  const guideHeader = (await read("guide-header.html")).trim();
  const tools = `<link rel="stylesheet" href="./guide.css">
      <script defer src="./guide-header.js"></script>
      <script defer src="./guide-search.js"></script>
      <script defer src="./guide-navigation.js"></script>`;
  const shell = await read("guide.html");
  const demoTemplate = await read("guide-demo.html");
  const directory = guideDirectory();
  function workspacePage(
    id,
    content,
    skip = '<a class="jsy-sr-only" href="#content">Skip to content</a>',
  ) {
    return `<body id="guide-top" class="jsy" data-jsy-appearance="light">
  ${skip}
  ${guideHeader}
  <div class="workspace">
    ${guideNavigation(id)}
    <div class="guide-pane">
      ${locationBar(id)}
      ${content}
    </div>
  </div>
</body>`;
  }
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
  const toolBrowser = (await read("examples/tool-browser.html")).trim();
  const gateway = (await read("examples/gateway.html")).trim();
  const projectHelp = (await read("examples/project-help.html")).trim();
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
      .replace("<!-- gateway -->", () => gateway)
      .replace("<!-- live feed -->", () =>
        liveFeed.replaceAll("{{machine}}", id === "desktop" ? "Workstation" : "Gateway"),
      )
      .replace("<!-- session activity -->", () =>
        activity.replace(
          "<!-- activity actions -->",
          id === "desktop"
            ? "<option>Started</option><option>Stopped</option><option>Memory</option>"
            : "<option>Schedule</option><option>Service</option><option>Backup</option><option>Restore</option>",
        ),
      )
      .replace("<!-- reading settings -->", () => settings)
      .replace("<!-- gallery menu -->", () => galleryMenu)
      .replace("<!-- basin clip -->", () => stationLesson("North basin", { nativeOnly: true }))
      .replace("<!-- reading clips -->", () =>
        ["South quay", "North basin"]
          .map(
            (name) =>
              `<template data-station="${name}">${stationLesson(name, { nativeOnly: true })}</template>`,
          )
          .join("\n"),
      )
      .replace("<!-- share article -->", () => shareArticle)
      .replace("<!-- paired code -->", () => pairedCode)
      .replace("<!-- tool browser -->", () => toolBrowser)
      .replace("<!-- project help -->", () => projectHelp)
      .replace("<!-- report history -->", () => reportHistory);
    const indexed = html.replace("<!-- story contents -->", () =>
      Array.from(
        html.matchAll(/<h3 id="([\w-]+)" tabindex="-1" data-passage>([^<]+)<\/h3>/g),
        ([, anchor, title]) => `<li><a href="#${anchor}">${title}</a></li>`,
      ).join("\n"),
    );
    const guide = equipment(practice(directories(indexed)), id === "equipment");
    const publication = publicationExamples(destinations(journeys(guide, profile), profile));
    const expanded = resources(environmentExamples(stationExamples(publication, id)))
      .replaceAll("<!-- review context -->", () => context)
      .replaceAll("<!-- context check -->", () => contextCheck);
    return iconExamples(lessons(figures(content(expanded))));
  };
  // Put the editable sample inside a complete, portable document. Only the
  // guide uses the preview script, copy controls and navigation.
  function demo(id, title, sample, standalone = "", optional = "", head = "", mode = "live") {
    const fullPage = mode === "page";
    const source = documentPage(
      id,
      title,
      head,
      fullPage ? "{{markup}}" : `<body>\n{{markup}}\n${optional ? `${optional}\n` : ""}</body>`,
      false,
    );
    return demoTemplate
      .replaceAll("{{title}}", title)
      .replace("{{kind}}", standalone || fullPage ? "source" : "snippet")
      .replace("{{open}}", standalone ? `<a href="./${standalone}">Open example ↗</a>` : "")
      .replace("{{source}}", () =>
        escapeHtml(source).replace("{{markup}}", () => `<span>${escapeHtml(sample)}</span>`),
      )
      .replace("{{sample}}", () => (mode === "live" ? sample : ""))
      .replace("{{files}}", () => exampleFiles(source.replace("{{markup}}", () => sample)))
      .replace("{{optional}}", () => (standalone || mode === "excerpt" ? "" : optional));
  }
  const variants = {
    "passage-pair": "Two excerpts with source links",
    "optional-invitation": "An invitation with a direct exit",
    "film-feature": "Film poster and reading link",
    "film-moment": "Timed invitations in text and captions",
    "service-scope": "Retained and removed resources",
    "recovery-evidence": "Recovery evidence by stage",
    "schedule-table": "Schedules in a narrow table",
    "review-scope": "Review with a fixed target",
    "event-pair": "Two events in the same second",
    "report-excerpt": "Reviewed excerpt",
    "launcher-list": "Compact launch links",
    "routine-results": "Routine outcomes",
    "record-pair": "Two versions of one message",
    "recovery-receipt": "Copy and original",
    "setup-checks": "Prerequisite results",
    "setup-target": "Target identity check",
    "disk-capacity": "Storage measurements",
    "disk-selection": "Selection across a filter",
    "project-header": "Project identity and breadcrumbs",
    "project-diff": "Changed lines",
    "manual-requirements": "Prerequisites",
    "manual-command": "Command and expected result",
    "tool-parameters": "Parameter table",
    "tool-fragment": "Reference fragment",
    "icon-sizes": "Icon sizes and status",
    "icon-tools": "Labelled tools",
    "file-input": "Single file input",
    "file-states": "File states",
    "inspection-summary": "Document summary",
    "inspection-evidence": "Signature evidence",
    "layout-reading": "Reading layout",
    "layout-media": "Media layout",
    "layout-manual": "Developer manual layout",
    "layout-panel": "Control panel layout",
    "layout-admin": "Administration layout",
    "choice-single": "Single selection",
    "choice-multiple": "Multiple selection",
    "choice-cards": "Choice cards",
    "choice-disabled": "Disabled choices",
    "choice-validation": "Validation",
    "detail-reading": "Chart and reading",
    "detail-film": "Chart and video",
  };
  async function variant(id) {
    if (!Object.hasOwn(variants, id)) throw new Error(`Unknown guide example: ${id}`);
    const place = {
      "detail-reading": profiles["harbour-entrance"],
      "detail-film": profiles["north-basin"],
    }[id];
    const sample = place
      ? `<div class="jsy" data-jsy-appearance="light">\n${detailPanel(place)}\n</div>`
      : await example(id);
    let optional = "";
    if (id === "choice-validation") {
      add("example-choice-validation.js", await read("examples/choice-validation.js"));
      optional = '<script defer src="./example-choice-validation.js"></script>';
    }
    return demo(id, variants[id], sample, "", optional);
  }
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
    if (script && !files.has(script)) {
      const modules = {
        theatre: ["carousel", "film-search", "theatre"],
        "reading-journey": [
          "document",
          "images",
          "answer-cards",
          "sharing",
          "reading-journey",
          "participation",
        ],
        "device-operations": ["gateway-model", "device-operations"],
        launcher: ["launcher", "reorder"],
        "record-inspector": ["record-inspector", "workspace-width"],
        workspace: ["workspace", "workspace-width"],
        inspection: ["inspection", "workspace-width"],
        installation: ["installation", "project", "code"],
        "tool-reference": ["project"],
      }[behaviourId] ?? [behaviourId];
      const sources = await Promise.all(modules.map((name) => read(`examples/${name}.js`)));
      add(script, sources.join("\n"));
    }
    const scripts = ["explorer", "plan"].includes(behaviourId)
      ? ["example-review-context.js", script]
      : [script];
    const behaviour = scripts
      .filter(Boolean)
      .map((name) => `<script defer data-example src="./${name}"></script>`)
      .join("\n");
    const standalone = `example-${id}.html`;
    add(standalone, documentPage(id, title, style + behaviour, `<body>\n${sample}\n</body>`));
    let article = await read(`pages/${id}.html`);
    const demos = [];
    for (const [marker, key] of article.matchAll(/<!-- demo ([\w-]+) -->/g)) {
      demos.push(key);
      const rendered = await variant(key);
      article = article.replace(marker, () => rendered);
    }
    // A small variant can live beside its explanation. Render the same HTML
    // in the workspace and in a portable document with its own dependencies.
    article = article.replace(
      /<template data-example="([^"]+)" data-css="([^"]*)">([\s\S]*?)<\/template>/g,
      (_, label, css, markup) => {
        const files = css
          .split(/\s+/)
          .filter(Boolean)
          .map((name) => (name.includes("/") ? name : `components/${name}`));
        const variant = { files };
        demos.push(variant);
        return demo(
          variant,
          label,
          `<div class="jsy jsy-stack" data-jsy-appearance="light">\n${markup
            .trim()
            .replaceAll("\n      ", "\n")
            .replace("<!-- native clip -->", () =>
              stationLesson("South quay", { nativeOnly: true }),
            )}\n</div>`,
        );
      },
    );
    // Each answer style is already live in the set. Copy its actual form or
    // disclosure without mounting another instance of the same question.
    if (id === "answer-cards") {
      const disclosures = [...review.matchAll(/<details\b.*?<\/details>/gs)];
      const cards = new Map([
        ["expandable", ["Expandable answer", disclosures[0][0]]],
        ["compact", ["Compact answer", disclosures[1][0]]],
      ]);
      for (const [html, mode] of sample.matchAll(/<form [^>]*data-card-set="(\w+)".*?<\/form>/gs)) {
        const labels = {
          highlight: "Instant A/B feedback",
          flip: "A/B feedback after a flip",
          recall: "Mental recall",
        };
        cards.set(mode, [labels[mode], html]);
      }
      article = article.replaceAll(/<!-- card (\w+) -->/g, (_, mode) => {
        const [label, html] = cards.get(mode);
        const interactive = html.startsWith("<form");
        const sheet = interactive && mode !== "recall" ? id : { files: ["components/answer-card"] };
        return demo(
          sheet,
          label,
          `<div class="jsy" data-jsy-appearance="light">\n${html}\n</div>`,
          "",
          interactive ? behaviour : "",
          "",
          "excerpt",
        );
      });
    }
    const guide = article
      .replace("<!-- reading links -->", () => detailLinks(false))
      .replace("<!-- film links -->", () => detailLinks(true))
      .split("<!-- example -->");
    if (guide.length !== 2) throw new Error(`Expected one example in ${id}`);
    index[`${id}.html`] = searchEntry(title, guide.join(" "), article + sample);
    const rendered = demo(id, title, sample, standalone, behaviour, style);
    const body = shell
      .replace("{{directory}}", () => (id === "index" ? directory : ""))
      .replace("{{title}}", title)
      .replace("{{intro}}", () => guide[0])
      .replace("{{notes}}", () => guide[1])
      .replace("{{example}}", () => rendered);
    add(
      `${id}.html`,
      documentPage(
        [id, ...demos],
        title,
        `${style}
      ${tools}
      <script defer src="./guide.js"></script>
      ${behaviour}`,
        workspacePage(id, body),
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
        "device-operations",
      ],
    };
    const entry = profiles[id] ? (profiles[id].lesson ? "video-profile" : "profile") : id;
    for (const name of scripts[entry] ?? [])
      head += `<script defer src="./example-${name}.js"></script>`;
    const body = await example(id);
    const main = body.match(/<main\b[^>]*>(.*?)<\/main>/s)?.[1] ?? "";
    index[`${id}.html`] = searchEntry(title, main, main, true);
    // Keep application links inside the chosen view, including without JavaScript.
    const standalone = body.replaceAll(/href="\.\/([\w-]+)\.html/g, (link, slug) =>
      Object.hasOwn(compositions, slug) || ["theatre", "reading-journey"].includes(slug)
        ? `href="./example-${slug}.html`
        : link,
    );
    add(`example-${id}.html`, documentPage(entry, title, head, standalone));

    const parts = body.match(
      /^<body([^>]*)>\s*(<a\b[^>]*jsy-sr-only[^>]*>[^<]+<\/a>)(.*)<\/body>$/s,
    );
    if (!parts) throw new Error(`Expected a full example and skip link in ${id}`);
    const [, attributes, skip, content] = parts;
    const live = `<div${attributes}>${content.replaceAll('href="#sample"', 'href="#guide-top"')}</div>`;
    const code = demo(entry, title, standalone, "", "", head, "page");
    const help = walkthrough(entry, pages, code);
    const guideHead = `${tools}<script defer src="./guide.js"></script>${head}`;
    add(`${id}.html`, documentPage(entry, title, guideHead, workspacePage(id, help + live, skip)));
  }
  // A classic, relative script also works when opening the export from disk.
  add(
    "guide-search.js",
    `const guideIndex = ${JSON.stringify(index)};\n${await read("guide-search.js")}`,
  );
  return files;
}

export async function writeGuide(files, directory) {
  for (const [name, bytes] of files) {
    const path = join(directory, name);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, bytes);
  }
}

if (import.meta.main) {
  await writeGuide(await guideFiles("dist/jsy-css"), "dist/docs");
  console.log("Built the static guide in dist/docs");
}
