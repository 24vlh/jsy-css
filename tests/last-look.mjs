import postcss from "postcss";
import parse from "postcss-selector-parser";

// The look that ends every check: a visible part whose styles are not on the page is a fault. A page loads
// only the styles of its own parts, so a part that a check or an example brings along would stand there bare.

/** Runs in the page. The classes that somebody sees, and every selector outside of the joins. */
export function onPage() {
  let hidden = false;
  const selectors = (sheet) => {
    let rules = [];
    try {
      rules = [...sheet.cssRules];
    } catch {
      // A style sheet from a file does not show its rules.
      hidden = true;
    }
    // Only the selectors. A browser reads what stands between the brackets when somebody asks for it, and then
    // warns about a word that is meant for another browser.
    return rules.flatMap((rule) =>
      rule instanceof CSSLayerBlockRule && rule.name === "jsy.joins"
        ? []
        : [
            rule.selectorText ?? "",
            ...selectors(rule.styleSheet ?? { cssRules: rule.cssRules ?? [] }),
          ],
    );
  };
  const found = [...new Set([...document.styleSheets].flatMap(selectors))].filter(Boolean);
  const used = [...document.querySelectorAll(".jsy [class], .jsy")]
    .filter((el) => el.checkVisibility())
    .flatMap((el) => [...el.classList]);
  return { hidden, selectors: found, used: [...new Set(used)] };
}

// The part that a rule changes is the last one of its selector. A rule for a button in a toolbar names the
// toolbar, and the toolbar still has no styles from it. An element without a name belongs to the part around
// it, as the picture belongs to its frame.
const subjects = new Map();
function changes(selector) {
  if (!subjects.has(selector)) {
    const names = new Set();
    const last = (node) => {
      const parts = [[]];
      for (const part of node.nodes) {
        if (part.type === "combinator") parts.push([]);
        else parts.at(-1).push(part);
      }
      for (const steps of parts.reverse()) {
        let named = false;
        for (const step of steps) {
          if (step.type === "class") {
            names.add(step.value);
            named = true;
          }
          if (step.type === "pseudo" && [":where", ":is"].includes(step.value))
            named = step.nodes.map(last).some(Boolean) || named;
        }
        if (named) return true;
      }
      return false;
    };
    parse((tree) => tree.nodes.map(last)).processSync(selector);
    subjects.set(selector, [...names]);
  }
  return subjects.get(selector);
}

/** The classes for which a stylesheet has rules of their own. */
export function styledBy(css) {
  const names = new Set();
  postcss.parse(css).walkRules((rule) => {
    for (let at = rule.parent; at; at = at.parent)
      if (at.name === "keyframes" || (at.name === "layer" && at.params === "jsy.joins")) return;
    for (const name of changes(rule.selector)) names.add(name);
  });
  return names;
}

export function unstyled({ hidden, selectors, used }, known) {
  const styled = new Set(selectors.flatMap(changes));
  // A page of its own without any of our styles is not one of ours.
  if (hidden || ![...styled].some((name) => known.has(name))) return [];
  return used.filter((name) => known.has(name) && !styled.has(name));
}
