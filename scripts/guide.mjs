import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { stylesheets } from "./build.mjs";
import fonts from "./fonts.json" with { type: "json" };
import { assertPublicFile } from "./privacy.mjs";
import { stationExamples } from "./stations.mjs";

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
  switches: "Switches",
  quantities: "Quantities",
  files: "Files",
  status: "Status and badges",
  progress: "Progress and loading",
  notices: "Notices",
  disclosures: "Disclosures",
  tabs: "Tabs",
  dialogs: "Dialogs",
  drawers: "Drawers",
  tooltips: "Tooltips",
  popovers: "Popovers",
  metrics: "Metrics and details",
  tables: "Tables",
  records: "Sorting and paging",
  "data-states": "Data states",
};
export const compositions = {
  article: "Article",
  gallery: "Gallery",
  panel: "Control panel",
};

const read = (file) => readFile(join("docs", file), "utf8");
const escapeHtml = (text) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const components = {
  start: ["button"],
  buttons: ["button", "icon", "popover"],
  links: ["link", "button", "icon"],
  icons: ["icon"],
  fields: ["field", "button"],
  choices: ["choice", "field", "button"],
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
  spacing: ["field", "choice"],
  accessibility: ["choice"],
  article: ["link"],
  gallery: ["link"],
  panel: [
    "button",
    "choice",
    "link",
    "status",
    "progress",
    "notice",
    "disclosure",
    "dialog",
    "popover",
    "data",
    "table",
  ],
};
const interactive = new Set([
  "quantities",
  "files",
  "progress",
  "notices",
  "tabs",
  "dialogs",
  "tooltips",
  "records",
  "data-states",
]);

function importsFor(id) {
  const entries = (components[id] ?? []).map((name) => `components/${name}.css`);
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
  for (const name of ["guide.css", "guide.js", "preview.js"]) add(name, await read(name));
  const shell = await read("guide.html");
  for (const [id, title] of Object.entries(pages)) {
    const sample = stationExamples((await read(`examples/${id}.html`)).trim());
    const style = id === "index" ? `<style>\n${await read("examples/overview.css")}</style>` : "";
    const script = interactive.has(id) ? `example-${id}.js` : "";
    if (script) add(script, await read(`examples/${id}.js`));
    const behaviour = script ? `<script defer data-example src="./${script}"></script>` : "";
    const source = [importsFor(id), style, behaviour].filter(Boolean).join("\n");
    const example = `example-${id}.html`;
    add(example, documentPage(id, title, style + behaviour, `<body>\n${sample}\n</body>`));
    const guide = (await read(`pages/${id}.html`)).split("<!-- example -->");
    if (guide.length !== 2) throw new Error(`Expected one example in ${id}`);
    const body = shell
      .replace(`<a href="./${id}.html"`, `<a href="./${id}.html" aria-current="page"`)
      .replace("{{title}}", title)
      .replace("{{intro}}", guide[0])
      .replace("{{notes}}", guide[1])
      .replace("{{example}}", example)
      .replace("{{source}}", () => `${escapeHtml(source)}\n<span>${escapeHtml(sample)}</span>`)
      .replace("{{sample}}", () => sample);
    add(
      `${id}.html`,
      documentPage(
        id,
        title,
        `${style}
      <link rel="stylesheet" href="./guide.css">
      <script defer src="./guide.js"></script>
      ${behaviour}`,
        body,
      ),
    );
  }
  for (const [id, title] of Object.entries(compositions)) {
    const style = id === "panel" ? `<style>\n${await read("examples/panel.css")}</style>` : "";
    add(
      `${id}.html`,
      documentPage(id, title, style, stationExamples(await read(`examples/${id}.html`))),
    );
  }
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
