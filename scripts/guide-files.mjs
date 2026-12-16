import fonts from "./fonts.json" with { type: "json" };

function links(paths) {
  return paths.map((path) => `<li><a href="./${path}" download>${path}</a></li>`).join("\n");
}

// Derive the instructions from the portable document, never from the guide shell.
export function exampleFiles(source) {
  const paths = [
    ...new Set(
      Array.from(
        source.matchAll(/\b(?:src|href|poster)="\.\/([\w./-]+)(?:#[^"]*)?"/g),
        (match) => match[1],
      ),
    ),
  ];
  const css = paths.filter((path) => path.endsWith(".css") && path !== "fonts.css");
  const scripts = paths.filter((path) => path.endsWith(".js"));
  const media = paths.filter((path) => /^(images|films)\//.test(path));
  const pages = paths.filter((path) => path.endsWith(".html"));
  return `<details class="guide-files">
    <summary>Files for this example</summary>
    <p>Save the copied HTML beside the stylesheets. Keep each file in the folder shown.</p>
    <strong>CSS in load order</strong>
    <ol>${links(css)}</ol>
    <p>Or replace those links with <a href="./all.css" download>all.css</a>. ${source.includes("<style>") ? "The document includes the extra styles for this layout. " : ""}For system fonts, remove the final fonts.css link.</p>
    ${
      scripts.length
        ? `<strong>Example scripts in load order</strong>
    <ul>${links(scripts)}</ul>`
        : "<p>This example needs no JavaScript.</p>"
    }
    ${media.length ? `<strong>Illustrations and media</strong><ul>${links(media)}</ul>` : ""}
    ${pages.length ? `<p>Replace the links to other pages with your own destinations, or keep those pages from the guide export.</p>` : ""}
    <details><summary>Optional typeface and licence</summary><ul>${links(["fonts.css", ...Object.keys(fonts)])}</ul></details>
  </details>`;
}
