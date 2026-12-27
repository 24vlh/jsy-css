import selectors from "postcss-selector-parser";

const heavier = (a, b) => (a[0] - b[0] || a[1] - b[1] || a[2] - b[2]) > 0;

// Ids, classes and elements of one selector up to its pseudo-element, as a browser counts them.
export function weigh(selector) {
  const sum = [0, 0, 0];
  // A pseudo-element and its state, such as ::marker or ::scroll-button(*):hover, can't stand in :where.
  for (const node of selector.nodes) {
    if (selectors.isPseudoElement(node)) break;
    if (node.type === "id") sum[0]++;
    else if (node.type === "class" || node.type === "attribute") sum[1]++;
    else if (node.type === "tag") sum[2]++;
    else if (node.type !== "pseudo" || node.value === ":where") continue;
    else if ([":is", ":not", ":has"].includes(node.value)) {
      const most = node.nodes.map(weigh).reduce((a, b) => (heavier(b, a) ? b : a), [0, 0, 0]);
      most.forEach((count, index) => {
        sum[index] += count;
      });
    } else sum[1]++;
  }
  return sum;
}

export const weighsNothing = (selector) => !weigh(selector).some(Boolean);
