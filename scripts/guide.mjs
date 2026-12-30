import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { stylesheets } from "./build.mjs";
import { cardExamples } from "./cards.mjs";
import { compositions, navigation as guideNavigation, locationBar, pages } from "./catalogue.mjs";
import { buildRunner, environmentExamples } from "./environments.mjs";
import { equipmentExamples } from "./equipment.mjs";
import { figureExamples, printFiles } from "./figures.mjs";
import films from "./films.json" with { type: "json" };
import fonts from "./fonts.json" with { type: "json" };
import { iconExamples, iconFiles } from "./icons.mjs";
import { journeyExamples } from "./journeys.mjs";
import { filmInvitation, stationLesson, videoExamples } from "./lessons.mjs";
import { escapeHtml, implementation, manualExample, quickStart, wholeCode } from "./manual.mjs";
import { guideDirectory, pageDirectories } from "./page-directory.mjs";
import { scriptFor, scriptParts, stylesheetsFor } from "./parts.mjs";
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
const developerPages = new Set(["developer", "installation", "project", "tool-reference"]);

/**
 * An example without the parts that only its own page needs, such as the switch that pretends a failure. A part ends
 * with the first end of its element, so it cannot hold a second one of the same kind.
 */
export function withoutDemo(html) {
  const start = /<(\w+)\b[^>]*\bdata-demo\b[^>]*>/.exec(html);
  if (!start) return html;
  const [tag, name] = start;
  const behind = html.slice(start.index + tag.length);
  const end = behind.indexOf(`</${name}>`);
  if (end < 0) throw new Error(`The part ${tag} has no end`);
  if (new RegExp(`<${name}\\b`).test(behind.slice(0, end)))
    throw new Error(`The part ${tag} holds another ${name}, so its end is not certain`);
  return withoutDemo(
    html.slice(0, start.index) + behind.slice(end + `</${name}>`.length).trimStart(),
  );
}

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

// The page itself says which stylesheets it needs: its classes and those that its scripts add.
function importsFor(id, page, files) {
  const scripts = Array.from(page.matchAll(/ src="\.\/(example-[^"]+\.js)"/g), ([, name]) =>
    String(files.get(name) ?? ""),
  );
  const guide = page.includes('id="guide-navigation"');
  const names = developerPages.has(id)
    ? ["developer.css", ...(guide ? ["patterns/manual.css"] : [])]
    : ["foundation.css", ...stylesheetsFor(page, ...scripts)];
  return [...names, "fonts.css"]
    .map((name) => `<link rel="stylesheet" href="./${name}">`)
    .join("\n");
}

function documentPage(files, id, title, head, body, preview = true) {
  const extra = [preview && '<script defer src="./preview.js"></script>', head].filter(Boolean);
  const imports = importsFor(id, extra.join("\n") + body, files);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} · JSY CSS</title>
  <link rel="icon" href="data:,">
  ${[imports.replaceAll("\n", "\n  "), ...extra].join("\n  ")}
