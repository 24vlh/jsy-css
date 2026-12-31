import postcss from "postcss";

// A browser files each rule under the class or the element that its selector ends with, and asks an element only for
// the rules filed under its own names. A selector that ends with a choice, as :where(.jsy :is(.a, .b)) does, has no
// such name in WebKit and Chromium, so every element of the page is asked. Written as :where(.jsy .a), :where(.jsy .b)
// it means the same and is filed. With all of these rules one change to a long list took up to twice as long.

/** The parts of a selector or a value between the given signs. Brackets and strings stay whole. */
function cut(text, signs) {
  const parts = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < text.length; i++) {
    const sign = text[i];
    if (sign === "\\") i++;
    else if (sign === '"') while (text[++i] !== '"') i += text[i] === "\\" ? 1 : 0;
    else if ("([".includes(sign)) depth++;
    else if (")]".includes(sign)) depth--;
    else if (!depth && signs.includes(sign)) {
      parts.push(text.slice(from, i));
      from = i + 1;
    }
  }
  return [...parts, text.slice(from)].map((part) => part.trim());
}

const lastOf = (selector) => cut(selector, " >+~").at(-1);
const inside = (text) => /^:(?:where|is)\((.*)\)$/s.exec(text)?.[1];
// Brackets inside brackets go from the inside out, and what is left are the names of the element itself.
const isFiled = (selector) => {
  let bare = lastOf(selector).replace(/"[^"]*"/g, "");
  for (let before = ""; before !== bare; ) {
    before = bare;
    bare = bare.replace(/\([^()]*\)|\[[^[\]]*\]/g, "");
  }
  return /^[a-z]/i.test(bare) || /\.[\w-]/.test(bare);
};

/** One selector as several that a browser can file, or as it was when that is not possible. */
function filed(selector) {
  const [, whole, pseudo] = /^(:where\(.*?\))(::[\w-]+(?:\([^()]*\))?)?$/s.exec(selector) ?? [];
  if (!whole || cut(selector, " >+~").length > 1) return [selector];
  const choice = inside(whole);
  // Two groups behind each other, as in :where(.a):where(.b), are not one group.
  if (choice === undefined || !balanced(choice)) return [selector];
  const parts = cut(choice, ",").flatMap((one) => {
    const last = lastOf(one);
    const list = inside(last);
    if (!last.startsWith(":is(") || list === undefined || !balanced(list)) return [one];
    const names = cut(list, ",");
    // A name with a parent of its own, as in :is(.a .b), says something else outside the brackets.
    if (names.some((name) => cut(name, " >+~").length > 1)) return [one];
    return names.map((name) => one.slice(0, one.length - last.length) + name);
  });
  if (parts.length < 2 || !parts.every(isFiled)) return [selector];
  return parts.map((part) => `:where(${part})${pseudo ?? ""}`);
}

function balanced(text) {
  let depth = 0;
  for (const sign of text.replace(/"[^"]*"/g, "")) {
    if (sign === "(") depth++;
    if (sign === ")" && --depth < 0) return false;
  }
  return depth === 0;
}

export const filedSelector = (selector) => cut(selector, ",").flatMap(filed).join(",");

/** A value without the spaces that nothing needs. A string stays, and so do the spaces around + and -. */
export const shortValue = (value) =>
  value
    .split(/("(?:[^"\\]|\\.)*")/)
    .map((part, index) =>
      index % 2
        ? part
        : part
            .replace(/\s+/g, " ")
            .replace(/ ?([,*/]) ?/g, "$1")
            .replace(/\( /g, "(")
            .replace(/ \)/g, ")")
            .replace(/(^|[^\w.])0(\.\d)/g, "$1$2"),
    )
    .join("");

const joined = new Set(["layer", "media", "supports", "container"]);

// Each file of the source opens the layer of its rules again. Blocks that follow each other become one.
function joinBlocks(box) {
  let one = box.first;
  while (one) {
    const next = one.next();
    const same = next?.type === "atrule" && next.name === one.name && next.params === one.params;
    if (same && joined.has(one.name) && one.nodes && next.nodes) {
      one.append(next.nodes);
      next.remove();
      continue;
    }
    if (one.type === "atrule" && one.nodes) joinBlocks(one);
    one = next;
  }
}

/** A finished stylesheet that means the same, quicker to apply and shorter. */
export function compact(css) {
  const root = postcss.parse(css);
  joinBlocks(root);
  root.walkRules((rule) => {
    if (!/^(?:-\w+-)?keyframes$/.test(rule.parent.name ?? ""))
      rule.selector = filedSelector(rule.selector);
  });
  root.walkDecls((decl) => {
    if (!decl.value.trim()) return;
    decl.raws.between = ":";
    decl.value = shortValue(decl.value);
  });
  return root.toString();
}
