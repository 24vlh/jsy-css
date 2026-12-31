import { readFileSync } from "node:fs";
import { posix } from "node:path";
import { transform } from "esbuild";
import postcss from "postcss";

// The same words in a value or a selector, however they are spaced. A string stays as it is.
// A sign such as an arrow can also be written as its number.
const plain = (text) =>
  text
    .split(/("(?:[^"\\]|\\.)*")/)
    .map((part, index) =>
      index % 2
        ? part
            .replace(/\\([\da-f]{2,6}) ?/gi, (_, code) =>
              String.fromCodePoint(Number.parseInt(code, 16)),
            )
            .replace(/^"([a-z][\w-]*)"$/i, "$1")
        : part
            .replace(/\/\*[\s\S]*?\*\//g, " ")
            .replace(/\s+/g, " ")
            .replace(/ ?([,:;<>~=(){}[\]/]) ?/g, "$1")
            .replace(/(^|[^\w.-])(-?)0+(\.\d)/g, "$1$2$3"),
    )
    .join("")
    .trim();

// In a selector a space can mean "inside of", so ".a :hover" and ".a:hover" stay two things.
const plainSelector = (text) =>
  text
    .split(/("(?:[^"\\]|\\.)*")/)
    .map((part, index) =>
      index % 2
        ? plain(part)
        : part
            .replace(/\/\*[\s\S]*?\*\//g, " ")
            .replace(/\s+/g, " ")
            .replace(/ ?([,>~+=]) ?/g, "$1")
            // In :nth-child(1 of :not(.b)) the word separates them already.
            .replace(/ of :/g, " of:")
            .replace(/([([]) /g, "$1")
            .replace(/ ([)\]])/g, "$1"),
    )
    .join("")
    .trim();

// In a value the spaces around a product say nothing either.
const plainValue = (text) =>
  plain(text)
    .split(/("[^"]*")/)
    .map((part, index) => (index % 2 ? part : part.replace(/ ?\* ?/g, "*")))
    .join("");

/**
 * Every element that a selector names, one by one. The package may write :where(.jsy :is(.a, .b)) as two selectors.
 * This reads letter by letter and shares nothing with the tool that wrote them, so it finds a mistake of that tool.
 */
function spread(selector) {
  // Opens the brackets of the outer :where() and of an :is() that ends one of its parts.
  const all = [];
  const walk = (text) => {
    let depth = 0;
    let quoted = false;
    let part = "";
    for (const letter of `${text},`) {
      if (letter === '"') quoted = !quoted;
      if (!quoted && (letter === "(" || letter === "[")) depth++;
      if (!quoted && (letter === ")" || letter === "]")) depth--;
      if (letter !== "," || depth || quoted) {
        part += letter;
        continue;
      }
      const [, open, tail] =
        /^:where\(((?:"[^"]*"|\((?:"[^"]*"|\((?:[^()]|\([^()]*\))*\)|[^()"])*\)|[^()"])*)\)(::.*)?$/.exec(
          part,
        ) ?? [];
      const choice = /^(|.*[ >+~]):is\(((?:"[^"]*"|\((?:[^()]|\([^()]*\))*\)|[^()"])*)\)$/.exec(
        part,
      );
      if (open !== undefined) {
        const from = all.length;
        walk(open);
        for (let i = from; i < all.length; i++) all[i] += tail ?? "";
      } else if (choice && !/[ >+~]/.test(choice[2])) {
        const from = all.length;
        walk(choice[2]);
        for (let i = from; i < all.length; i++) all[i] = choice[1] + all[i];
      } else all.push(part);
      part = "";
    }
  };
  walk(selector);
  return all.join(",");
}

/** Every declaration of a stylesheet in its order, with the rules around it. */
export function declarations(css, from = "") {
  const list = [];
  // The package moves the fonts beside the stylesheets, so an address counts from the top folder.
  const home = (value) =>
    value.replace(
      /url\("(\.[^"]+)"\)/g,
      (_, file) => `url("${posix.join(posix.dirname(from), file)}")`,
    );
  postcss.parse(css, { from }).walk((node) => {
    if (node.type !== "decl") {
      if (!node.nodes && node.type === "atrule") list.push(plain(`@${node.name} ${node.params}`));
      return;
    }
    const around = [];
    for (let rule = node.parent; rule.type !== "root"; rule = rule.parent)
      around.unshift(
        rule.selector
          ? spread(plainSelector(rule.selector))
          : plain(`@${rule.name} ${rule.params}`),
      );
    list.push(
      `${around.join(" { ")} { ${node.prop}: ${plainValue(home(node.value))}${node.important ? " !important" : ""}`,
    );
  });
  return list;
}

