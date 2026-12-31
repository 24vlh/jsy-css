import postcss from "postcss";
import selectors from "postcss-selector-parser";

// Names the rules that make a long page slow. A browser tests the last part of a selector first and reads each part
// from left to right. After a change it has one list for all rules with :has(), of the elements they could reach.
//
// page   An element asks with :has() and something else follows, but the rule ends in `*` or a tag. The list is then
//        the whole page. Let the element that asks set a private value, and let the others read it.
// asked  :has(~ …) or :has(+ …) comes before any name, so every element looks at its neighbours. Put the name first:
//        `:where(.list > li):has(~ li)`.
// walk   `.name ~ *` makes every element look back along all its neighbours. Put the parent first:
//        `:where(.list > *):is(.name ~ *)`.
// each   The part that follows the question can stand in every row. All of them are styled again after any change,
//        because the browser's list holds names and no places. Let the row set a value, and let the part read it.
// later  A row asks whether another one follows. A change in one row then styles all rows before it.
//        `:nth-last-child(1 of :not([hidden]))` names the last one, and only a new neighbour changes that.
// after  `:has(…) ~ .name` or `:not(…) ~ .name` lets every element that comes or goes style all its later
//        neighbours with everything in them. Let the parent ask.
// beside `* + *` or `.name + *` makes the browser watch the neighbours in every list. A row that goes then styles all
//        rows. Write `:not(:first-child)`, or put the parent first: `:where(.list > *):is(.name + *)`. Only a class
//        may stand before the plus. After `section + *` even the parent does not help.
// along  `:has(~ *)` with anything after it. Firefox and Safari look along all neighbours of everything that comes into
//        the page, so twice as many rows take four times as long. Let the parent ask: `.bar:has(> * .panel) > .name`.
// count  `:nth-child(4)` without a tag inside :has() makes Safari do the same. Count with `> * + * + * + *` or name the tag.
// only   `:has(> * > :is(.a, .b):only-child)` makes Safari look through the page again for every row that leaves.
//        Write each class by itself: `:has(> * > .a:only-child, > * > .b:only-child)`.
// nth    `:nth-child()` or `:nth-last-child()` before any name or tag is asked of every element, and the browser
//        remembers it for every list. One more row, and in Firefox one ticked box, then styles all rows again. Write
//        the tag first, `tr > td:nth-last-child(1 of …)`, or the parent: `:where(.list > *):nth-child(6n)`.
// rows   `.table tr:nth-child(even)` asks every row of every table on the page, because the browser reads the end first.
//        One ticked row then makes Firefox lay out a whole long table. Put the table first: `:where(.table tr):nth-child(even)`.
// stack  `:where(.jsy-stack > *):is(.name + *)` watches the neighbours in every stack, and a long list can stand in one.
//        Let the named part itself have the space: `.jsy-stack > .name:not(:nth-last-child(1 of …))`.
const strength = { any: 0, tag: 1, name: 2 };
const weakest = (kinds) => kinds.reduce((a, b) => (strength[b] < strength[a] ? b : a), "name");
const strongest = (kinds) => kinds.reduce((a, b) => (strength[b] > strength[a] ? b : a), "any");
const groups = new Set([":is", ":where"]);
// Parts that a page holds once or a few times. They may follow a question, because there is no row of them.
const seldom =
  /\.jsy-(shell|navigation|masthead|document|panel-layout|filter-bar|chart|trend|steps|spots|quantity|toast-region|field__(error|clear))|data-jsy-period|"date"/;

function compounds(selector) {
  const parts = [{ before: "", nodes: [] }];
  for (const node of selector.nodes) {
    if (node.type === "combinator") parts.push({ before: node.value.trim() || " ", nodes: [] });
    else if (node.type !== "comment" && !selectors.isPseudoElement(node))
      parts.at(-1).nodes.push(node);
  }
  return parts;
}

