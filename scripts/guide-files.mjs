import fonts from "./fonts.json" with { type: "json" };

function links(paths) {
  return paths.map((path) => `<li><a href="./${path}" download>${path}</a></li>`).join("\n");
}

// Derive the instructions from the portable document, never from the guide shell.
// The examples use the font in parts, so the complete files of fonts-complete.css are left out.
const inParts = Object.keys(fonts).filter((name) => !/-\d+\.woff2$/.test(name));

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
  return `<details class="guide-files guide-download">
    <summary>Download files</summary>
    <p>Copy the complete document into <strong>index.html</strong>. Save the files below relative to that page. Keep the folder names shown.</p>
    <h4>Stylesheets</h4>
    <ol>${links(css)}</ol>
    ${css.includes("developer.css") ? '<p>Already using <a href="./all.css" download>all.css</a>? It includes these styles. Omit the developer.css link.</p>' : '<p>For a single stylesheet, download <a href="./all.css" download>all.css</a> and replace the links above with one link to it.</p>'}
    ${scripts.length ? `<h4>Scripts</h4><ul>${links(scripts)}</ul>` : ""}
    ${media.length ? `<h4>Images and media</h4><ul>${links(media)}</ul>` : ""}
    ${pages.length ? "<p>Replace guide destinations with the addresses in your own site.</p>" : ""}
    <details><summary>Optional font files</summary>
    <p>Remove the fonts.css link to use system fonts. For the typeface shown here, keep it and save these files.</p>
    <ul>${links(["fonts.css", ...inParts])}</ul></details>
  </details>`;
}
