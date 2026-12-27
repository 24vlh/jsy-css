// A browser may end a line after a hyphen or a question mark. Such a word moves to the next line instead.
function keepWordsWhole(code) {
  const parts = code.textContent.split(/(\S*[-?]\S+)/);
  code.replaceChildren(
    ...parts.map((part, index) => {
      if (index % 2 === 0) return part;
      const word = document.createElement("span");
      word.className = "jsy-whole";
      word.textContent = part;
      return word;
    }),
  );
}

for (const figure of document.querySelectorAll("figure.jsy-code")) {
  const tools = figure.querySelector(".jsy-code__tools");
  if (!tools) continue;
  const files = Array.from(figure.querySelectorAll("pre"));
  const wrap = tools.querySelector("[data-wrap]");
  const message = tools.querySelector("output");
  const picker = tools.querySelector("select");
  for (const code of figure.querySelectorAll("pre > code"))
    if (!code.childElementCount) keepWordsWhole(code);
  let source = files[0];
  let revision = 0;

  function display() {
    revision++;
    source = files[picker?.selectedIndex ?? 0];
    const scrolling = wrap.getAttribute("aria-pressed") === "false";
    for (const file of files) {
      file.hidden = file !== source;
      file.classList.toggle("jsy-code__source--scroll", scrolling);
    }
    message.textContent = "";
  }
  if (picker) {
    for (const file of files) {
      const label = file.previousElementSibling;
      picker.add(new Option(label.textContent));
      label.hidden = true;
    }
    picker.addEventListener("change", display);
    tools.addEventListener("reset", () => {
      wrap.setAttribute("aria-pressed", "true");
      requestAnimationFrame(display);
    });
  }
  wrap.addEventListener("click", () => {
    wrap.setAttribute("aria-pressed", String(wrap.getAttribute("aria-pressed") !== "true"));
    display();
  });
  tools.querySelector("[data-copy]").addEventListener("click", async () => {
    const attempt = ++revision;
    const code = source.querySelector("code");
    try {
      await navigator.clipboard.writeText(code.textContent);
      if (attempt === revision) message.textContent = "Copied";
    } catch {
      if (attempt !== revision) return;
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      message.textContent = "Code selected. Use your device’s Copy command.";
    }
  });

  // Move the existing figure so the same source, controls and selection stay together.
  const group = figure.closest("[data-code-files]");
  const dialog = group?.querySelector("dialog");
  if (dialog?.showModal) {
    const open = tools.querySelector("[data-preview]");
    open.addEventListener("click", () => {
      open.hidden = true;
      dialog.querySelector(".jsy-dialog__body").append(figure);
      display();
      dialog.showModal();
    });
    dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => {
      group.prepend(figure);
      display();
      open.hidden = false;
      open.focus();
    });
    open.hidden = false;
  }
  display();
  tools.hidden = false;
}