// How far one test narrows the search: to a name (a class, an id or an attribute), to a tag or not at all.
// With `whole`, the names of the elements around it count too, because they end the search just as early.
function kind(node, whole) {
  if (["class", "id", "attribute"].includes(node.type)) return "name";
  if (node.type === "tag") return "tag";
  if (!groups.has(node.value)) return node.value === ":root" ? "name" : "any";
  return weakest(
    node.nodes.map((selector) => {
      const parts = compounds(selector);
      return strongest(
        (whole ? parts : parts.slice(-1)).flatMap((part) =>
          part.nodes.map((inner) => kind(inner, whole)),
        ),
      );
    }),
  );
}

const counts = /^:nth-/;
const nameless = (part) => strongest(part.nodes.map((node) => kind(node, false))) === "any";
const classed = (part) => strongest(part.nodes.map((node) => kind(node, false))) === "name";

// The names of the parts that a rule styles.
function subjects(nodes) {
  const names = nodes.filter((node) => node.type === "class" || node.type === "attribute");
  if (names.length) return names.map(String);
  return nodes
    .filter((node) => groups.has(node.value))
    .flatMap((node) => node.nodes.flatMap((inner) => subjects(compounds(inner).at(-1).nodes)));
}

// What a question looks at: the parts inside of :has().
function ask(selector, report) {
  for (const [index, part] of compounds(selector).entries()) {
    const own = part.nodes.some((node) => ["class", "attribute"].includes(node.type));
    if (index > 1 && !own && part.nodes.some((node) => node.value === ":only-child"))
      report("only");
    if (!part.nodes.length || !nameless(part)) continue;
    if (part.before === "~") report("along");
    if (part.nodes.some((node) => counts.test(node.value))) report("count");
  }
}

function read(selector, report, { end, names, named = false, subject = true, known = false }) {
  const parts = compounds(selector);
  for (const [index, part] of [...parts.entries()].reverse()) {
    const styled = subject && index === parts.length - 1;
    let first = known && index === parts.length - 1;
    for (const node of part.nodes) {
      if (counts.test(node.value) && !first) report("nth");
      first ||= kind(node, true) !== "any";
      if (node.value === ":has") {
        const neighbours = node.nodes.some((inner) => ["~", "+"].includes(inner.first?.value));
        if (neighbours && !named) report("asked");
        for (const inner of node.nodes) ask(inner, report);
        if (!styled && end !== "name") report("page");
        else if (!styled && !names.every((name) => seldom.test(name))) report("each");
      } else if (groups.has(node.value) || node.value === ":not")
        for (const inner of node.nodes)
          read(inner, report, { end, names, named, subject: styled, known: first });
      named ||= kind(node, true) === "name";
    }
    if (part.before === "~" && !named) report("walk");
    if (part.before === "~" && nameless(parts[index - 1])) report("after");
    if (part.before === "+" && nameless(part) && (!named || !classed(parts[index - 1])))
      report("beside");
  }
}

export function reach(css, from) {
  const found = [];
  postcss.parse(css, { from }).walkRules((rule) => {
    if (!/:has\(|:nth-|[~+]/.test(rule.selector)) return;
    const open = (selector) => {
      const nodes = selector.nodes.filter((node) => !selectors.isPseudoElement(node));
      if (nodes.length === 1 && groups.has(nodes[0].value)) return nodes[0].nodes.forEach(open);
      const why = new Set();
      const end = strongest(
        compounds(selector)
          .at(-1)
          .nodes.map((node) => kind(node, false)),
      );
      const names = subjects(compounds(selector).at(-1).nodes);
      read(selector, (word) => why.add(word), { end, names });
      if (/(^|[\s>])tr:nth-/.test(String(selector))) why.add("rows");
      if (/\.jsy-(stack|grid|cluster) > \*\):is\([^)]*\+ \*/.test(String(selector)))
        why.add("stack");
      if (/:has\(\s*~/.test(String(selector)) && !seldom.test(String(selector))) why.add("later");
      if (why.size)
        found.push({
          line: rule.source.start.line,
          selector: String(selector).trim().replace(/\s+/g, " "),
          why: [...why].sort(),
        });
    };
    selectors((root) => root.nodes.forEach(open)).processSync(rule.selector);
  });
  return found;
}