</head>
${body}
</html>\n`;
}

// Index the authored guide content and class names. Keep the shared shell and
// copied source out of the index so common navigation never counts as a hit.
function searchEntry(title, html, sample, example = false) {
  // State classes can be absent until a script runs. Index their reference cells too.
  const table = html.match(/<h2>Class reference<\/h2>\s*<table\b[^>]*>(.*?)<\/table>/s)?.[1] ?? "";
  const reference = [];
  for (const [, cell] of table.matchAll(/<tr>\s*<td>(.*?)<\/td>/gs)) {
    for (const [, name] of cell.matchAll(/\.(jsy(?:-[\w-]+)?)/g)) reference.push(name);
  }
  const classes = new Set(reference);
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
  return { title, example, terms: [...terms].join(" "), classes: [...classes], reference };
}

// Build from either the local output or a clean consumer's installed package.
export async function guideFiles(packageDir) {
  const files = new Map();
  function add(name, content) {
    const bytes = Buffer.from(content);
    assertPublicFile(name, bytes);
    files.set(name, bytes);
  }
  for (const name of [...stylesheets, ...Object.keys(fonts), ...Object.keys(iconFiles)]) {
    add(name, await readFile(join(packageDir, name)));
  }
  for (const name of ["guide.css", "guide-header.js", "guide-navigation.js", "preview.js"])
    add(name, await read(name));
  const guideHeader = iconExamples((await read("guide-header.html")).trim());
  const tools = `<link rel="stylesheet" href="./guide.css">
      <script defer src="./guide-header.js"></script>
      <script defer src="./guide-search.js"></script>
      <script defer src="./guide-navigation.js"></script>`;
  const shell = await read("guide.html");
  const movement = (await read("page-movement.html")).trimEnd();
  add("manual.js", await read("manual.js"));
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
  const developerHeader = (await read("examples/developer-header.html")).trim();
  const projectSetup = (await read("examples/project-setup.html")).trim();
  const projectFiles = (await read("examples/project-files.html")).trim();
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
  const editorialHeader = (await read("examples/editorial-header.html")).trim();
  const editorialMenu = (await read("examples/editorial-menu.html")).trim();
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
            : id === "series" || id === "film"
              ? "gallery"
              : "";
    const sectionLink = `href="./${section}.html"`;
    // A full page takes in an example without the frame and the controls that only its own page needs.
    let source = (await read(`examples/${profile ? "profile" : id}.html`)).trim();
    for (const [place, name, heading] of source.matchAll(/<!-- use ([\w-]+)(?: as (h\d))? -->/g)) {
      const part = (await read(`examples/${name}.html`)).trim();
      const [, classes, inner] = part.match(
        /^(?:<!--.*?-->\s*)?<div id="sample" class="jsy ?([^"]*)"[^>]*>(.*)<\/div>$/s,
      ) ?? ["", "", part];
      const own = withoutDemo(classes ? `<div class="${classes}">${inner}</div>` : inner).replace(
        /(<\/?)h3\b/g,
        (tag, start) => (heading ? `${start}${heading}` : tag),
      );
      source = source.replace(place, () => own.trim());
    }
    const html = source
      .replace("<!-- editorial header -->", () => editorialHeader)
      .replace("<!-- editorial menu -->", () => currentPage(editorialMenu))
      .replace("<!-- site header -->", () =>
        section && !header.includes(`<li><a ${active}`)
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
      .replace("<!-- quay clip -->", () => stationLesson("South quay"))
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
      .replace("<!-- developer header -->", () => developerHeader)
      .replace("<!-- project setup -->", () => projectSetup)
      .replace("<!-- project files -->", () => projectFiles)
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
  // Bind the live stage and each listing to the same template and dependency list.
  async function part(key) {
    const place = {
      "detail-reading": profiles["harbour-entrance"],
      "detail-film": profiles["north-basin"],
    }[key];
    return place
      ? `<div class="jsy" data-jsy-appearance="light">\n${detailPanel(place)}\n</div>`
      : example(key);
  }
  const manualTools = `${tools}<script defer src="./manual.js"></script>`;
  // A reader saves one file. It holds everything that the example needs.
  const scriptText = async (id) =>
    (await Promise.all(scriptParts(id).map((name) => read(`examples/${name}.js`)))).join("\n");
  for (const [id, title] of Object.entries(pages)) {
    const sample = await example(id);
    // Colours and letters are the subject of two pages. Their examples bring a few rules of their own.
    const style = existsSync(`docs/examples/${id}.css`)
      ? `<style>\n${await read(`examples/${id}.css`)}</style>`
      : "";
    const behaviourId = scriptFor(id);
    const script = behaviourId ? `example-${behaviourId}.js` : "";
    if (script && !files.has(script)) add(script, await scriptText(behaviourId));
    const scripts = ["explorer", "plan"].includes(behaviourId)
      ? ["example-review-context.js", script]
      : [script];
    const behaviour = scripts
      .filter(Boolean)
      .map((name) => `<script defer data-example src="./${name}"></script>`)
      .join("\n");
    const standalone = `example-${id}.html`;
    add(
      standalone,
      documentPage(files, id, title, style + behaviour, `<body>\n${sample}\n</body>`),
    );
    if (id === "developer") {
      // A standalone page owns its heading hierarchy and fills the viewport.
      const handbook = sample
        .replace(
          'data-jsy-appearance="light"',
          'data-jsy-appearance="system" data-jsy-theme="blue"',
        )
        .replace(
          'class="jsy-project jsy-developer"',
          'class="jsy-project jsy-developer jsy-developer--page"',
        )
        .replaceAll(/<(\/?)h([34])\b/g, (_, slash, level) => `<${slash}h${Number(level) - 1}`);
      add(
        "downloads/gauge-kit.html",
        `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Gauge kit handbook · Tide lab</title>
  <link rel="icon" href="data:,">
  <style>
    ${files.get("developer.css")}
  </style>
