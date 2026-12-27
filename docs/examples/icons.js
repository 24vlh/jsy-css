// The unenhanced catalogue is a labelled set of inline drawings.
(() => {
  const root = document.querySelector("[data-filters]").closest(".jsy");
  const dialog = root.querySelector("dialog");
  const title = dialog.querySelector("h3");
  const preview = dialog.querySelector("[data-preview]");
  const context = dialog.querySelector("[data-context]");
  const descriptions = {
    "": "Standard is the look of every JSY application: a clear line and a soft fill.",
    saas: "SaaS uses fine outlines and a light fill for tables and forms.",
    desktop: "Desktop gives the object a stronger shaded surface for toolbars and launchers.",
    workstation:
      "Workstation keeps the outline crisp and removes secondary shading in dense controls.",
    website: "Website uses rounded strokes and a soft fill beside headings and calls to action.",
    social: "Social uses a bold stroke and a deeper fill for short, prominent actions.",
  };
  function applyClass(svg, value) {
    for (const id of Object.keys(descriptions).filter(Boolean))
      svg.classList.toggle(`jsy-icon--${id}`, value === id);
  }
  const size = dialog.querySelector("[data-size]");
  const variant = dialog.querySelector("[data-style]");
  const label = dialog.querySelector("[data-label]");
  const code = dialog.querySelector("pre code");
  const status = dialog.querySelector("output");
  const copy = dialog.querySelector("[data-copy-icon]");
  const inline = dialog.querySelector("[data-inline]");
  const button = document.createElement("button");
  const tool = document.createElement("button");
  button.type = tool.type = "button";
  dialog.querySelector("[data-button]").append(button);
  dialog.querySelector("[data-tool]").append(tool);

  const actions = {
    backup: [
      "Back up",
      "The clock on the drive represents a saved point in time. Use Download when the action retrieves a file from another system.",
    ],
    fileBackup: [
      "Back up files",
      "Use the page and clock for a file archive. Use Clone when the result is a separate copy of the entire disk.",
    ],
    restore: [
      "Restore",
      "The curved arrow represents recovery from a saved copy. Name the destination before confirming a restore.",
    ],
    clone: [
      "Clone disk",
      "Use the two drives for a disk copy. Use Copy for text or an individual item.",
    ],
    diskLock: [
      "Check disk lock",
      "Identify which drive is locked and explain what will release it.",
    ],
    driveCheck: [
      "Verify disk",
      "Pair the drive with the result of the check. Include the result in text.",
    ],
    download: [
      "Download",
      "Use this for an incoming file. Add the file type and size beside the action when available.",
    ],
    upload: [
      "Upload",
      "Use this to send a file. Show its destination and any size limit before the transfer.",
    ],
    pdf: [
      "Open PDF",
      "Use the PDF mark to identify the format. Name the document and describe its validation status separately.",
    ],
    sidebar: [
      "Show sidebar",
      "For a collapsible pane, bind aria-expanded to the open state and point aria-controls at the pane.",
    ],
    start: ["Start", "Name the session or task that will start. Use Play for media."],
    stop: ["Stop", "Use Stop for one session. Reserve Shut down for a wider interruption."],
    restart: [
      "Restart",
      "Name the session that will stop and start again. Use Refresh to reload its status.",
    ],
    refresh: ["Refresh", "Reload the displayed data while the session keeps running."],
    retry: ["Retry", "Repeat the last failed operation. Name the operation when several can fail."],
    question: ["Question", "Ask for an answer. Use Help for the way to a manual."],
    hint: ["Hint", "Mark good advice that nobody has to follow. Use Information for a fact."],
    reset: ["Reset", "Return settings to their defaults. Explain which changes will be lost."],
    play: [
      "Play",
      "Start or resume playback. Include the track or film title in the control name.",
    ],
    pause: ["Pause", "Suspend playback and keep the current position. Use Play to resume."],
    shutDown: ["Shut down", "Identify the affected system and warn about other running sessions."],
    archive: [
      "Archive",
      "The label slot marks a storage box. Use Archive to take an item out of the active list while keeping it available for retrieval. Use Delete to remove it.",
    ],
    delete: [
      "Delete",
      "Name the item that will be removed. Offer recovery or confirmation when data could be lost.",
    ],
  };

  function showSource() {
    const mode = dialog.querySelector("input[name=markup]:checked").value;
    const node = { svg: preview.firstElementChild, inline, button, tool }[mode];
    const svg = preview.firstElementChild;
    const indent = mode === "svg" ? "" : "  ";
    const lines = [
      `${indent}<svg class="${svg.getAttribute("class")}"`,
      `${indent}     viewBox="0 0 24 24" aria-hidden="true">`,
      ...Array.from(
        svg.children,
        (path) => `${indent}  ${path.outerHTML.replace("></path>", " />")}`,
      ),
      `${indent}</svg>`,
    ];
    if (mode !== "svg") {
      // Serialise user labels through the DOM, including quotes in aria-label.
      const copy = node.cloneNode(true);
      copy.firstElementChild.replaceWith(document.createComment("icon"));
      const [open, close] = copy.outerHTML.split("<!--icon-->");
      lines.unshift(open);
      lines.push(close.trim());
    }
    code.replaceChildren();
    for (const text of lines) {
      const line = document.createElement("span");
      line.className = "jsy-code__line";
      let offset = 0;
      for (const token of text.matchAll(/"[^"]*"|<\/?[\w-]+/g)) {
        const mark = document.createElement("span");
        mark.className = token[0][0] === '"' ? "jsy-code__literal" : "jsy-code__keyword";
        mark.append(...whole(token[0]));
        line.append(...whole(text.slice(offset, token.index)), mark);
        offset = token.index + token[0].length;
      }
      line.append(...whole(text.slice(offset)));
      if (code.childNodes.length) code.append("\n");
      code.append(line);
    }
    copy.querySelector("span").textContent = mode === "svg" ? "Copy SVG" : "Copy HTML";
    status.textContent = "";
  }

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

  function render() {
    const svg = preview.firstElementChild;
    for (const value of ["compact", "large"]) {
      svg.classList.toggle(`jsy-icon--${value}`, value === size.value);
    }
    applyClass(svg, context.value);
    dialog.querySelector("[data-class-note]").textContent = descriptions[context.value];
    const name = label.value.trim() || label.placeholder;
    inline.replaceChildren(svg.cloneNode(true), ` ${name}`);
    button.className = variant.value ? `jsy-button jsy-button--${variant.value}` : "jsy-button";
    button.replaceChildren(svg.cloneNode(true), name);
    tool.className = `${button.className} jsy-button--icon`;
    tool.setAttribute("aria-label", name);
    tool.replaceChildren(svg.cloneNode(true));
    dialog.querySelector("[data-pixels]").textContent =
      `${Number(svg.getBoundingClientRect().width.toFixed(1))} px`;
    showSource();
  }

  function selectExample(value) {
    dialog.querySelector(`input[value="${value}"]`).checked = true;
    showSource();
  }
  button.addEventListener("click", () => selectExample("button"));
  tool.addEventListener("click", () => selectExample("tool"));
  dialog.querySelector(".jsy-segmented").addEventListener("change", showSource);
  variant.addEventListener("change", render);
  label.addEventListener("input", render);
  const filters = root.querySelector("[data-filters]");
  const style = filters.querySelector("[data-context]");
  const pack = filters.querySelector("[data-group]");
  function styleCatalogue(value) {
    style.value = value;
    for (const svg of root.querySelectorAll("[data-glyph] svg")) applyClass(svg, value);
  }
  style.addEventListener("change", () => styleCatalogue(style.value));
  context.addEventListener("change", () => {
    styleCatalogue(context.value);
    render();
  });
  const search = filters.querySelector("input");
  const normalise = (value) => value.toLowerCase().replace(/[\s-]/g, "");
  function filter() {
    const scrolled = root.getBoundingClientRect().top < filters.getBoundingClientRect().top - 1;
    const query = normalise(search.value);
    let count = 0;
    for (const section of root.querySelectorAll("section")) {
      const before = count;
      for (const item of section.querySelectorAll("[data-glyph]")) {
        const matches = !pack.value || item.dataset.sets.split(" ").includes(pack.value);
        item.hidden = !matches || !normalise(item.dataset.glyph).includes(query);
        if (!item.hidden) count++;
      }
      section.hidden = count === before;
    }
    filters.querySelector("output").textContent = count
      ? `${count} ${count === 1 ? "icon" : "icons"}`
      : "No results";
    if (scrolled) root.scrollIntoView({ block: "start" });
  }
  for (const cell of root.querySelectorAll("[data-glyph]")) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "jsy-button jsy-button--quiet jsy-button--start";
    button.setAttribute("aria-haspopup", "dialog");
    Object.assign(button.dataset, cell.dataset);
    button.append(...cell.childNodes);
    cell.replaceWith(button);
    button.addEventListener("click", () => {
      title.textContent = button.textContent.trim();
      const set = pack.value || button.dataset.sets.split(" ")[0];
      const key = button.dataset.glyph;
      const [action, advice] = actions[key] ?? [
        title.textContent,
        `Use ${title.textContent} with a label that names the action or its result. Edit the action label above to check how it fits your interface.`,
      ];
      context.value = style.value;
      label.value = label.placeholder = action;
      dialog.querySelector("[data-guidance]").textContent = advice;
      dialog.querySelector("[data-source]").textContent =
        `SVG sprite · icons/${set}.svg#${key} · Available in ${button.dataset.sets
          .split(" ")
          .map((id) => pack.querySelector(`option[value="${id}"]`).textContent)
          .join(", ")}`;
      dialog.querySelector("[data-package]").textContent =
        `For offline use, import @24vlh/jsy-css/icons/${set}.json and read the “${key}” entry. Use d for the main path, surface for the shaded area and solid for filled symbols.`;
      const svg = button.firstElementChild.cloneNode(true);
      dialog.querySelector("[data-paint]").textContent =
        `The ${svg.classList.contains("jsy-icon--solid") ? "fill" : "stroke"} inherits the surrounding text colour. Size follows the local font. Keep the 24 × 24 view box when resizing.`;
      preview.replaceChildren(svg);
      dialog.querySelector('input[value="svg"]').checked = true;
      dialog.showModal();
      render();
      dialog.querySelector(".jsy-dialog__body").scrollTop = 0;
    });
  }
  pack.addEventListener("change", filter);
  search.addEventListener("input", filter);
  filters.querySelector("button").addEventListener("click", () => {
    pack.value = "";
    search.value = "";
    filter();
    search.focus();
  });
  styleCatalogue(style.value);
  filters.hidden = false;
  filter();
  size.addEventListener("change", render);
  dialog.querySelector("button").addEventListener("click", () => dialog.close());
  copy.addEventListener("click", async () => {
    const source = code.textContent;
    try {
      await navigator.clipboard.writeText(source);
      if (code.textContent === source)
        status.textContent = copy.textContent.includes("SVG") ? "SVG copied" : "HTML copied";
    } catch {
      if (!dialog.open || code.textContent !== source) return;
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = "Code selected. Use your device’s copy command.";
    }
  });
})();
