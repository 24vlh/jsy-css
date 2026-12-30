import { readFileSync } from "node:fs";
import { posix } from "node:path";
import postcss from "postcss";
import selectors from "postcss-selector-parser";
import { projectFiles } from "./privacy.mjs";
import { weighsNothing } from "./weight.mjs";

// Safari 17 and 18.0 do not look again at a rule that asks for something empty, ":not(:has(…))", when the first part
// arrives or the last one goes. There a message that came in never appeared. So a rule asks for the full box, and
// the empty one is what stands without it. In these places the form was measured in both, with parts that come and
// go, and it follows. Measure a new place there before it is added here.
const followed = new Set([
  "html",
  ".jsy-actions__rest",
  ".jsy-calendar__month",
  ".jsy-contents",
  ".jsy-field--validate",
  ".jsy-masthead--sticky",
  ".jsy-on-picture",
  ".jsy-record",
  ".jsy-shell__sidebar",
]);
const asksForEmpty = (node) =>
  node.value === ":not" &&
  node.nodes.some((part) => part.nodes.some((step) => step.value === ":has"));
/** What the question stands on: the last class or element before it. */
function subject(node) {
  let before = node.prev();
  while (before && !["class", "tag"].includes(before.type)) before = before.prev();
  if (before?.type === "tag" && before.value !== "html")
    while (before && before.type !== "class") before = before.prev();
  return String(before ?? "").trim();
}

export function checkCss(css, file = "src/index.css") {
  const root = postcss.parse(css, { from: file });
  root.walkAtRules(/^import$/i, (rule) => {
    const target = /^["'](\.[^"']+\.css)["']$/.exec(rule.params)?.[1];
    if (
      !target ||
      target.includes("\\") ||
      !posix.join(posix.dirname(file), target).startsWith("src/")
    ) {
      throw new Error("Imports must use relative CSS files inside src");
    }
  });
  root.walkRules((rule) => {
    const steps = rule.parent.type === "atrule" && /keyframes$/.test(rule.parent.name);
    selectors((tree) => {
      tree.walkTags((node) => {
        if (node.value.includes("-") && !node.value.startsWith("-") && !/^\d/.test(node.value)) {
          throw new Error("Custom element selector");
        }
      });
      tree.walkAttributes((node) => {
        if (/^(?:_?ng|jsy[A-Z]|\*)/.test(node.attribute))
          throw new Error("Framework attribute selector");
      });
      tree.walkPseudos((node) => {
        if (/^:(?:host|host-context|:ng-deep)$/i.test(node.value)) throw new Error("Host selector");
        if (asksForEmpty(node) && !followed.has(subject(node)))
          throw new Error(
            `${file}: "${subject(node)}" asks for something empty with ":not(:has(…))". Safari 17 misses the first part that arrives. Ask for the full one with ":has(…)"`,
          );
      });
      tree.walkClasses((node) => {
        if (/^ng-/.test(node.value)) throw new Error("Framework state class");
      });
      for (const selector of steps ? [] : tree.nodes)
        if (!weighsNothing(selector))
          throw new Error(
            `${file}: "${selector.toString().trim()}" outweighs other rules. Put it in :where(), and in the layer jsy.joins if it changes a part inside another one`,
          );
    }).processSync(rule.selector);
  });
}

// One page shows the colours themselves. The scenes are reviewed pictures.
const swatches = /\/colour\.html$|^scripts\/scenes\.mjs$/;

// People copy the examples, so an example needs no styling of its own. It may set a JSY property.
export function checkExample(html, file) {
  if (swatches.test(file)) return;
  for (const [, style] of html.matchAll(/\sstyle="([^"]*)"/g)) {
    // Scripts fill in a whole setting or its value.
    const own = style
      .split(";")
      .filter((part) => part.trim() && !/^\s*(?:--[a-z]|\$\{)/.test(part));
    if (own.length) throw new Error(`${file} needs a JSY class for "${own.join(";").trim()}"`);
  }
}

if (import.meta.main) {
  const pkg = JSON.parse(readFileSync("package.json", "utf8"));
  for (const group of [
    pkg.dependencies,
    pkg.devDependencies,
    pkg.peerDependencies,
    pkg.optionalDependencies,
  ]) {
    if (Object.keys(group ?? {}).some((name) => /^@angular\/|^@24vlh\/jsy-angular/.test(name))) {
      throw new Error("Framework dependency in CSS project");
    }
  }
  for (const name of await projectFiles()) {
    if (/^(?:docs\/(?:pages|examples)\/.+\.html|scripts\/.+\.mjs)$/.test(name))
      checkExample(readFileSync(name, "utf8"), name);
    if (!name.startsWith("src/")) continue;
    if (!name.endsWith(".css")) throw new Error("Only stylesheets belong in src");
    checkCss(readFileSync(name, "utf8"), name);
  }
  console.log("CSS boundaries passed.");
}