</head>
<body class="jsy">
<main>
<h1 class="jsy-sr-only">Tide lab · Gauge kit</h1>
${handbook}
</main>
<script>
${files.get(script)}
</script>
</body>
</html>`,
      );
    }
    const article = await read(`pages/${id}.html`);
    const extra = new Set();
    if (id === "video") {
      add("playback.js", await read("playback.js"));
      extra.add('<script defer src="./playback.js"></script>');
    }
    const parts = [];
    let complete, quick;
    let combined = 0;
    for (const match of article.matchAll(
      /<template data-example="([^"]+)" data-note="([^"]+)"([^>]*)>([\s\S]*?)<\/template>/g,
    )) {
      const [marker, label, help, flags, body] = match;
      const isMain = body.trim() === "<!-- example -->";
      const anchor = flags.match(/data-anchor="([\w-]+)"/)?.[1];
      const detail = body.match(/<!-- demo ([\w-]+) -->/)?.[1];
      const moduleName =
        flags.match(/data-script="([\w-]+)"/)?.[1] ??
        (detail === "choice-validation" ? detail : "");
      let markup;
      let script = "";
      if (isMain) {
        combined++;
        markup = sample;
        script = behaviour;
      } else if (detail) {
        markup = await part(detail);
      } else {
        const html = practice(
          iconExamples(
            body
              .replace(/^ +<!-- biome-ignore [^>]+-->\n/gm, "")
              .trimEnd()
              .replace(/^\n/, "")
              .replace(/^ {4}/gm, "")
              .replace("<!-- native clip -->", () =>
                stationLesson("South quay", { nativeOnly: true }),
              ),
          ),
        );
        markup = `<div class="jsy jsy-stack" data-jsy-appearance="light">\n${html}\n</div>`;
      }
      if (moduleName) {
        const file = `example-${moduleName}.js`;
        if (!files.has(file)) add(file, await scriptText(moduleName));
        script = `<script defer src="./${file}"></script>`;
        if (!behaviour.includes(`src="./${file}"`)) extra.add(script);
      }
      const document = documentPage(
        files,
        isMain || id === "developer" ? id : "",
        label,
        isMain ? style : "",
        `<body>\n${markup}\n${script ? `${script}\n` : ""}</body>`,
        false,
      );
      if (flags.includes("data-quick")) {
        if (quick) throw new Error(`Duplicate quick example on ${id}`);
        quick = quickStart(markup, moduleName, id === "developer" ? "developer.css" : "all.css");
      }
      if (flags.includes("data-full")) {
        if (complete) throw new Error(`Duplicate walkthrough on ${id}`);
        complete = implementation(document);
      }
      const related =
        detail === "detail-reading" || detail === "detail-film"
          ? `<nav class="jsy-cluster" aria-label="${label} examples">${detailLinks(detail === "detail-film")}</nav>`
          : "";
      parts.push({
        marker,
        markup,
        html: manualExample({
          title: label,
          help,
          wide: flags.includes("data-wide"),
          id: isMain ? "example-source" : `source-${parts.length + 1}`,
          anchor,
          sample: markup,
          related,
          standalone: isMain ? standalone : "",
          files,
          document,
        }),
      });
    }
    if (
      combined !== 1 ||
      !complete ||
      !article.includes("<!-- implementation -->") ||
      !quick ||
      !article.includes("<!-- quick -->")
    )
      throw new Error(`Missing example or implementation marker on ${id}`);
    // The examples are filled in below, each from its own source.
    let content = article
      .replace("<!-- page movement -->", () => `<pre><code>${escapeHtml(movement)}</code></pre>`)
      .split(/(<template data-example[\s\S]*?<\/template>)/)
      .map((section, index) => (index % 2 ? section : wholeCode(section)))
      .join("")
      .replace("<!-- quick -->", () => wholeCode(quick))
      .replace("<!-- implementation -->", () => wholeCode(complete));
    for (const { marker, html } of parts) content = content.replace(marker, () => html);
    if (content.includes("<template data-example")) throw new Error(`Unresolved example in ${id}`);
    index[`${id}.html`] = searchEntry(title, article, parts.map((p) => p.markup).join(""));
    const body = shell
      .replace("{{directory}}", () => (id === "index" ? directory : ""))
      .replace("{{title}}", () => title)
      .replace("{{article}}", () => content);
    add(
      `${id}.html`,
      documentPage(
        files,
        id,
        title,
        `${style}\n${manualTools}\n${[...extra].join("\n")}\n${behaviour}`,
        workspacePage(id, body),
      ),
    );
  }
  for (const [id, title] of Object.entries(compositions)) {
    let head = ["panel", "site", "route"].includes(id)
      ? `<style>\n${await read(`examples/${id}.css`)}</style>`
      : "";
    const scripts = {
      rounds: ["date-time", "reorder", "notifications", "rounds"],
      desk: ["desk", "menus", "guided-forms"],
      desktop: [
        "review-context",
        "shells",
        "shell-menu",
        "desktop",
        "list-details",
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
      series: ["masthead", "series"],
      film: ["masthead", "video", "comments"],
      account: ["settings"],
      writing: ["editor"],
      publishing: ["calendar"],
      moderation: ["moderation"],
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
        "shell-menu",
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
    for (const name of scripts[entry] ?? []) {
      const file = `example-${name}.js`;
      if (!files.has(file)) add(file, await read(`examples/${name}.js`));
      head += `<script defer src="./${file}"></script>`;
    }
    const body = await example(id);
    const main = body.match(/<main\b[^>]*>(.*?)<\/main>/s)?.[1] ?? "";
    index[`${id}.html`] = searchEntry(title, main, main, true);
    // Keep application links inside the chosen view, including without JavaScript.
    const standalone = body.replaceAll(/(href|action)="\.\/([\w-]+)\.html/g, (link, name, slug) =>
      Object.hasOwn(compositions, slug) || ["theatre", "reading-journey"].includes(slug)
        ? `${name}="./example-${slug}.html`
        : link,
    );
    add(`example-${id}.html`, documentPage(files, entry, title, head, standalone));

    const parts = body.match(
      /^<body([^>]*)>\s*(<a\b[^>]*jsy-sr-only[^>]*>[^<]+<\/a>)(.*)<\/body>$/s,
    );
    if (!parts) throw new Error(`Expected a full example and skip link in ${id}`);
    const [, attributes, skip, content] = parts;
    const live = `<div${attributes}>${content.replaceAll('href="#sample"', 'href="#guide-top"')}</div>`;
    const document = documentPage(files, entry, title, head, standalone, false);
    const { purpose, guide } = walkthrough(entry, pages, implementation(document));
    const code = manualExample({
      id: "page-source",
      title,
      help: purpose,
      sample: standalone,
      files,
      document,
      page: true,
    });
    const composition = `<div class="jsy-manual">${code}</div>${live}${guide}`;
    add(
      `${id}.html`,
      documentPage(files, entry, title, manualTools + head, workspacePage(id, composition, skip)),
    );
  }
  // Small pages that an example opens or shows in a frame, such as a player from another site.
  // The first line names the title and the scripts, and says whether the page moves into the next one.
  for (const name of (await readdir("docs/frames")).sort()) {
    const [first, ...lines] = (await read(`frames/${name}`)).trimEnd().split("\n");
    const { title, scripts = [], moves } = JSON.parse(first.slice(4, -3));
    for (const script of scripts) add(`example-${script}.js`, await scriptText(script));
    const head = [
      ...(moves ? [movement.replaceAll("\n", "\n  ")] : []),
      ...scripts.map((script) => `<script defer src="./example-${script}.js"></script>`),
    ].join("\n  ");
    const body = lines
      .join("\n")
      .replace("<!-- sticky site header -->", () =>
        header.replace('jsy-masthead"', 'jsy-masthead jsy-masthead--sticky" data-jsy-away="false"'),
      );
    add(`frame-${name}`, documentPage(files, "", title, head, iconExamples(body)));
  }
  // A classic, relative script also works when opening the export from disk.
  add(
    "guide-search.js",
    `const guideIndex = ${JSON.stringify(index)};\n${await read("guide-search.js")}`,
  );
  checkStyles(files);
  return files;
}

