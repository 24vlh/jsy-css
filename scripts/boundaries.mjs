import { readFileSync } from "node:fs";
import { posix } from "node:path";
import postcss from "postcss";
import selectors from "postcss-selector-parser";
import { projectFiles } from "./privacy.mjs";
import { weighsNothing } from "./weight.mjs";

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
