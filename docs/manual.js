// Token colours are an enhancement. Keep every character available to
// selection, assistive technology and Copy, including indentation.
const tokens =
  /(<!--.*?--!?>|\/\/.*$)|("[^"]*"|'[^']*')|(<\/?[\w-]+|\b(?:const|let|function|return|if|else|for|of|true|false|null|new|import|from|class|export|async|await)\b)/g;
// Between the tags of a page stand words for people, and "for" or an apostrophe means nothing else there.
const markup = /(<!--.*?--!?>)|("[^"]*")|(<\/?[\w-]+)/g;
// A browser may end a line after any hyphen. Each name stays in one piece instead.
function whole(text) {
  return text.split(/(\S*[-?]\S+)/).map((part, index) => {
    if (index % 2 === 0) return part;
    const word = document.createElement("span");
    word.className = "jsy-whole";
    word.textContent = part;
    return word;
  });
}
function paint(code, text) {
  const lines = text.split("\n");
  const known = /^\s*</.test(text) ? markup : tokens;
  const fragment = document.createDocumentFragment();
  for (const [index, value] of lines.entries()) {
    const line = document.createElement("span");
    line.className = "jsy-code__line";
    let at = 0;
    for (const token of value.matchAll(known)) {
      const mark = document.createElement("span");
      mark.className = token[1]
        ? "jsy-code__comment"
        : token[2]
          ? "jsy-code__literal"
          : "jsy-code__keyword";
      mark.append(...whole(token[0]));
      line.append(...whole(value.slice(at, token.index)), mark);
      at = token.index + token[0].length;
    }
    line.append(...whole(value.slice(at)));
    fragment.append(line);
    if (index < lines.length - 1) fragment.append("\n");
  }
  code.parentElement.classList.add("jsy-code__source--numbered");
  code.replaceChildren(fragment);
}
function prepare(block) {
  const code = block.querySelector("code");
  const text = code.textContent;
  const button = block.querySelector("[data-copy]");
  const status = block.querySelector("output");
  button.hidden = false;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      status.textContent = "Copied";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
      status.textContent = "Selected for copying";
    }
  });
  return { code, text, status };
}
// Copy only public choice and numeric states from static controls.
// Enhanced applications and free text always keep their authored values.
function optionsMarkup(sample) {
  const snapshot = sample.cloneNode(true);
  // Drop transient validation feedback and the guide's navigation settings.
  for (const output of snapshot.querySelectorAll("output")) output.textContent = "";
  for (const link of snapshot.querySelectorAll('a[href^="./"]')) {
    link.setAttribute("href", link.getAttribute("href").replace(/\?[^#]*/, ""));
  }
  for (const input of snapshot.querySelectorAll('input[type="radio"],input[type="checkbox"]')) {
    input.toggleAttribute("checked", input.checked);
  }
  // Cloning a select restores its default option. Read the live selections before serialising.
  const options = sample.querySelectorAll("option");
  for (const [index, option] of snapshot.querySelectorAll("option").entries()) {
    option.toggleAttribute("selected", options[index].selected);
  }
  // Leave free text at its example value when copying a form.
  for (const input of snapshot.querySelectorAll('input[type="number"],input[type="range"]')) {
    input.setAttribute("value", input.value);
  }

  return snapshot.outerHTML;
}
for (const block of document.querySelectorAll(".manual-page, .manual-quick")) {
  const { code, text } = prepare(block);
  if (text.length < 18000) paint(code, text);
}
for (const demo of document.querySelectorAll(".guide-demo")) {
  const live = demo.querySelector(".jsy-manual__stage > .jsy");
  const stage = live ?? document.getElementById("sample");
  const dialog = demo.querySelector(":scope > .jsy-manual__source");
  const trigger = demo.querySelector(".jsy-manual__heading [commandfor]");
  if (!("commandForElement" in trigger))
    trigger.addEventListener("click", () => dialog.showModal());
  const listings = Array.from(dialog.querySelectorAll(".jsy-code"), prepare);
  const markup = listings[0].text;
  const interactive = dialog.querySelector(".manual-script");
  const track = live && !interactive && live.querySelector("input,select");
  const initiallyOpen = new Set(stage.querySelectorAll("details[open]"));
  function update() {
    const settings = ["appearance", "theme", "density", "scale"]
      .map((name) => `data-jsy-${name}="${stage.getAttribute(`data-jsy-${name}`)}"`)
      .join(" ");
    const current = track
      ? optionsMarkup(live)
      : markup.replace('data-jsy-appearance="light"', settings);
    for (const { code, text, status } of listings) {
      const value =
        text === markup
          ? current
          : code.closest(".manual-document")
            ? text.replace(markup, () => current)
            : text;
      // The word about a copy stays as long as the copied text does. A section that opens changes nothing.
      if (code.textContent !== value) status.textContent = "";
      if (dialog.open && !code.closest("details:not([open])") && value.length < 64000)
        paint(code, value);
      else if (code.textContent !== value) code.textContent = value;
    }
  }
  dialog.addEventListener("beforetoggle", (event) => {
    if (event.newState !== "open") return;
    dialog.querySelector(".jsy-dialog__body").scrollTop = 0;
    for (const { status } of listings) status.textContent = "";
  });
  dialog.addEventListener("toggle", () => {
    if (dialog.open) update();
  });
  for (const details of dialog.querySelectorAll("details"))
    details.addEventListener("toggle", () => {
      if (details.open) update();
    });
  if (track) {
    live.addEventListener("change", update);
    live.addEventListener("reset", () => requestAnimationFrame(update));
    live.addEventListener("toggle", update, true);
  }
  const form = document.getElementById("options");
  form.addEventListener("previewchange", update);
  form.addEventListener("reset", () => {
    if (!live || stage.hasAttribute("data-keep-state") || stage.querySelector(".jsy-project"))
      return;
    for (const exampleForm of stage.querySelectorAll("form")) exampleForm.reset();
    for (const details of stage.querySelectorAll("details"))
      details.open = initiallyOpen.has(details);
    for (const input of stage.querySelectorAll("input"))
      if (!input.form) input.checked = input.defaultChecked;
    for (const select of stage.querySelectorAll("select"))
      if (!select.form) select.selectedIndex = 0;
    requestAnimationFrame(update);
  });
  window.addEventListener("pageshow", update);
  update();
}