// An example that uses a class without its stylesheet looks broken, and so does every copy of it. A class that
// no stylesheet knows does nothing, and whoever copies it takes it for a part of the library.
export function checkStyles(files) {
  const text = (name) => files.get(name)?.toString() ?? "";
  const styled = (css) => new Set(Array.from(css.matchAll(/\.(jsy-[\w-]+)/g), ([, name]) => name));
  const known = styled(text("all.css"));
  for (const name of files.keys()) {
    if (!/\.html$/.test(name)) continue;
    // The page itself, and what its code says: the words between the tags that give the code its colours.
    const code = text(name).match(/<pre\b.*?<\/pre>/gs) ?? [];
    const words = Array.from(code.join("\n").matchAll(/(?:^|>)([^<>]*)/g), ([, text]) => text);
    const plain = words.join("").replaceAll("&quot;", '"');
    const named = Array.from(`${text(name)}\n${plain}`.matchAll(/\sclass="([^"<>]*)"/g));
    const classes = new Set(named.flatMap(([, value]) => value.split(/\s+/)));
    const unknown = [...classes].filter((item) => item.startsWith("jsy-") && !known.has(item));
    if (unknown.length) throw new Error(`${name} uses ${unknown.join(", ")}, which has no styles`);
    if (!/^(?:example|frame)-/.test(name)) continue;
    const page = text(name).replaceAll(/<pre\b.*?<\/pre>/gs, "");
    const links = page.matchAll(/<link rel="stylesheet" href="\.\/([^"]+)"/g);
    const present = styled(Array.from(links, ([, file]) => text(file)).join("\n"));
    const used = Array.from(page.matchAll(/\sclass="([^"]*)"/g), ([, names]) => names.split(/\s+/));
    const missing = [...new Set(used.flat())].filter(
      (item) => known.has(item) && !present.has(item),
    );
    if (missing.length) throw new Error(`${name} needs the stylesheet of ${missing.join(", ")}`);
  }
}

export async function writeGuide(files, directory) {
  for (const [name, bytes] of files) {
    const path = join(directory, name);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, bytes);
  }
}

if (import.meta.main) {
  const files = await guideFiles("dist/jsy-css");
  await rm("dist/docs", { recursive: true, force: true });
  await writeGuide(files, "dist/docs");
  console.log("Built the static guide in dist/docs");
}