// Every file that a stylesheet imports, once. A file that is named twice counts at its last place.
function filesOf(name) {
  const css = readFileSync(name, "utf8");
  const files = [];
  postcss.parse(css).walkAtRules("import", ({ params }) => {
    files.push(...filesOf(posix.join(posix.dirname(name), params.slice(1, -1))));
  });
  files.push(name);
  return files.filter((file, index) => files.lastIndexOf(file) === index);
}

/** What the source says and the package does not, or the other way round. */
export function differences(name, packed) {
  // The order of the layers and the imports stand in every file and only once in the package.
  const known = (list) => list.filter((line) => !/^@(?:import|layer) [^{]*$/.test(line));
  const source = known(
    filesOf(name).flatMap((file) => declarations(readFileSync(file, "utf8"), file)),
  );
  const found = known(declarations(packed, name.replace("src/", "")));
  const faults = [];
  for (let i = 0; i < Math.max(source.length, found.length) && faults.length < 5; i++)
    if (source[i] !== found[i]) faults.push(`${source[i]}\n  became ${found[i]}`);
  return faults;
}

// A length for each unit and a number for each name, so that two ways to write one sum are equal
// and a division by a length is not a multiplication with one.
function numberFor(name) {
  let hash = 7;
  for (const letter of name) hash = (hash * 31 + letter.charCodeAt(0)) % 9973;
  return 1 + hash / 997;
}

/** The result of a sum such as calc(2 * (1rem + var(--gap))). */
export function result(value) {
  const tokens =
    value.match(
      /var\((?:[^()]|\([^()]*\))*\)|[\w-]+\(|(?:\d*\.)?\d+(?:e-?\d+)?(?:%|[a-z]+)?|--?[a-z][\w-]*|[a-z][\w-]*|[-+*/(),]/gi,
    ) ?? [];
  let at = 0;
  const amount = (token) => {
    const [, number, unit] = /^([\d.]+(?:e-?\d+)?)(%|[a-z]*)$/i.exec(token) ?? [];
    if (number === undefined) return numberFor(token);
    return Number(number) * (unit ? numberFor(unit.toLowerCase()) : 1);
  };
  const list = () => {
    const values = [sum()];
    while (tokens[at] === ",") {
      at++;
      values.push(sum());
    }
    at++;
    return values;
  };
  function part() {
    const token = tokens[at++];
    if (token === "-") return -part();
    if (token === "+") return part();
    if (token === "(") return list()[0];
    if (/^var\(/.test(token)) return numberFor(token.replaceAll(/\s/g, "").split(/[,)]/)[0]);
    if (!token?.endsWith("(")) return amount(token);
    const name = token.slice(0, -1);
    const values = list();
    if (name === "calc") return values[0];
    if (name === "min") return Math.min(...values);
    if (name === "max") return Math.max(...values);
    if (name === "clamp") return Math.max(values[0], Math.min(values[1], values[2]));
    return values.reduce((all, one) => all * 1.7 + one, numberFor(name));
  }
  function product() {
    let value = part();
    while (tokens[at] === "*" || tokens[at] === "/")
      value = tokens[at++] === "*" ? value * part() : value / part();
    return value;
  }
  function sum() {
    let value = product();
    while (tokens[at] === "+" || tokens[at] === "-")
      value = tokens[at++] === "+" ? value + product() : value - product();
    return value;
  }
  const values = [];
  while (at < tokens.length) values.push(sum());
  return values;
}

/** Values that lose their meaning when an application minifies its styles once more. */
export async function fragile(css) {
  const sums = new Set();
  postcss.parse(css).walkDecls(({ value }) => {
    for (const { 0: start, index } of value.matchAll(/(?<![\w-])(?:calc|min|max|clamp)\(/g)) {
      let depth = 0;
      let end = index + start.length - 1;
      do {
        if (value[end] === "(") depth++;
        if (value[end] === ")") depth--;
        end++;
      } while (depth);
      sums.add(value.slice(index, end));
    }
  });
  const all = [...sums];
  const { code } = await transform(all.map((sum, i) => `.r${i}{width:${sum}}`).join("\n"), {
    loader: "css",
    minify: true,
  });
  const after = new Map();
  postcss.parse(code).walkDecls((decl) => {
    after.set(decl.parent.selector, decl.value);
  });
  return all.filter((sum, i) => {
    const other = after.get(`.r${i}`);
    if (other === undefined) return true;
    const [a, b] = [result(sum), result(other)];
    return a.length !== b.length || a.some((x, n) => Math.abs(x - b[n]) > 1e-6 * Math.abs(x));
  });
}
