import { exampleFiles } from "./guide-files.mjs";
import { glyph } from "./icons.mjs";

export const escapeHtml = (text) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

// A browser may end a line after a hyphen or a question mark. A name in code stays in one piece instead.
const wholeWords = (code) => code.replaceAll(/\S*[-?]\S+/g, '<span class="jsy-whole">$&</span>');

/** Code of several words, in a listing and in a sentence. A single word stays whole by itself. */
export const wholeCode = (html) =>
  html.replaceAll(
    /(<code\b[^>]*>)([^<]*\s[^<]*)(<\/code>)/g,
    (_, start, code, end) => start + wholeWords(code) + end,
  );

function listing(name, value, portable = "") {
  return `<div class="jsy-code ${portable}">
    <div class="jsy-code__header">
      <strong>${name}</strong>
      <div class="jsy-code__tools">
        <output></output>
        <button type="button" class="jsy-button jsy-button--quiet" hidden data-copy>Copy</button>
      </div>
    </div>
    <pre class="jsy-code__source" tabindex="0" dir="ltr"><code>${wholeWords(escapeHtml(value))}</code></pre>
  </div>`;
}

// The visible stage, the markup listing and the runnable file all use the
// same authored sample. Never serialise a reader’s changes or dialog state.
export function manualExample({
  id,
  title,
  help,
  wide,
  sample,
  document,
  standalone,
  files,
  anchor,
  related = "",
  page = false,
}) {
  const scripts = Array.from(
    document.matchAll(/src="\.\/(example-[\w-]+\.js)"/g),
    ([, name]) => name,
  );
  const links = Array.from(
    document.matchAll(/<link rel="stylesheet" href="\.\/(?!fonts\.css)[^"]+">/g),
    (match) => match[0],
  );
  const open = standalone ? `<a class="jsy-link" href="./${standalone}">Open example ↗</a>` : "";
  return `<section${anchor ? ` id="${anchor}"` : ""} class="jsy-manual__example guide-demo${wide ? " jsy-manual__example--wide" : ""}${page ? " guide-composition" : ""}">
    <div class="jsy-manual__heading">
      <h2>${escapeHtml(title)}</h2>
      <button class="jsy-button jsy-button--quiet" type="button" commandfor="${id}" command="show-modal" aria-haspopup="dialog" aria-label="Code for ${escapeHtml(title)}">${glyph("Code")} Code</button>
    </div>
    ${page ? "" : `<div class="jsy-manual__stage">${sample}</div><p class="jsy-manual__note">${escapeHtml(help)}</p>${related}`}
    <dialog class="jsy-dialog jsy-dialog--wide jsy-dialog--scroll jsy-manual__source" id="${id}" aria-labelledby="${id}-title">
      <header class="jsy-dialog__header">
        <h3 id="${id}-title" class="jsy-dialog__title">${escapeHtml(title)}</h3>
        <form method="dialog"><button class="jsy-button" type="submit">Close</button></form>
      </header>
      <div class="jsy-dialog__body jsy-stack">
        <p>${escapeHtml(help)}</p>
        ${listing("HTML", sample, "manual-markup")}
        <p>Load these stylesheets in the document head. Skip this step if your page already loads <code>all.css</code>.</p>
        ${listing("Stylesheets", links.join("\n"))}
        ${scripts.map((name) => `<details class="manual-script"><summary>${name}</summary><p>Save <code>${name}</code> beside the HTML. Load it with <code>&lt;script defer src="./${name}"&gt;&lt;/script&gt;</code>.</p>${listing(name, files.get(name).toString())}</details>`).join("")}
        <div class="${standalone || page ? "source" : "snippet"} manual-document">
          ${open}
          <details>
            <summary>Complete HTML document</summary>
            ${listing("index.html", document)}
          </details>
        </div>
        ${exampleFiles(document)}
      </div>
    </dialog>
  </section>`;
}

// The page walkthrough works with system fonts and without the guide scripts.
function resources(source) {
  return [
    ...new Set(
      Array.from(
        source.matchAll(/\b(?:src|href|poster)="\.\/([\w./-]+)(?:#[^"]*)?"/g),
        ([, path]) => path,
      ),
    ),
  ].filter((path) => !path.endsWith(".html"));
}

function downloads(paths) {
  return `<ul class="manual-resources">${paths.map((path) => `<li><a href="./${path}" download><code>${path}</code></a></li>`).join("")}</ul>`;
}

export function quickStart(markup, script, stylesheet = "all.css") {
  const paths = resources(markup);
  return `<p>Load <a href="./${stylesheet}" download>${stylesheet}</a> once in the document head with <code>&lt;link rel="stylesheet" href="./${stylesheet}"&gt;</code>. Paste this markup in the body.${markup.includes(".html") ? " Replace the example links with your own destinations." : ""}</p>
  ${paths.length ? `<p>Save the media with the paths shown.</p>${downloads(paths)}` : ""}
  ${script ? `<p>Download <a href="./example-${script}.js" download>example-${script}.js</a> beside your HTML file. Add <code>&lt;script defer src="./example-${script}.js"&gt;&lt;/script&gt;</code> to the head.</p>` : ""}
  ${listing("HTML", markup, "manual-quick")}`;
}

export function implementation(source) {
  const page = source
    .replace(/^ +<link rel="stylesheet" href=".\/fonts\.css">\n/m, "")
    .replaceAll(" data-example src=", " src=");
  const paths = resources(page);
  const links = page.includes(".html")
    ? " Replace links to guide pages with your own destinations."
    : "";
  const script = paths.some((name) => name.endsWith(".js"))
    ? " Keep the scripts in the order shown."
    : "";
  return `<h3>Required files</h3>
    <p>Save the document as <code>index.html</code>. Download these files relative to it, keeping the folder names shown.${script}${links}</p>
    ${downloads(paths)}
    ${listing("index.html", page, "manual-page")}`;
}
